import { prisma } from "@/lib/prisma";
import { getHotelSettings } from "@/lib/settings";
import { diffNights } from "@/lib/utils";

const ECUADOR_FIXED_HOLIDAYS = new Set([
  "01-01", // Año Nuevo
  "05-01", // Día del Trabajo
  "05-24", // Batalla de Pichincha
  "08-10", // Primer Grito de Independencia
  "10-09", // Independencia de Guayaquil
  "11-02", // Día de los Difuntos
  "11-03", // Independencia de Cuenca
  "12-25", // Navidad
]);

export function isEcuadorHolidayOrWeekend(date: Date): {
  isWeekend: boolean;
  isHoliday: boolean;
} {
  const day = date.getUTCDay(); // 5 = Fri, 6 = Sat
  const isWeekend = day === 5 || day === 6;
  const mm = String(date.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(date.getUTCDate()).padStart(2, "0");
  const isHoliday = ECUADOR_FIXED_HOLIDAYS.has(`${mm}-${dd}`);
  return { isWeekend, isHoliday };
}

export interface NightBreakdown {
  date: string;
  baseRate: number;
  appliedMultiplier: number;
  finalRate: number;
  reason: string;
}

export async function calculateRoomTypeStayPrice(params: {
  roomTypeId: string;
  checkIn: Date;
  checkOut: Date;
}) {
  const roomType = await prisma.roomType.findUnique({
    where: { id: params.roomTypeId },
  });
  if (!roomType) {
    throw new Error("Tipo de habitación no encontrado");
  }

  const nights = diffNights(params.checkIn, params.checkOut);
  if (nights <= 0) {
    throw new Error("La fecha de salida debe ser posterior a la llegada");
  }

  const [seasons, activePromos] = await Promise.all([
    prisma.season.findMany({
      where: {
        isActive: true,
        startDate: { lte: params.checkOut },
        endDate: { gte: params.checkIn },
      },
    }),
    prisma.promotion.findMany({
      where: {
        isActive: true,
        startsAt: { lte: new Date() },
        endsAt: { gte: new Date() },
        OR: [{ roomTypeId: params.roomTypeId }, { roomTypeId: null }],
        minNights: { lte: nights },
      },
    }),
  ]);

  const breakdown: NightBreakdown[] = [];
  let rawSubtotal = 0;

  for (let i = 0; i < nights; i++) {
    const nightDate = new Date(params.checkIn.getTime() + i * 86400000);
    const { isWeekend, isHoliday } = isEcuadorHolidayOrWeekend(nightDate);

    let nightlyBase =
      isWeekend && roomType.weekendPrice
        ? roomType.weekendPrice
        : roomType.basePrice;

    let multiplier = 1.0;
    let reason = isWeekend ? "Fin de semana" : "Tarifa estándar";

    const matchingSeason = seasons.find(
      (s) => nightDate >= s.startDate && nightDate <= s.endDate
    );
    if (matchingSeason) {
      multiplier = matchingSeason.multiplier;
      reason = matchingSeason.name;
    } else if (isHoliday) {
      multiplier = 1.2;
      reason = "Feriado nacional Ecuador";
      nightlyBase = roomType.weekendPrice ?? roomType.basePrice;
    }

    const finalRate = Number((nightlyBase * multiplier).toFixed(2));
    rawSubtotal += finalRate;
    breakdown.push({
      date: nightDate.toISOString().split("T")[0],
      baseRate: nightlyBase,
      appliedMultiplier: multiplier,
      finalRate,
      reason,
    });
  }

  // Apply best promotion discount if any
  let promoDiscount = 0;
  let appliedPromoTitle: string | null = null;
  for (const promo of activePromos) {
    const disc =
      promo.discountType === "PERCENTAGE"
        ? (rawSubtotal * promo.discountValue) / 100
        : promo.discountValue * nights;
    if (disc > promoDiscount) {
      promoDiscount = Number(disc.toFixed(2));
      appliedPromoTitle = promo.title;
    }
  }

  return {
    roomType,
    nights,
    rawSubtotal: Number(rawSubtotal.toFixed(2)),
    promoDiscount,
    appliedPromoTitle,
    averageNightlyRate: Number((rawSubtotal / nights).toFixed(2)),
    breakdown,
  };
}

export async function searchAvailableRoomTypes(params: {
  checkIn: Date;
  checkOut: Date;
  adults: number;
  children: number;
  roomsCount: number;
}) {
  const settings = await getHotelSettings();
  const nights = diffNights(params.checkIn, params.checkOut);
  if (nights <= 0) {
    return { nights: 0, results: [], settings };
  }

  const totalGuestsPerRoom = Math.ceil(
    (params.adults + params.children) / Math.max(params.roomsCount, 1)
  );

  const roomTypes = await prisma.roomType.findMany({
    where: { isActive: true },
    orderBy: { sortOrder: "asc" },
    include: {
      images: { orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }] },
      amenities: { include: { amenity: true } },
      rooms: {
        where: {
          isActive: true,
          status: { notIn: ["MAINTENANCE", "BLOCKED"] },
        },
        include: {
          reservationRooms: {
            where: {
              reservation: {
                status: { in: ["PENDING", "CONFIRMED", "CHECKED_IN"] },
                checkIn: { lt: params.checkOut },
                checkOut: { gt: params.checkIn },
              },
            },
          },
        },
      },
    },
  });

  const results = [];
  for (const rt of roomTypes) {
    const freeRooms = rt.rooms.filter((r) => r.reservationRooms.length === 0);
    const fitsCapacity = rt.maxGuests >= totalGuestsPerRoom;
    const pricing = await calculateRoomTypeStayPrice({
      roomTypeId: rt.id,
      checkIn: params.checkIn,
      checkOut: params.checkOut,
    });

    results.push({
      id: rt.id,
      name: rt.name,
      slug: rt.slug,
      shortDesc: rt.shortDesc,
      maxAdults: rt.maxAdults,
      maxChildren: rt.maxChildren,
      maxGuests: rt.maxGuests,
      sizeSqm: rt.sizeSqm,
      bedConfig: rt.bedConfig,
      viewType: rt.viewType,
      basePrice: rt.basePrice,
      images: rt.images,
      amenities: rt.amenities.map((a) => a.amenity),
      availableCount: freeRooms.length,
      availableRoomIds: freeRooms.map((r) => r.id),
      isAvailable: freeRooms.length >= params.roomsCount && fitsCapacity,
      fitsCapacity,
      pricing,
    });
  }

  return { nights, results, settings };
}
