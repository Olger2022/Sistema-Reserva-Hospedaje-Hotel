import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { getPaymentGateway } from "@/lib/payments/providers";
import type { PaymentProviderName } from "@/lib/payments/types";
import { issueSequentialInvoice } from "@/lib/payments/invoice";
import { logAudit } from "@/lib/audit";

const schema = z.object({
  reservationCode: z.string().min(4),
  provider: z.enum([
    "STRIPE",
    "PAYPAL",
    "PAYPHONE",
    "BANK_TRANSFER",
    "HOTEL_CASH",
    "CARD_POS",
  ]),
  paymentMode: z.enum(["FULL", "DEPOSIT", "CUSTOM"]).default("FULL"),
  customAmount: z.number().positive().optional(),
  bankReference: z.string().optional(),
  proofUrl: z.string().optional(),
});

export async function POST(req: Request) {
  try {
    const session = await auth();
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Datos de pago invalidos" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const reservation = await prisma.reservation.findUnique({
      where: { code: d.reservationCode },
      include: { guest: true },
    });

    if (!reservation) {
      return NextResponse.json(
        { error: "Reserva no encontrada" },
        { status: 404 }
      );
    }

    const pendingBalance = Math.max(
      Number((reservation.totalAmount - reservation.paidAmount).toFixed(2)),
      0
    );

    if (pendingBalance <= 0) {
      return NextResponse.json(
        { error: "Esta reserva ya se encuentra pagada en su totalidad" },
        { status: 400 }
      );
    }

    let chargeAmount = pendingBalance;
    let isDeposit = false;
    if (d.paymentMode === "DEPOSIT") {
      chargeAmount = Math.min(
        Math.max(reservation.depositRequired - reservation.paidAmount, 0) ||
          reservation.depositRequired,
        pendingBalance
      );
      isDeposit = true;
    } else if (d.paymentMode === "CUSTOM" && d.customAmount) {
      chargeAmount = Math.min(Number(d.customAmount.toFixed(2)), pendingBalance);
      isDeposit = chargeAmount < pendingBalance;
    }

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    const gateway = getPaymentGateway(d.provider as PaymentProviderName);
    const result = await gateway.initPayment({
      reservationId: reservation.id,
      reservationCode: reservation.code,
      amount: chargeAmount,
      currency: reservation.currency,
      customerEmail: reservation.guest.email,
      customerName: `${reservation.guest.firstName} ${reservation.guest.lastName}`,
      isDeposit,
      returnUrl: `${appUrl}/reservar/confirmacion/${reservation.code}?paid=1`,
      cancelUrl: `${appUrl}/reservar/confirmacion/${reservation.code}?cancelled=1`,
      bankReference: d.bankReference,
      proofUrl: d.proofUrl,
    });

    const paymentStatus =
      result.status === "COMPLETED"
        ? "COMPLETED"
        : result.status === "UNDER_REVIEW"
        ? "UNDER_REVIEW"
        : "PENDING";

    const payment = await prisma.payment.create({
      data: {
        reservationId: reservation.id,
        userId: session?.user?.id ?? null,
        provider: d.provider,
        method:
          d.provider === "BANK_TRANSFER"
            ? "TRANSFER"
            : d.provider === "HOTEL_CASH"
            ? "CASH"
            : "CARD",
        amount: chargeAmount,
        currency: reservation.currency,
        status: paymentStatus,
        isDeposit,
        transactionId: result.transactionId,
        bankReference: d.bankReference,
        proofUrl: d.proofUrl,
        approvedAt: paymentStatus === "COMPLETED" ? new Date() : null,
      },
    });

    if (paymentStatus === "COMPLETED") {
      const newPaid = Number((reservation.paidAmount + chargeAmount).toFixed(2));
      await prisma.reservation.update({
        where: { id: reservation.id },
        data: {
          paidAmount: newPaid,
          status: reservation.status === "PENDING" ? "CONFIRMED" : reservation.status,
        },
      });
      await issueSequentialInvoice(reservation.id);
    } else if (d.provider === "HOTEL_CASH") {
      // Guarantee reservation at hotel
      await prisma.reservation.update({
        where: { id: reservation.id },
        data: {
          status: reservation.status === "PENDING" ? "CONFIRMED" : reservation.status,
        },
      });
    }

    await logAudit({
      userId: session?.user?.id ?? null,
      action: "PAYMENT_INITIATED",
      module: "payments",
      entityType: "Payment",
      entityId: payment.id,
      details: {
        provider: d.provider,
        amount: chargeAmount,
        status: paymentStatus,
        reservationCode: reservation.code,
      },
    });

    return NextResponse.json({
      payment,
      status: result.status,
      redirectUrl: result.redirectUrl,
      message: result.message,
    });
  } catch (error) {
    console.error("[Payment Checkout Error]", error);
    return NextResponse.json(
      { error: "Error al procesar el pago" },
      { status: 500 }
    );
  }
}
