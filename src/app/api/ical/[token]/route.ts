import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { generateRoomIcal } from "@/lib/booking/ical";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ token: string }> }
) {
  const { token } = await params;
  const cleanToken = token.replace(/\.ics$/i, "");

  const room = await prisma.room.findUnique({
    where: { icalExportToken: cleanToken },
  });

  if (!room) {
    return NextResponse.json(
      { error: "Calendario iCal no encontrado" },
      { status: 404 }
    );
  }

  const ics = await generateRoomIcal(room.id);
  return new NextResponse(ics, {
    status: 200,
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `inline; filename="room-${room.number}.ics"`,
    },
  });
}
