import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { generateReservationPdfBuffer } from "@/lib/booking/pdf";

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
      extras: { include: { extraService: true } },
    },
  });

  if (!reservation) {
    return NextResponse.json({ error: "Reserva no encontrada" }, { status: 404 });
  }

  const pdfBuffer = await generateReservationPdfBuffer(reservation);

  return new NextResponse(new Uint8Array(pdfBuffer), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="Comprobante-${reservation.code}.pdf"`,
    },
  });
}
