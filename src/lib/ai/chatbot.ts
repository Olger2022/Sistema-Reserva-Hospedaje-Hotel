import { prisma } from "@/lib/prisma";
import { getPublicHotelSettings } from "@/lib/settings";
import { searchAvailableRoomTypes } from "@/lib/booking/pricing";
import { formatCurrency, formatDateEC } from "@/lib/utils";

export interface ChatbotReply {
  reply: string;
  suggestedAction?: {
    type: "BOOK_NOW" | "TALK_TO_HUMAN" | "WHATSAPP";
    url?: string;
    label?: string;
  };
}

export async function generateChatbotResponse(
  userMessage: string
): Promise<ChatbotReply> {
  const settings = await getPublicHotelSettings();
  const text = userMessage.trim();
  const lower = text.toLowerCase();

  // 1. Check if user mentions a reservation code (e.g. HC-261208-AMZ1)
  const codeMatch = text.match(/\bHC-[A-Z0-9]{4,8}-[A-Z0-9]{3,6}\b/i);
  if (codeMatch) {
    const code = codeMatch[0].toUpperCase();
    const res = await prisma.reservation.findUnique({
      where: { code },
      include: {
        guest: true,
        rooms: { include: { roomType: true, room: true } },
      },
    });
    if (!res) {
      return {
        reply: `No encontre ninguna reserva registrada con el codigo **${code}**. Verifica que este bien escrito o presiona "Hablar con un asesor" para revisarlo juntos.`,
        suggestedAction: { type: "TALK_TO_HUMAN", label: "Hablar con un asesor" },
      };
    }
    const roomList = res.rooms
      .map((r) => `${r.roomType.name} (Hab. #${r.room.number})`)
      .join(", ");
    return {
      reply: `Tu reserva **${res.code}** a nombre de ${res.guest.firstName} ${res.guest.lastName} esta en estado **${res.status}**.\n• Alojamiento: ${roomList}\n• Fechas: ${formatDateEC(res.checkIn)} al ${formatDateEC(res.checkOut)} (${res.nights} noches)\n• Pagado: ${formatCurrency(res.paidAmount)} de ${formatCurrency(res.totalAmount)}`,
      suggestedAction: {
        type: "BOOK_NOW",
        url: `/reservar/confirmacion/${res.code}`,
        label: "Ver detalle y QR",
      },
    };
  }

  // 2. Load real DB knowledge base (RoomTypes, FAQs, Promotions)
  const [roomTypes, faqs, promos] = await Promise.all([
    prisma.roomType.findMany({
      where: { isActive: true },
      orderBy: { basePrice: "asc" },
    }),
    prisma.faq.findMany({ where: { isPublished: true } }),
    prisma.promotion.findMany({
      where: { isActive: true, endsAt: { gte: new Date() } },
    }),
  ]);

  // 3. Check if user asks for real-time availability (e.g. two dates YYYY-MM-DD or "disponibilidad")
  const dateMatches = text.match(/\d{4}-\d{2}-\d{2}/g);
  if (dateMatches && dateMatches.length >= 2) {
    const checkIn = new Date(`${dateMatches[0]}T14:00:00Z`);
    const checkOut = new Date(`${dateMatches[1]}T12:00:00Z`);
    if (checkOut > checkIn) {
      const avail = await searchAvailableRoomTypes({
        checkIn,
        checkOut,
        adults: 2,
        children: 0,
        roomsCount: 1,
      });
      const openRooms = avail.results.filter((r) => r.isAvailable);
      if (openRooms.length === 0) {
        return {
          reply: `Para las fechas ${dateMatches[0]} al ${dateMatches[1]} no tenemos habitaciones disponibles en este momento. Puedes anotarte en nuestra lista de espera o hablar con recepcion.`,
          suggestedAction: { type: "TALK_TO_HUMAN", label: "Hablar con un asesor" },
        };
      }
      const list = openRooms
        .map(
          (r) =>
            `• ${r.name}: ${r.availableCount} disp. (${formatCurrency(
              r.pricing.rawSubtotal - r.pricing.promoDiscount
            )} por ${avail.nights} noches)`
        )
        .join("\n");
      return {
        reply: `¡Si tenemos disponibilidad del ${dateMatches[0]} al ${dateMatches[1]} (${avail.nights} noches)!\n${list}`,
        suggestedAction: {
          type: "BOOK_NOW",
          url: `/reservar?checkIn=${dateMatches[0]}&checkOut=${dateMatches[1]}`,
          label: "Reservar ahora",
        },
      };
    }
  }

  // 4. Optional external LLM API (OpenAI or Gemini) with strict anti-hallucination ground context
  const aiProvider = process.env.AI_PROVIDER || "local_fallback";
  const kbContext = `
Hotel: ${settings.hotel_name}
Ubicacion: ${settings.hotel_address}, ${settings.hotel_city}, ${settings.hotel_province}, ${settings.hotel_country}
WhatsApp: ${settings.hotel_whatsapp} | Correo: ${settings.hotel_email}
Check-in: ${settings.check_in_time} | Check-out: ${settings.check_out_time}
Moneda: ${settings.currency} | IVA: ${settings.tax_rate}% | Anticipo minimo: ${settings.deposit_percent}%
Cancelacion gratuita hasta ${settings.cancellation_hours} horas antes.
Habitaciones:
${roomTypes.map((r) => `- ${r.name}: desde $${r.basePrice}/noche (fin de semana $${r.weekendPrice || r.basePrice}), max ${r.maxGuests} huespedes. ${r.shortDesc}`).join("\n")}
Promociones activas:
${promos.map((p) => `- ${p.title} (${p.badgeText}): ${p.description}`).join("\n") || "Sin promociones activas"}
FAQs oficiales:
${faqs.map((f) => `P: ${f.question}\nR: ${f.answer}`).join("\n")}
  `.trim();

  const systemPrompt = `Eres ${settings.ai_assistant_name}. Responde en español de forma calida, breve y precisa SOLO usando la informacion verificada del hotel abajo. Si el usuario pregunta algo que NO esta en la base de conocimiento o requiere atencion personalizada, indica amablemente que un asesor humano puede ayudarle e invitale a usar el boton "Hablar con un asesor". Nunca inventes precios, politicas ni disponibilidad.\n\nBASE DE CONOCIMIENTO:\n${kbContext}`;

  if (aiProvider === "openai" && process.env.OPENAI_API_KEY) {
    try {
      const resp = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
        },
        body: JSON.stringify({
          model: process.env.OPENAI_MODEL || "gpt-4o-mini",
          temperature: 0.2,
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: text },
          ],
        }),
      });
      if (resp.ok) {
        const json = await resp.json();
        const content = json.choices?.[0]?.message?.content;
        if (content) return { reply: content };
      }
    } catch {
      // fallback to deterministic KB
    }
  }

  if (aiProvider === "gemini" && process.env.GEMINI_API_KEY) {
    try {
      const model = process.env.GEMINI_MODEL || "gemini-2.0-flash";
      const resp = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${process.env.GEMINI_API_KEY}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [
              { role: "user", parts: [{ text: `${systemPrompt}\n\nPregunta del huesped: ${text}` }] },
            ],
          }),
        }
      );
      if (resp.ok) {
        const json = await resp.json();
        const content = json.candidates?.[0]?.content?.parts?.[0]?.text;
        if (content) return { reply: content };
      }
    } catch {
      // fallback
    }
  }

  // 5. Deterministic KB + Anti-hallucination matching
  if (/precio|tarifa|cu[aá]nto|habitaci[oó]n|cuarto|suite|caba[nñ]a/i.test(lower)) {
    const lines = roomTypes
      .map(
        (r) =>
          `• **${r.name}**: desde ${formatCurrency(r.basePrice)}/noche (max. ${r.maxGuests} pers.)`
      )
      .join("\n");
    return {
      reply: `En **${settings.hotel_name}** (${settings.hotel_city}) contamos con estas opciones:\n${lines}\n\nSi quieres revisar disponibilidad exacta, enviame dos fechas (ej: \`2026-12-20 al 2026-12-22\`) o inicia tu reserva online.`,
      suggestedAction: { type: "BOOK_NOW", url: "/reservar", label: "Ver disponibilidad" },
    };
  }

  if (/ubicaci[oó]n|d[oó]nde|llegar|direcci[oó]n|mapa|logro[nñ]o/i.test(lower)) {
    return {
      reply: `Estamos ubicados en **${settings.hotel_address}, ${settings.hotel_city}, ${settings.hotel_province}, ${settings.hotel_country}**, a 35 minutos al sur de Macas por la via Troncal Amazonica E45.`,
      suggestedAction: { type: "BOOK_NOW", url: "/#contacto", label: "Ver mapa" },
    };
  }

  if (/pago|tarjeta|transferencia|payphone|paypal|anticipo|iva/i.test(lower)) {
    return {
      reply: `Aceptamos **PayPhone Ecuador**, tarjetas con **Stripe**, **PayPal**, **transferencia bancaria** (con comprobante) y **pago en recepcion**. Puedes abonar el 100% o un anticipo del ${settings.deposit_percent}%. El IVA configurado es del ${settings.tax_rate}%.`,
    };
  }

  if (/check-in|check-out|hora|cancel|pol[ií]tica/i.test(lower)) {
    return {
      reply: `• Check-in: desde las **${settings.check_in_time}**\n• Check-out: hasta las **${settings.check_out_time}**\n• Cancelacion gratuita hasta **${settings.cancellation_hours} horas** antes de la llegada.`,
    };
  }

  if (/promo|oferta|descuento|cup[oó]n/i.test(lower)) {
    const pText = promos.length
      ? promos.map((p) => `• **${p.title}** (${p.badgeText}): ${p.description}`).join("\n")
      : "Por ahora puedes usar el cupon **AMAZONIA10** para 10% de descuento en tu reserva web.";
    return {
      reply: `Promociones vigentes en ${settings.hotel_name}:\n${pText}`,
      suggestedAction: { type: "BOOK_NOW", url: "/reservar", label: "Reservar con descuento" },
    };
  }

  if (/asesor|persona|humano|whatsapp|ayuda|recepci[oó]n/i.test(lower)) {
    return {
      reply: `Con gusto te conecto con nuestro equipo de recepcion en ${settings.hotel_city}. Puedes transferir este chat a un asesor en vivo o escribirnos directo por WhatsApp (${settings.hotel_whatsapp}).`,
      suggestedAction: { type: "TALK_TO_HUMAN", label: "Hablar con un asesor" },
    };
  }

  // Check FAQ semantic word overlap
  for (const faq of faqs) {
    const words = faq.question.toLowerCase().split(/\s+/).filter((w) => w.length > 4);
    const hits = words.filter((w) => lower.includes(w));
    if (hits.length >= 2) {
      return { reply: faq.answer };
    }
  }

  // Strict anti-hallucination escalation
  return {
    reply: `No tengo ese dato exacto en mi base de conocimiento verificada, y prefiero no darte informacion incorrecta. ¿Deseas hablar con un asesor de **${settings.hotel_name}** en vivo o por WhatsApp (${settings.hotel_whatsapp})?`,
    suggestedAction: { type: "TALK_TO_HUMAN", label: "Hablar con un asesor" },
  };
}
