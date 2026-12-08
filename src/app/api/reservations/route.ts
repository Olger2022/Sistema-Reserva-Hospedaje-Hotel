import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { createAtomicReservation } from "@/lib/booking/reservation-service";
import { generateReservationPdfBuffer } from "@/lib/booking/pdf";
import { sendEmail } from "@/lib/mailer";
import { getHotelSettings } from "@/lib/settings";
import { logAudit } from "@/lib/audit";
import { formatCurrency, formatDateEC } from "@/lib/utils";

const createReservationSchema = z.object({
  roomTypeId: z.string().min(1),
  roomsCount: z.number().int().min(1).max(10).default(1),
  checkIn: z.string().min(8),
  checkOut: z.string().min(8),
  adults: z.number().int().min(1).max(20),
  children: z.number().int().min(0).max(20).default(0),
  source: z.string().optional(),
  guest: z.object({
    firstName: z.string().min(2),
    lastName: z.string().min(1),
    email: z.string().email(),
    phone: z.string().optional(),
    documentType: z.enum(["CEDULA", "PASAPORTE", "RUC"]).default("CEDULA"),
    documentNumber: z.string().optional(),
    nationality: z.string().optional(),
    city: z.string().optional(),
    country: z.string().optional(),
  }),
  companions: z
    .array(
      z.object({
        fullName: z.string().min(2),
        documentType: z.string().default("CEDULA"),
        documentNumber: z.string().optional(),
        isChild: z.boolean().default(false),
      })
    )
    .optional(),
  extras: z
    .array(
      z.object({
        extraServiceId: z.string(),
        quantity: z.number().int().min(1),
      })
    )
    .optional(),
  couponCode: z.string().optional(),
  specialRequests: z.string().max(1000).optional(),
  earlyCheckIn: z.boolean().optional(),
  lateCheckOut: z.boolean().optional(),
});

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  }

  const reservations = await prisma.reservation.findMany({
    where: {
      OR: [
        { userId: session.user.id },
        { guest: { email: session.user.email || "" } },
      ],
    },
    include: {
      guest: true,
      rooms: { include: { room: true, roomType: true } },
      extras: { include: { extraService: true } },
      payments: true,
      invoices: true,
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ reservations });
}

export async function POST(req: Request) {
  try {
    const session = await auth();
    const body = await req.json();
    const parsed = createReservationSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Datos inválidos" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const checkIn = new Date(`${d.checkIn}T14:00:00Z`);
    const checkOut = new Date(`${d.checkOut}T12:00:00Z`);

    const reservation = await createAtomicReservation({
      roomTypeId: d.roomTypeId,
      roomsCount: d.roomsCount,
      checkIn,
      checkOut,
      adults: d.adults,
      children: d.children,
      source: d.source || "WEB",
      userId: session?.user?.id ?? null,
      guest: d.guest,
      companions: d.companions,
      extras: d.extras,
      couponCode: d.couponCode,
      specialRequests: d.specialRequests,
      earlyCheckIn: d.earlyCheckIn,
      lateCheckOut: d.lateCheckOut,
    });

    const settings = await getHotelSettings();

    // Send confirmation email with PDF attachment
    try {
      const pdfBuf = await generateReservationPdfBuffer(reservation);
      await sendEmail({
        to: reservation.guest.email,
        subject: `Reserva ${reservation.code} - ${settings.hotel_name}`,
        html: `
          <div style="font-family:sans-serif;max-width:600px;margin:auto;padding:24px;border:1px solid #e2d9c8;border-radius:12px;">
            <h2 style="color:#14532d;">¡Gracias por reservar en ${settings.hotel_name}!</h2>
            <p>Hola <strong>${reservation.guest.firstName} ${reservation.guest.lastName}</strong>,</p>
            <p>Tu código de reserva es: <strong style="font-size:18px;color:#b45309;">${reservation.code}</strong></p>
            <ul>
              <li>Llegada: ${formatDateEC(reservation.checkIn)} (${settings.check_in_time})</li>
              <li>Salida: ${formatDateEC(reservation.checkOut)} (${settings.check_out_time})</li>
              <li>Total: ${formatCurrency(reservation.totalAmount, settings.currency)}</li>
              <li>Anticipo requerido: ${formatCurrency(reservation.depositRequired, settings.currency)}</li>
            </ul>
            <p>Adjuntamos tu comprobante PDF con código QR. Ubicación: ${settings.hotel_address}, ${settings.hotel_city}.</p>
          </div>
        `,
        attachments: [
          {
            filename: `Reserva-${reservation.code}.pdf`,
            content: pdfBuf,
            contentType: "application/pdf",
          },
        ],
      });
    } catch (mailErr) {
      console.error("[Reservation Email Warning]", mailErr);
    }

    await logAudit({
      userId: session?.user?.id ?? null,
      action: "RESERVATION_CREATED",
      module: "reservations",
      entityType: "Reservation",
      entityId: reservation.id,
      details: { code: reservation.code, total: reservation.totalAmount },
    });

    return NextResponse.json({ reservation }, { status: 201 });
  } catch (error) {
    const msg =
      error instanceof Error ? error.message : "Error al crear la reserva";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
