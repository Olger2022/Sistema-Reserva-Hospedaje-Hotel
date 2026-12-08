import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { searchAvailableRoomTypes } from "@/lib/booking/pricing";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const checkInStr = searchParams.get("checkIn");
    const checkOutStr = searchParams.get("checkOut");
    const adults = Math.max(Number(searchParams.get("adults") || 2), 1);
    const children = Math.max(Number(searchParams.get("children") || 0), 0);
    const roomsCount = Math.max(Number(searchParams.get("rooms") || 1), 1);

    if (!checkInStr || !checkOutStr) {
      return NextResponse.json(
        { error: "Las fechas checkIn y checkOut son requeridas" },
        { status: 400 }
      );
    }

    const checkIn = new Date(`${checkInStr}T14:00:00Z`);
    const checkOut = new Date(`${checkOutStr}T12:00:00Z`);

    if (Number.isNaN(checkIn.getTime()) || Number.isNaN(checkOut.getTime())) {
      return NextResponse.json({ error: "Fechas inválidas" }, { status: 400 });
    }

    const [{ nights, results, settings }, extras] = await Promise.all([
      searchAvailableRoomTypes({
        checkIn,
        checkOut,
        adults,
        children,
        roomsCount,
      }),
      prisma.extraService.findMany({
        where: { isActive: true },
        orderBy: { price: "asc" },
      }),
    ]);

    return NextResponse.json({
      nights,
      rooms: results,
      extras,
      taxRate: settings.tax_rate,
      depositPercent: settings.deposit_percent,
      currency: settings.currency,
    });
  } catch (error) {
    console.error("[Availability Error]", error);
    return NextResponse.json(
      { error: "Error al consultar disponibilidad" },
      { status: 500 }
    );
  }
}
