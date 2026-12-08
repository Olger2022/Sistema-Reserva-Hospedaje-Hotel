import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { getHotelSettings } from "@/lib/settings";
import { logAudit } from "@/lib/audit";
import { checkRolePermission } from "@/lib/auth/rbac";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ code: string }> }
) {
  const { code } = await params;
  const reservation = await prisma.reservation.findUnique({
    where: { code: code.toUpperCase() },
    include: {
      guest: true,
      rooms: { include: { room: true, roomType: true } },
      companions: true,
      extras: { include: { extraService: true } },
      payments: { orderBy: { createdAt: "desc" } },
      invoices: true,
    },
  });

  if (!reservation) {
    return NextResponse.json(
      { error: "Reserva no encontrada" },
      { status: 404 }
    );
  }

  return NextResponse.json({ reservation });
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ code: string }> }
) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  }

  const { code } = await params;
  const body = (await req.json()) as {
    action?: "cancel" | "update_requests";
    reason?: string;
    specialRequests?: string;
  };

  const reservation = await prisma.reservation.findUnique({
    where: { code },
    include: { guest: true, payments: true },
  });

  if (!reservation) {
    return NextResponse.json({ error: "Reserva no encontrada" }, { status: 404 });
  }

  const isStaff =
    session.user.roleSlug !== "GUEST" &&
    (await checkRolePermission(session.user.roleSlug, "reservations", "edit"));

  const isOwner =
    reservation.userId === session.user.id ||
    reservation.guest.email === session.user.email;

  if (!isStaff && !isOwner) {
    return NextResponse.json({ error: "No autorizado" }, { status: 403 });
  }

  if (body.action === "update_requests") {
    const updated = await prisma.reservation.update({
      where: { id: reservation.id },
      data: { specialRequests: body.specialRequests ?? reservation.specialRequests },
    });
    return NextResponse.json({ reservation: updated });
  }

  if (body.action === "cancel") {
    if (["CHECKED_IN", "CHECKED_OUT", "CANCELLED"].includes(reservation.status)) {
      return NextResponse.json(
        { error: "Esta reserva no puede cancelarse en su estado actual" },
        { status: 400 }
      );
    }

    const settings = await getHotelSettings();
    const hoursUntilCheckIn =
      (reservation.checkIn.getTime() - Date.now()) / (1000 * 60 * 60);
    const penaltyApplies =
      hoursUntilCheckIn < Number(settings.cancellation_hours || 48);

    const penaltyAmount = penaltyApplies
      ? Number(
          (
            (reservation.totalAmount *
              Number(settings.cancellation_penalty_percent || 30)) /
            100
          ).toFixed(2)
        )
      : 0;

    const refundable = Math.max(reservation.paidAmount - penaltyAmount, 0);

    const updated = await prisma.reservation.update({
      where: { id: reservation.id },
      data: {
        status: "CANCELLED",
        cancelledAt: new Date(),
        cancelReason: body.reason || "Cancelada por el huésped",
      },
    });

    if (refundable > 0 && reservation.payments.length > 0) {
      const mainPayment = reservation.payments.find((p) => p.status === "COMPLETED");
      if (mainPayment) {
        await prisma.refund.create({
          data: {
            paymentId: mainPayment.id,
            reservationId: reservation.id,
            amount: refundable,
            reason: penaltyApplies
              ? `Cancelación tardía (penalidad $${penaltyAmount})`
              : "Cancelación gratuita dentro de política",
            status: "PENDING",
          },
        });
      }
    }

    await logAudit({
      userId: session.user.id,
      action: "RESERVATION_CANCELLED",
      module: "reservations",
      entityType: "Reservation",
      entityId: reservation.id,
      details: { penaltyApplies, penaltyAmount, refundable },
    });

    return NextResponse.json({
      reservation: updated,
      penaltyApplies,
      penaltyAmount,
      refundable,
    });
  }

  return NextResponse.json({ error: "Acción inválida" }, { status: 400 });
}
