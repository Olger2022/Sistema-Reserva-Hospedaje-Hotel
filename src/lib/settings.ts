import { prisma } from "@/lib/prisma";

export interface HotelSettingsMap {
  hotel_name: string;
  hotel_slogan: string;
  hotel_description: string;
  hotel_address: string;
  hotel_city: string;
  hotel_province: string;
  hotel_country: string;
  hotel_phone: string;
  hotel_whatsapp: string;
  hotel_email: string;
  hotel_ruc: string;
  hotel_timezone: string;
  currency: string;
  tax_rate: number;
  deposit_percent: number;
  check_in_time: string;
  check_out_time: string;
  cancellation_hours: number;
  cancellation_penalty_percent: number;
  hero_image_url: string;
  hero_video_url: string;
  facebook_url: string;
  instagram_url: string;
  tiktok_url: string;
  map_lat: number;
  map_lng: number;
  ai_assistant_name: string;
  ai_welcome_message: string;
  sri_environment: string;
  sri_establishment: string;
  sri_emission_point: string;
  invoice_sequence: number;
  [key: string]: string | number | boolean;
}

export const DEFAULT_SETTINGS: HotelSettingsMap = {
  hotel_name: "Hospedaje Caballerito",
  hotel_slogan: "Tu refugio cálido en el corazón de la Amazonía ecuatoriana",
  hotel_description:
    "Hospitalidad amazónica en Logroño, Morona Santiago. Descansa rodeado de ríos cristalinos, cascadas sagradas, selva viva y gastronomía auténtica.",
  hotel_address: "Av. 24 de Mayo y Calle Amazonas, Logroño",
  hotel_city: "Logroño",
  hotel_province: "Morona Santiago",
  hotel_country: "Ecuador",
  hotel_phone: "+593961167612",
  hotel_whatsapp: process.env.HOTEL_WHATSAPP_NUMBER || "+593961167612",
  hotel_email: "reservas@hospedajecaballerito.com",
  hotel_ruc: "1490001234001",
  hotel_timezone: process.env.HOTEL_TIMEZONE || "America/Guayaquil",
  currency: "USD",
  tax_rate: 15,
  deposit_percent: 30,
  check_in_time: "14:00",
  check_out_time: "12:00",
  cancellation_hours: 48,
  cancellation_penalty_percent: 30,
  hero_image_url:
    "https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=1920&q=80",
  hero_video_url: "",
  facebook_url: "https://facebook.com/hospedajecaballerito",
  instagram_url: "https://instagram.com/hospedajecaballerito",
  tiktok_url: "https://tiktok.com/@hospedajecaballerito",
  map_lat: -2.6208,
  map_lng: -78.2036,
  ai_assistant_name: "Kuri — Asistente de Hospedaje Caballerito",
  ai_welcome_message:
    "¡Hola! Soy Kuri, asistente virtual de Hospedaje Caballerito en Logroño, Morona Santiago. ¿En qué puedo ayudarte hoy con tu estadía?",
  sri_environment: "PRUEBAS",
  sri_establishment: "001",
  sri_emission_point: "001",
  invoice_sequence: 1,
};

function parseSettingValue(value: string, type: string): string | number | boolean {
  if (type === "NUMBER") {
    const n = Number(value);
    return Number.isFinite(n) ? n : 0;
  }
  if (type === "BOOLEAN") {
    return value === "true" || value === "1";
  }
  return value;
}

export async function getHotelSettings(): Promise<HotelSettingsMap> {
  try {
    const rows = await prisma.setting.findMany();
    const result: HotelSettingsMap = { ...DEFAULT_SETTINGS };
    for (const row of rows) {
      result[row.key] = parseSettingValue(row.value, row.type);
    }
    return result;
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export async function getPublicHotelSettings(): Promise<HotelSettingsMap> {
  try {
    const rows = await prisma.setting.findMany({ where: { isPublic: true } });
    const result: HotelSettingsMap = { ...DEFAULT_SETTINGS };
    for (const row of rows) {
      result[row.key] = parseSettingValue(row.value, row.type);
    }
    return result;
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export async function getSettingValue(key: string): Promise<string> {
  try {
    const row = await prisma.setting.findUnique({ where: { key } });
    if (row) return row.value;
  } catch {
    // ignore if table not yet migrated
  }
  const fallback = DEFAULT_SETTINGS[key];
  return fallback !== undefined ? String(fallback) : "";
}
