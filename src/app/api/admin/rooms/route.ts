import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { checkRolePermission } from "@/lib/auth/rbac";
import { parseIcalText } from "@/lib/booking/ical";
import { diffNights, slugify } from "@/lib/utils";
import { logAudit } from "@/lib/audit";

export async function GET() {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  const allowed = await checkRolePermission(session.user.roleSlug, "rooms", "view");
  if (!allowed) return NextResponse.json({ error: "Acceso denegado" }, { status: 403 });

  const [roomTypes, rooms, icalFeeds] = await Promise.all([
    prisma.roomType.findMany({
      include: { images: true, amenities: { include: { amenity: true } } },
      orderBy: { sortOrder: "asc" },
    }),
    prisma.room.findMany({
      include: { roomType: true, icalFeeds: true },
      orderBy: { number: "asc" },
    }),
    prisma.icalFeed.findMany({
      include: { room: true },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  return NextResponse.json({ roomTypes, rooms, icalFeeds });
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  const allowed = await checkRolePermission(session.user.roleSlug, "rooms", "create");
  if (!allowed) return NextResponse.json({ error: "Acceso denegado" }, { status: 403 });

  const body = await req.json();

  if (body.kind === "ROOM_TYPE") {
    const rt = await prisma.roomType.create({
      data: {
        name: body.name,
        slug: slugify(body.name),
        shortDesc: body.shortDesc || body.name,
        description: body.description || body.shortDesc || body.name,
        basePrice: Number(body.basePrice || 60),
        weekendPrice: body.weekendPrice ? Number(body.weekendPrice) : null,
        maxAdults: Number(body.maxAdults || 2),
        maxChildren: Number(body.maxChildren || 1),
        maxGuests: Number(body.maxGuests || 3),
        sizeSqm: Number(body.sizeSqm || 28),
        bedConfig: body.bedConfig || "1 Cama Queen",
        images: body.imageUrl
          ? {
              create: {
                url: body.imageUrl,
                alt: body.name,
                isPrimary: true,
              },
            }
          : undefined,
      },
    });
    return NextResponse.json({ roomType: rt }, { status: 201 });
  }

  if (body.kind === "ICAL_IMPORT") {
    const feed = await prisma.icalFeed.create({
      data: {
        roomId: body.roomId,
        name: body.name || "Calendario Externo",
        source: body.source || "BOOKING",
        importUrl: body.importUrl,
      },
    });

    // Optional immediate sync if rawIcs provided or URL reachable
    let importedCount = 0;
    let icsText = body.rawIcs || "";
    if (!icsText && body.importUrl?.startsWith("http")) {
      try {
        const res = await fetch(body.importUrl);
        if (res.ok) icsText = await res.text();
      } catch {
        // ignore unreachable external demo URL
      }
    }

    if (icsText) {
      const events = parseIcalText(icsText);
      const room = await prisma.room.findUnique({ where: { id: body.roomId } });
      if (room) {
        let otaGuest = await prisma.guest.findFirst({
          where: { email: "ota-sync@hospedajecaballerito.com" },
        });
        if (!otaGuest) {
          otaGuest = await prisma.guest.create({
            data: {
              firstName: "Huesped",
              lastName: "Canal Externo (OTA)",
              email: "ota-sync@hospedajecaballerito.com",
            },
          });
        }
        for (const ev of events) {
          const code = `OTA-${ev.uid.slice(0, 8).toUpperCase()}`;
          const exists = await prisma.reservation.findUnique({ where: { code } });
          if (!exists) {
            const nights = Math.max(diffNights(ev.start, ev.end), 1);
            await prisma.reservation.create({
              data: {
                code,
                guestId: otaGuest.id,
                status: "CONFIRMED",
                source: body.source || "BOOKING",
                checkIn: ev.start,
                checkOut: ev.end,
                nights,
                subtotal: 0,
                taxAmount: 0,
                totalAmount: 0,
                internalNotes: `Sincronizado via iCal: ${ev.summary}`,
                rooms: {
                  create: {
                    roomId: room.id,
                    roomTypeId: room.roomTypeId,
                    nightlyRate: 0,
                    nights,
                    subtotal: 0,
                  },
                },
              },
            });
            importedCount++;
          }
        }
      }
      await prisma.icalFeed.update({
        where: { id: feed.id },
        data: { lastSyncedAt: new Date(), lastStatus: `OK (${importedCount} nuevas)` },
      });
    }

    return NextResponse.json({ feed, importedCount }, { status: 201 });
  }

  const room = await prisma.room.create({
    data: {
      number: String(body.number),
      floor: Number(body.floor || 1),
      roomTypeId: body.roomTypeId,
      status: body.status || "AVAILABLE",
      cleaningStatus: body.cleaningStatus || "CLEAN",
    },
  });

  await logAudit({
    userId: session.user.id,
    action: "ROOM_CREATED",
    module: "rooms",
    entityType: "Room",
    entityId: room.id,
    details: { number: room.number },
  });

  return NextResponse.json({ room }, { status: 201 });
}

export async function PATCH(req: Request) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  const allowed = await checkRolePermission(session.user.roleSlug, "rooms", "edit");
  if (!allowed) return NextResponse.json({ error: "Acceso denegado" }, { status: 403 });

  const body = await req.json();

  if (body.kind === "ROOM_TYPE") {
    const updated = await prisma.roomType.update({
      where: { id: body.id },
      data: {
        basePrice: Number(body.basePrice),
        weekendPrice: body.weekendPrice ? Number(body.weekendPrice) : null,
      },
    });
    return NextResponse.json({ roomType: updated });
  }

  const updated = await prisma.room.update({
    where: { id: body.roomId },
    data: {
      ...(body.status ? { status: body.status } : {}),
      ...(body.cleaningStatus ? { cleaningStatus: body.cleaningStatus } : {}),
      ...(typeof body.notes === "string" ? { notes: body.notes } : {}),
    },
  });

  await logAudit({
    userId: session.user.id,
    action: "ROOM_STATUS_UPDATED",
    module: "rooms",
    entityType: "Room",
    entityId: updated.id,
    details: { status: updated.status, cleaningStatus: updated.cleaningStatus },
  });

  return NextResponse.json({ room: updated });
}
