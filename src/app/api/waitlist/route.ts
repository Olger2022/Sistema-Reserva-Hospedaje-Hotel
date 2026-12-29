import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  guestName: z.string().min(2),
  guestEmail: z.string().email(),
  guestPhone: z.string().optional(),
  roomTypeId: z.string().optional(),
  checkIn: z.string(),
  checkOut: z.string(),
  adults: z.number().int().min(1).default(2),
  children: z.number().int().min(0).default(0),
  notes: z.string().optional(),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Datos invalidos" },
        { status: 400 }
      );
    }

    const entry = await prisma.waitlistEntry.create({
      data: {
        guestName: parsed.data.guestName,
        guestEmail: parsed.data.guestEmail.toLowerCase(),
        guestPhone: parsed.data.guestPhone,
        roomTypeId: parsed.data.roomTypeId || null,
        checkIn: new Date(`${parsed.data.checkIn}T14:00:00Z`),
        checkOut: new Date(`${parsed.data.checkOut}T12:00:00Z`),
        adults: parsed.data.adults,
        children: parsed.data.children,
        notes: parsed.data.notes,
      },
    });

    return NextResponse.json({ entry }, { status: 201 });
  } catch (error) {
    console.error("[Waitlist Error]", error);
    return NextResponse.json({ error: "Error interno" }, { status: 500 });
  }
}
