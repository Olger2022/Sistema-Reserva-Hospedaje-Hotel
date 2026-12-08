import { prisma } from "@/lib/prisma";
import { getHotelSettings } from "@/lib/settings";

function formatIcalDate(d: Date): string {
  return d.toISOString().split("T")[0].replace(/-/g, "");
}

export async function generateRoomIcal(roomId: string): Promise<string> {
  const [room, settings] = await Promise.all([
    prisma.room.findUnique({
      where: { id: roomId },
      include: {
        roomType: true,
        reservationRooms: {
          where: {
            reservation: {
              status: { in: ["PENDING", "CONFIRMED", "CHECKED_IN"] },
            },
          },
          include: {
            reservation: {
              include: { guest: true },
            },
          },
        },
      },
    }),
    getHotelSettings(),
  ]);

  if (!room) {
    throw new Error("Habitación no encontrada");
  }

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    `PRODID:-//${settings.hotel_name}//Booking Engine//ES`,
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${settings.hotel_name} - Habitación ${room.number}`,
  ];

  for (const rr of room.reservationRooms) {
    const r = rr.reservation;
    lines.push("BEGIN:VEVENT");
    lines.push(`UID:${r.code}-${room.number}@hospedajecaballerito.com`);
    lines.push(`DTSTAMP:${formatIcalDate(r.createdAt)}T000000Z`);
    lines.push(`DTSTART;VALUE=DATE:${formatIcalDate(r.checkIn)}`);
    lines.push(`DTEND;VALUE=DATE:${formatIcalDate(r.checkOut)}`);
    lines.push(
      `SUMMARY:Reserva ${r.code} (${room.roomType.name} #${room.number})`
    );
    lines.push(`STATUS:${r.status === "CONFIRMED" ? "CONFIRMED" : "TENTATIVE"}`);
    lines.push("END:VEVENT");
  }

  lines.push("END:VCALENDAR");
  return lines.join("\r\n");
}

export interface ParsedIcalEvent {
  uid: string;
  summary: string;
  start: Date;
  end: Date;
}

export function parseIcalText(icsText: string): ParsedIcalEvent[] {
  const events: ParsedIcalEvent[] = [];
  const blocks = icsText.split("BEGIN:VEVENT");

  for (let i = 1; i < blocks.length; i++) {
    const block = blocks[i].split("END:VEVENT")[0] || "";
    const uidMatch = block.match(/UID:(.*)/);
    const summaryMatch = block.match(/SUMMARY:(.*)/);
    const startMatch = block.match(/DTSTART[^:]*:(\d{8})/);
    const endMatch = block.match(/DTEND[^:]*:(\d{8})/);

    if (startMatch && endMatch) {
      const s = startMatch[1];
      const e = endMatch[1];
      const start = new Date(`${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}T14:00:00Z`);
      const end = new Date(`${e.slice(0, 4)}-${e.slice(4, 6)}-${e.slice(6, 8)}T12:00:00Z`);
      if (end > start) {
        events.push({
          uid: (uidMatch?.[1] || `ext-${i}`).trim(),
          summary: (summaryMatch?.[1] || "Reserva Externa OTA").trim(),
          start,
          end,
        });
      }
    }
  }
  return events;
}
