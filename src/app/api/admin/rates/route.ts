import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { checkRolePermission } from "@/lib/auth/rbac";
import { slugify } from "@/lib/utils";

export async function GET() {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  const allowed = await checkRolePermission(session.user.roleSlug, "rates", "view");
  if (!allowed) return NextResponse.json({ error: "Acceso denegado" }, { status: 403 });

  const [seasons, promotions, coupons, roomTypes] = await Promise.all([
    prisma.season.findMany({ orderBy: { startDate: "asc" } }),
    prisma.promotion.findMany({ include: { roomType: true }, orderBy: { createdAt: "desc" } }),
    prisma.coupon.findMany({ orderBy: { createdAt: "desc" } }),
    prisma.roomType.findMany({ select: { id: true, name: true, basePrice: true } }),
  ]);

  return NextResponse.json({ seasons, promotions, coupons, roomTypes });
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  const allowed = await checkRolePermission(session.user.roleSlug, "rates", "create");
  if (!allowed) return NextResponse.json({ error: "Acceso denegado" }, { status: 403 });

  const body = await req.json();

  if (body.kind === "SEASON") {
    const season = await prisma.season.create({
      data: {
        name: body.name,
        startDate: new Date(`${body.startDate}T00:00:00Z`),
        endDate: new Date(`${body.endDate}T23:59:59Z`),
        multiplier: Number(body.multiplier || 1.15),
        isHoliday: Boolean(body.isHoliday),
        description: body.description,
      },
    });
    return NextResponse.json({ season }, { status: 201 });
  }

  if (body.kind === "PROMOTION") {
    const promo = await prisma.promotion.create({
      data: {
        title: body.title,
        slug: `${slugify(body.title)}-${Date.now().toString().slice(-4)}`,
        description: body.description,
        badgeText: body.badgeText || `-${body.discountValue}%`,
        discountType: body.discountType || "PERCENTAGE",
        discountValue: Number(body.discountValue || 15),
        startsAt: new Date(`${body.startsAt}T00:00:00Z`),
        endsAt: new Date(`${body.endsAt}T23:59:59Z`),
        roomTypeId: body.roomTypeId || null,
        minNights: Number(body.minNights || 1),
        isFeatured: true,
        isActive: true,
      },
    });
    return NextResponse.json({ promotion: promo }, { status: 201 });
  }

  if (body.kind === "COUPON") {
    const coupon = await prisma.coupon.create({
      data: {
        code: String(body.code).toUpperCase().trim(),
        description: body.description || "Descuento promocional",
        discountType: body.discountType || "PERCENTAGE",
        discountValue: Number(body.discountValue || 10),
        minAmount: Number(body.minAmount || 0),
        maxUses: Number(body.maxUses || 100),
        validFrom: new Date(`${body.validFrom}T00:00:00Z`),
        validTo: new Date(`${body.validTo}T23:59:59Z`),
      },
    });
    return NextResponse.json({ coupon }, { status: 201 });
  }

  return NextResponse.json({ error: "Tipo invalido" }, { status: 400 });
}
