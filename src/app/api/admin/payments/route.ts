import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { checkRolePermission } from "@/lib/auth/rbac";
import { issueSequentialInvoice } from "@/lib/payments/invoice";
import { getPaymentGateway } from "@/lib/payments/providers";
import type { PaymentProviderName } from "@/lib/payments/types";
import { logAudit } from "@/lib/audit";

export async function GET() {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  const allowed = await checkRolePermission(session.user.roleSlug, "payments", "view");
  if (!allowed) return NextResponse.json({ error: "Acceso denegado" }, { status: 403 });

  const [payments, invoices, refunds] = await Promise.all([
    prisma.payment.findMany({
      include: {
        reservation: { include: { guest: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.invoice.findMany({
      include: { reservation: true },
      orderBy: { issuedAt: "desc" },
    }),
    prisma.refund.findMany({
      include: { reservation: true, payment: true },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  return NextResponse.json({ payments, invoices, refunds });
}

export async function PATCH(req: Request) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  const allowed = await checkRolePermission(session.user.roleSlug, "payments", "edit");
  if (!allowed) return NextResponse.json({ error: "Acceso denegado" }, { status: 403 });

  const body = (await req.json()) as {
    action: "APPROVE_TRANSFER" | "REJECT_TRANSFER" | "PROCESS_REFUND" | "REGISTER_CASH_PAYMENT";
    paymentId?: string;
    refundId?: string;
    reservationId?: string;
    amount?: number;
  };

  if (body.action === "APPROVE_TRANSFER" && body.paymentId) {
    const payment = await prisma.payment.findUnique({
      where: { id: body.paymentId },
      include: { reservation: true },
    });
    if (!payment) return NextResponse.json({ error: "Pago no encontrado" }, { status: 404 });

    await prisma.payment.update({
      where: { id: payment.id },
      data: {
        status: "COMPLETED",
        approvedById: session.user.id,
        approvedAt: new Date(),
      },
    });

    await prisma.reservation.update({
      where: { id: payment.reservationId },
      data: {
        paidAmount: { increment: payment.amount },
        status:
          payment.reservation.status === "PENDING"
            ? "CONFIRMED"
            : payment.reservation.status,
      },
    });

    await issueSequentialInvoice(payment.reservationId);

    await logAudit({
      userId: session.user.id,
      action: "TRANSFER_APPROVED",
      module: "payments",
      entityType: "Payment",
      entityId: payment.id,
      details: { amount: payment.amount },
    });

    return NextResponse.json({ ok: true });
  }

  if (body.action === "REJECT_TRANSFER" && body.paymentId) {
    await prisma.payment.update({
      where: { id: body.paymentId },
      data: { status: "FAILED" },
    });
    return NextResponse.json({ ok: true });
  }

  if (body.action === "REGISTER_CASH_PAYMENT" && body.reservationId && body.amount) {
    const res = await prisma.reservation.findUnique({ where: { id: body.reservationId } });
    if (!res) return NextResponse.json({ error: "Reserva no encontrada" }, { status: 404 });

    await prisma.payment.create({
      data: {
        reservationId: res.id,
        userId: session.user.id,
        provider: "HOTEL_CASH",
        method: "CASH",
        amount: body.amount,
        currency: res.currency,
        status: "COMPLETED",
        transactionId: `CAJA-${Date.now()}`,
        approvedById: session.user.id,
        approvedAt: new Date(),
      },
    });

    await prisma.reservation.update({
      where: { id: res.id },
      data: {
        paidAmount: { increment: body.amount },
        status: res.status === "PENDING" ? "CONFIRMED" : res.status,
      },
    });

    await issueSequentialInvoice(res.id);
    return NextResponse.json({ ok: true });
  }

  if (body.action === "PROCESS_REFUND" && body.refundId) {
    const refund = await prisma.refund.findUnique({
      where: { id: body.refundId },
      include: { payment: true },
    });
    if (!refund) return NextResponse.json({ error: "Reembolso no encontrado" }, { status: 404 });

    const gateway = getPaymentGateway(refund.payment.provider as PaymentProviderName);
    const result = await gateway.refundPayment(
      refund.payment.transactionId || refund.payment.id,
      refund.amount
    );

    await prisma.refund.update({
      where: { id: refund.id },
      data: {
        status: "PROCESSED",
        providerRefundId: result.providerRefundId,
        processedById: session.user.id,
        processedAt: new Date(),
      },
    });

    await prisma.payment.update({
      where: { id: refund.paymentId },
      data: {
        status:
          refund.amount >= refund.payment.amount ? "REFUNDED" : "PARTIAL_REFUND",
      },
    });

    await logAudit({
      userId: session.user.id,
      action: "REFUND_PROCESSED",
      module: "payments",
      entityType: "Refund",
      entityId: refund.id,
      details: { amount: refund.amount },
    });

    return NextResponse.json({ ok: true, message: result.message });
  }

  return NextResponse.json({ error: "Accion invalida" }, { status: 400 });
}
