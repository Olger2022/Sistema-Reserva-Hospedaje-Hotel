import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { checkRolePermission } from "@/lib/auth/rbac";
import { createAtomicReservation } from "@/lib/booking/reservation-service";
import { logAudit } from "@/lib/audit";
import { normalizarBusqueda } from "@/lib/utils";

export async function GET(req: Request) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });

  const allowed = await checkRolePermission(session.user.roleSlug, "reservations", "view");
  if (!allowed) return NextResponse.json({ error: "Acceso denegado" }, { status: 403 });

  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status");
  const rawQ = searchParams.get("q")?.trim();
  const q = rawQ ? normalizarBusqueda(rawQ) : "";

  const [reservations, rooms, roomTypes] = await Promise.all([
    prisma.reservation.findMany({
      where: {
        ...(status && status !== "ALL" ? { status } : {}),
        ...(q
          ? {
              OR: [
                { code: { contains: q, mode: "insensitive" } },
                { guest: { firstName: { contains: q, mode: "insensitive" } } },
                { guest: { lastName: { contains: q, mode: "insensitive" } } },
                { guest: { email: { contains: q, mode: "insensitive" } } },
                { rooms: { some: { room: { number: { contains: q, mode: "insensitive" } } } } },
              ],
            }
          : {}),
      },
      include: {
        guest: true,
        rooms: { include: { room: true, roomType: true } },
        extras: { include: { extraService: true } },
        payments: true,
        invoices: true,
      },
      orderBy: { checkIn: "desc" },
    }),
    prisma.room.findMany({
      include: { roomType: true },
      orderBy: { number: "asc" },
    }),
    prisma.roomType.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" } }),
  ]);

  return NextResponse.json({ reservations, rooms, roomTypes });
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });

  const allowed = await checkRolePermission(session.user.roleSlug, "reservations", "create");
  if (!allowed) return NextResponse.json({ error: "Acceso denegado" }, { status: 403 });

  try {
    const body = await req.json();
    const checkIn = new Date(`${body.checkIn}T14:00:00Z`);
    const checkOut = new Date(`${body.checkOut}T12:00:00Z`);

    const reservation = await createAtomicReservation({
      roomTypeId: body.roomTypeId,
      roomsCount: Number(body.roomsCount || 1),
      checkIn,
      checkOut,
      adults: Number(body.adults || 2),
      children: Number(body.children || 0),
      source: body.source || "RECEPTION",
      guest: body.guest,
      specialRequests: body.specialRequests,
      specificRoomIds: body.specificRoomId ? [body.specificRoomId] : undefined,
      earlyCheckIn: Boolean(body.earlyCheckIn),
      lateCheckOut: Boolean(body.lateCheckOut),
    });

    await logAudit({
      userId: session.user.id,
      action: "RECEPTION_BOOKING_CREATED",
      module: "reservations",
      entityType: "Reservation",
      entityId: reservation.id,
      details: { code: reservation.code, source: reservation.source },
    });

    return NextResponse.json({ reservation }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Error al crear reserva" },
      { status: 400 }
    );
  }
}

export async function PATCH(req: Request) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });

  const allowed = await checkRolePermission(session.user.roleSlug, "reservations", "edit");
  if (!allowed) return NextResponse.json({ error: "Acceso denegado" }, { status: 403 });

  const body = (await req.json()) as {
    reservationId: string;
    status?: string;
    reassignRoomId?: string;
    earlyCheckIn?: boolean;
    lateCheckOut?: boolean;
    internalNotes?: string;
  };

  const reservation = await prisma.reservation.findUnique({
    where: { id: body.reservationId },
    include: { rooms: true, guest: true },
  });

  if (!reservation) {
    return NextResponse.json({ error: "Reserva no encontrada" }, { status: 404 });
  }

  // Timeline drag & drop room reassignment with collision check
  if (body.reassignRoomId) {
    const targetRoom = await prisma.room.findUnique({
      where: { id: body.reassignRoomId },
    });
    if (!targetRoom || ["MAINTENANCE", "BLOCKED"].includes(targetRoom.status)) {
      return NextResponse.json(
        { error: "Habitacion destino no disponible" },
        { status: 400 }
      );
    }

    const overlap = await prisma.reservationRoom.findFirst({
      where: {
        roomId: targetRoom.id,
        reservationId: { not: reservation.id },
        reservation: {
          status: { in: ["PENDING", "CONFIRMED", "CHECKED_IN"] },
          checkIn: { lt: reservation.checkOut },
          checkOut: { gt: reservation.checkIn },
        },
      },
    });

    if (overlap) {
      return NextResponse.json(
        { error: `La habitacion #${targetRoom.number} ya esta ocupada en esas fechas.` },
        { status: 409 }
      );
    }

    if (reservation.rooms[0]) {
      await prisma.reservationRoom.update({
        where: { id: reservation.rooms[0].id },
        data: { roomId: targetRoom.id, roomTypeId: targetRoom.roomTypeId },
      });
    }

    await logAudit({
      userId: session.user.id,
      action: "TIMELINE_ROOM_REASSIGNED",
      module: "reservations",
      entityType: "Reservation",
      entityId: reservation.id,
      details: { targetRoom: targetRoom.number },
    });

    return NextResponse.json({ ok: true, message: `Movida a habitacion #${targetRoom.number}` });
  }

  // Status update (Check-in / Check-out / Cancel / No-Show)
  const updateData: Record<string, unknown> = {};
  if (body.status) {
    updateData.status = body.status;
    if (body.status === "CHECKED_IN") {
      updateData.checkedInAt = new Date();
      for (const rr of reservation.rooms) {
        await prisma.room.update({
          where: { id: rr.roomId },
          data: { status: "OCCUPIED" },
        });
      }
    } else if (body.status === "CHECKED_OUT") {
      updateData.checkedOutAt = new Date();
      for (const rr of reservation.rooms) {
        await prisma.room.update({
          where: { id: rr.roomId },
          data: { status: "CLEANING", cleaningStatus: "DIRTY" },
        });
        await prisma.housekeepingTask.create({
          data: {
            roomId: rr.roomId,
            taskType: "CHECKOUT_CLEANING",
            priority: "HIGH",
            status: "PENDING",
            notes: `Limpieza post check-out de reserva ${reservation.code}`,
          },
        });
      }
      // Award loyalty points (1 point per USD spent)
      await prisma.guest.update({
        where: { id: reservation.guestId },
        data: {
          loyaltyPoints: { increment: Math.round(reservation.totalAmount) },
          totalStays: { increment: 1 },
          totalSpent: { increment: reservation.totalAmount },
        },
      });
    } else if (body.status === "CANCELLED") {
      updateData.cancelledAt = new Date();
    }
  }
  if (typeof body.earlyCheckIn === "boolean") updateData.earlyCheckIn = body.earlyCheckIn;
  if (typeof body.lateCheckOut === "boolean") updateData.lateCheckOut = body.lateCheckOut;
  if (typeof body.internalNotes === "string") updateData.internalNotes = body.internalNotes;

  const updated = await prisma.reservation.update({
    where: { id: reservation.id },
    data: updateData,
  });

  await logAudit({
    userId: session.user.id,
    action: "RESERVATION_UPDATED",
    module: "reservations",
    entityType: "Reservation",
    entityId: reservation.id,
    details: { status: body.status },
  });

  return NextResponse.json({ reservation: updated });
}
