import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  try {
    const { code, amount } = (await req.json()) as {
      code?: string;
      amount?: number;
    };

    if (!code) {
      return NextResponse.json({ error: "Código requerido" }, { status: 400 });
    }

    const coupon = await prisma.coupon.findUnique({
      where: { code: code.trim().toUpperCase() },
    });
    const now = new Date();

    if (
      !coupon ||
      !coupon.isActive ||
      coupon.validFrom > now ||
      coupon.validTo < now ||
      coupon.usedCount >= coupon.maxUses
    ) {
      return NextResponse.json(
        { error: "Cupón no válido o expirado" },
        { status: 404 }
      );
    }

    const base = Number(amount || 0);
    if (base < coupon.minAmount) {
      return NextResponse.json(
        {
          error: `Este cupón requiere un monto mínimo de $${coupon.minAmount.toFixed(2)}`,
        },
        { status: 400 }
      );
    }

    let discount =
      coupon.discountType === "PERCENTAGE"
        ? (base * coupon.discountValue) / 100
        : coupon.discountValue;
    if (coupon.maxDiscount && discount > coupon.maxDiscount) {
      discount = coupon.maxDiscount;
    }

    return NextResponse.json({
      valid: true,
      code: coupon.code,
      description: coupon.description,
      discountAmount: Number(discount.toFixed(2)),
    });
  } catch (error) {
    console.error("[Coupon Validate Error]", error);
    return NextResponse.json({ error: "Error interno" }, { status: 500 });
  }
}
