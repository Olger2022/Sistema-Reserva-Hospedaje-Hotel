import { prisma } from "@/lib/prisma";
import { getHotelSettings } from "@/lib/settings";
import { calculateRoomTypeStayPrice } from "@/lib/booking/pricing";
import { diffNights, generateReservationCode } from "@/lib/utils";
import { sanitizeInput } from "@/lib/security";

export interface CreateReservationInput {
  roomTypeId: string;
  roomsCount: number;
  checkIn: Date;
  checkOut: Date;
  adults: number;
  children: number;
  source?: string;
  userId?: string | null;
  guest: {
    firstName: string;
    lastName: string;
    email: string;
    phone?: string;
    documentType: string;
    documentNumber?: string;
    nationality?: string;
    city?: string;
    country?: string;
  };
  companions?: Array<{
    fullName: string;
    documentType: string;
    documentNumber?: string;
    isChild: boolean;
  }>;
  extras?: Array<{
    extraServiceId: string;
    quantity: number;
  }>;
  couponCode?: string;
  specialRequests?: string;
  specificRoomIds?: string[];
  earlyCheckIn?: boolean;
  lateCheckOut?: boolean;
}

export async function createAtomicReservation(input: CreateReservationInput) {
  const settings = await getHotelSettings();
  const nights = diffNights(input.checkIn, input.checkOut);
  if (nights <= 0) {
    throw new Error("Fechas de estadia invalidas");
  }

  const stayPricing = await calculateRoomTypeStayPrice({
    roomTypeId: input.roomTypeId,
    checkIn: input.checkIn,
    checkOut: input.checkOut,
  });

  // Validate capacity
  const maxTotalCapacity = stayPricing.roomType.maxGuests * input.roomsCount;
  if (input.adults + input.children > maxTotalCapacity) {
    throw new Error(
      `La capacidad maxima para ${input.roomsCount} habitacion(es) de este tipo es ${maxTotalCapacity} huespedes.`
    );
  }

  // Validate extras
  const extraServices = input.extras?.length
    ? await prisma.extraService.findMany({
        where: {
          id: { in: input.extras.map((e) => e.extraServiceId) },
          isActive: true,
        },
      })
    : [];

  let extrasTotal = 0;
  const resolvedExtras = (input.extras || [])
    .map((ex) => {
      const svc = extraServices.find((s) => s.id === ex.extraServiceId);
      if (!svc || ex.quantity <= 0) return null;
      const multiplier =
        svc.pricingUnit === "PER_NIGHT"
          ? nights
          : svc.pricingUnit === "PER_PERSON"
          ? 1
          : 1;
      const totalPrice = Number((svc.price * ex.quantity * multiplier).toFixed(2));
      extrasTotal += totalPrice;
      return {
        extraServiceId: svc.id,
        quantity: ex.quantity,
        unitPrice: svc.price,
        totalPrice,
      };
    })
    .filter(Boolean) as Array<{
    extraServiceId: string;
    quantity: number;
    unitPrice: number;
    totalPrice: number;
  }>;

  const roomsSubtotal = Number((stayPricing.rawSubtotal * input.roomsCount).toFixed(2));
  const promoDiscount = Number((stayPricing.promoDiscount * input.roomsCount).toFixed(2));

  // Validate coupon if provided
  let couponDiscount = 0;
  let couponId: string | null = null;
  if (input.couponCode && input.couponCode.trim()) {
    const coupon = await prisma.coupon.findUnique({
      where: { code: input.couponCode.trim().toUpperCase() },
    });
    const now = new Date();
    if (
      !coupon ||
      !coupon.isActive ||
      coupon.validFrom > now ||
      coupon.validTo < now ||
      coupon.usedCount >= coupon.maxUses
    ) {
      throw new Error("El codigo de cupon no es valido o ha expirado");
    }
    if (roomsSubtotal < coupon.minAmount) {
      throw new Error(
        `El cupon requiere un monto minimo de $${coupon.minAmount.toFixed(2)}`
      );
    }
    couponDiscount =
      coupon.discountType === "PERCENTAGE"
        ? (roomsSubtotal * coupon.discountValue) / 100
        : coupon.discountValue;
    if (coupon.maxDiscount && couponDiscount > coupon.maxDiscount) {
      couponDiscount = coupon.maxDiscount;
    }
    couponDiscount = Number(couponDiscount.toFixed(2));
    couponId = coupon.id;
  }

  const totalDiscount = Number((promoDiscount + couponDiscount).toFixed(2));
  const taxableBase = Math.max(roomsSubtotal + extrasTotal - totalDiscount, 0);
  const taxRate = Number(settings.tax_rate || 15);
  const taxAmount = Number(((taxableBase * taxRate) / 100).toFixed(2));
  const totalAmount = Number((taxableBase + taxAmount).toFixed(2));
  const depositPercent = Number(settings.deposit_percent || 30);
  const depositRequired = Number(((totalAmount * depositPercent) / 100).toFixed(2));

  // Atomic transaction to prevent double-booking (overselling)
  const reservation = await prisma.$transaction(async (tx) => {
    const candidateRooms = await tx.room.findMany({
      where: {
        roomTypeId: input.roomTypeId,
        isActive: true,
        status: { notIn: ["MAINTENANCE", "BLOCKED"] },
        ...(input.specificRoomIds?.length
          ? { id: { in: input.specificRoomIds } }
          : {}),
      },
      include: {
        reservationRooms: {
          where: {
            reservation: {
              status: { in: ["PENDING", "CONFIRMED", "CHECKED_IN"] },
              checkIn: { lt: input.checkOut },
              checkOut: { gt: input.checkIn },
            },
          },
        },
      },
    });

    const freeRooms = candidateRooms.filter(
      (r) => r.reservationRooms.length === 0
    );

    if (freeRooms.length < input.roomsCount) {
      throw new Error(
        "Lo sentimos, las habitaciones seleccionadas acaban de ser reservadas para esas fechas. Intenta con otro tipo o unete a la lista de espera."
      );
    }

    const assignedRooms = freeRooms.slice(0, input.roomsCount);

    // Find or create Guest
    const email = input.guest.email.toLowerCase().trim();
    let guestRecord = await tx.guest.findFirst({ where: { email } });
    if (!guestRecord) {
      guestRecord = await tx.guest.create({
        data: {
          userId: input.userId ?? null,
          firstName: sanitizeInput(input.guest.firstName),
          lastName: sanitizeInput(input.guest.lastName),
          email,
          phone: input.guest.phone ? sanitizeInput(input.guest.phone) : null,
          documentType: input.guest.documentType || "CEDULA",
          documentNumber: input.guest.documentNumber
            ? sanitizeInput(input.guest.documentNumber)
            : null,
          nationality: input.guest.nationality || "Ecuatoriana",
          city: input.guest.city ? sanitizeInput(input.guest.city) : null,
          country: input.guest.country || "Ecuador",
          consentGiven: true,
          consentDate: new Date(),
        },
      });
    } else if (guestRecord.isBlacklisted) {
      throw new Error(
        "No es posible completar la reserva. Contacta con la administracion del hotel."
      );
    }

    if (couponId) {
      await tx.coupon.update({
        where: { id: couponId },
        data: { usedCount: { increment: 1 } },
      });
    }

    const code = generateReservationCode();
    const created = await tx.reservation.create({
      data: {
        code,
        guestId: guestRecord.id,
        userId: input.userId ?? guestRecord.userId ?? null,
        status: "PENDING",
        source: input.source || "WEB",
        checkIn: input.checkIn,
        checkOut: input.checkOut,
        nights,
        adults: input.adults,
        children: input.children,
        subtotal: roomsSubtotal,
        extrasTotal,
        discountAmount: totalDiscount,
        taxRate,
        taxAmount,
        totalAmount,
        paidAmount: 0,
        depositPercent,
        depositRequired,
        currency: settings.currency,
        couponId,
        specialRequests: input.specialRequests
          ? sanitizeInput(input.specialRequests)
          : null,
        earlyCheckIn: Boolean(input.earlyCheckIn),
        lateCheckOut: Boolean(input.lateCheckOut),
        qrCodeData: code,
        rooms: {
          create: assignedRooms.map((rm) => ({
            roomId: rm.id,
            roomTypeId: input.roomTypeId,
            nightlyRate: stayPricing.averageNightlyRate,
            nights,
            subtotal: stayPricing.rawSubtotal,
          })),
        },
        companions: {
          create: (input.companions || []).map((c) => ({
            fullName: sanitizeInput(c.fullName),
            documentType: c.documentType || "CEDULA",
            documentNumber: c.documentNumber
              ? sanitizeInput(c.documentNumber)
              : null,
            isChild: Boolean(c.isChild),
          })),
        },
        extras: {
          create: resolvedExtras,
        },
      },
      include: {
        guest: true,
        rooms: { include: { room: true, roomType: true } },
        extras: { include: { extraService: true } },
      },
    });

    // Notify staff
    await tx.notification.create({
      data: {
        roleSlug: "RECEPTIONIST",
        title: `Nueva Reserva ${created.code}`,
        message: `${guestRecord.firstName} ${guestRecord.lastName} reservo ${input.roomsCount} hab. por ${nights} noches.`,
        type: "INFO",
        link: `/admin/reservas`,
      },
    });

    return created;
  });

  return reservation;
}
