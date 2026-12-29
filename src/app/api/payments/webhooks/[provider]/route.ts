import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getPaymentGateway } from "@/lib/payments/providers";
import type { PaymentProviderName } from "@/lib/payments/types";
import { issueSequentialInvoice } from "@/lib/payments/invoice";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ provider: string }> }
) {
  const { provider } = await params;
  const providerUpper = provider.toUpperCase() as PaymentProviderName;

  if (!["STRIPE", "PAYPAL", "PAYPHONE"].includes(providerUpper)) {
    return NextResponse.json({ error: "Proveedor no soportado" }, { status: 400 });
  }

  const rawBody = await req.text();
  const signature =
    req.headers.get("stripe-signature") ||
    req.headers.get("x-webhook-signature") ||
    req.headers.get("x-payphone-signature");

  const gateway = getPaymentGateway(providerUpper);
  const verification = await gateway.verifyWebhook(rawBody, signature);

  if (!verification.valid) {
    return NextResponse.json({ error: "Firma invalida" }, { status: 401 });
  }

  // Idempotency check
  if (verification.eventId) {
    const existing = await prisma.payment.findUnique({
      where: { webhookEventId: verification.eventId },
    });
    if (existing) {
      return NextResponse.json({ received: true, duplicate: true });
    }
  }

  if (verification.status === "COMPLETED" && verification.reservationCode) {
    const reservation = await prisma.reservation.findUnique({
      where: { code: verification.reservationCode },
    });

    if (reservation) {
      const amount = verification.amount ?? reservation.totalAmount;
      await prisma.payment.create({
        data: {
          reservationId: reservation.id,
          provider: providerUpper,
          method: "CARD",
          amount,
          currency: reservation.currency,
          status: "COMPLETED",
          transactionId: verification.transactionId,
          webhookEventId: verification.eventId,
          approvedAt: new Date(),
        },
      });

      await prisma.reservation.update({
        where: { id: reservation.id },
        data: {
          paidAmount: { increment: amount },
          status: reservation.status === "PENDING" ? "CONFIRMED" : reservation.status,
        },
      });

      await issueSequentialInvoice(reservation.id);
    }
  }

  return NextResponse.json({ received: true });
}
