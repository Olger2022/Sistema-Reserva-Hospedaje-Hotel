import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { checkRolePermission } from "@/lib/auth/rbac";
import { slugify } from "@/lib/utils";

export async function GET() {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  const allowed = await checkRolePermission(session.user.roleSlug, "services", "view");
  if (!allowed) return NextResponse.json({ error: "Acceso denegado" }, { status: 403 });

  const [services, activeReservations] = await Promise.all([
    prisma.extraService.findMany({ orderBy: { category: "asc" } }),
    prisma.reservation.findMany({
      where: { status: { in: ["CONFIRMED", "CHECKED_IN"] } },
      include: { guest: true, rooms: { include: { room: true } } },
      orderBy: { checkIn: "desc" },
    }),
  ]);

  return NextResponse.json({ services, activeReservations });
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  const allowed = await checkRolePermission(session.user.roleSlug, "services", "create");
  if (!allowed) return NextResponse.json({ error: "Acceso denegado" }, { status: 403 });

  const body = await req.json();

  if (body.kind === "CHARGE_TO_ROOM") {
    const [reservation, service] = await Promise.all([
      prisma.reservation.findUnique({ where: { id: body.reservationId } }),
      prisma.extraService.findUnique({ where: { id: body.extraServiceId } }),
    ]);

    if (!reservation || !service) {
      return NextResponse.json({ error: "Reserva o servicio no encontrado" }, { status: 404 });
    }

    const qty = Math.max(Number(body.quantity || 1), 1);
    const chargeTotal = Number((service.price * qty).toFixed(2));
    const taxAdd = Number(((chargeTotal * reservation.taxRate) / 100).toFixed(2));

    await prisma.reservationExtra.create({
      data: {
        reservationId: reservation.id,
        extraServiceId: service.id,
        quantity: qty,
        unitPrice: service.price,
        totalPrice: chargeTotal,
        notes: body.notes || "Consumo cargado a habitacion",
      },
    });

    await prisma.reservation.update({
      where: { id: reservation.id },
      data: {
        extrasTotal: { increment: chargeTotal },
        taxAmount: { increment: taxAdd },
        totalAmount: { increment: Number((chargeTotal + taxAdd).toFixed(2)) },
      },
    });

    return NextResponse.json({ ok: true, charged: chargeTotal + taxAdd });
  }

  const service = await prisma.extraService.create({
    data: {
      name: body.name,
      slug: `${slugify(body.name)}-${Date.now().toString().slice(-3)}`,
      description: body.description || body.name,
      category: body.category || "OTHER",
      price: Number(body.price || 10),
      pricingUnit: body.pricingUnit || "PER_STAY",
    },
  });

  return NextResponse.json({ service }, { status: 201 });
}
