import { describe, it, expect } from "vitest";
import crypto from "crypto";
import {
  encryptSensitive,
  decryptSensitive,
  validatePasswordPolicy,
  sanitizeInput,
} from "@/lib/security";
import { generateTotpSecret, verifyTotpCode } from "@/lib/auth/totp";
import { generateSriAccessKey } from "@/lib/payments/invoice";
import { parseIcalText } from "@/lib/booking/ical";
import { isEcuadorHolidayOrWeekend } from "@/lib/booking/pricing";
import { normalizeWhatsAppLink, diffNights, normalizarBusqueda, coincideBusqueda } from "@/lib/utils";

describe("Seguridad y Cifrado", () => {
  it("valida politica de contraseña segura", () => {
    expect(validatePasswordPolicy("debil").valid).toBe(false);
    expect(validatePasswordPolicy("SinSimbolo1").valid).toBe(false);
    expect(validatePasswordPolicy("Caballerito2026!").valid).toBe(true);
  });

  it("cifra y descifra datos sensibles con AES-256-GCM", () => {
    const plain = "1490001234001-secreto-2fa";
    const enc = encryptSensitive(plain);
    expect(enc).not.toBe(plain);
    expect(decryptSensitive(enc)).toBe(plain);
  });

  it("sanitiza etiquetas XSS", () => {
    expect(sanitizeInput("<script>alert(1)</script>")).toBe(
      "&lt;script&gt;alert(1)&lt;/script&gt;"
    );
  });
});

describe("TOTP 2FA", () => {
  it("genera secreto Base32 y rechaza codigos invalidos", () => {
    const secret = generateTotpSecret();
    expect(secret.length).toBeGreaterThanOrEqual(20);
    expect(verifyTotpCode(secret, "000000")).toBe(false);
    expect(verifyTotpCode(secret, "abc")).toBe(false);
  });
});

describe("Facturacion SRI Ecuador y Motor de Reservas", () => {
  it("genera clave de acceso SRI de exactamente 49 digitos numericos", () => {
    const key = generateSriAccessKey({
      issuedAt: new Date("2026-12-08T12:00:00Z"),
      ruc: "1490001234001",
      environment: "PRUEBAS",
      establishment: "001",
      emissionPoint: "001",
      sequential: "000000001",
    });
    expect(key).toMatch(/^\d{49}$/);
  });

  it("detecta feriados nacionales de Ecuador y fines de semana", () => {
    const christmas = new Date("2026-12-25T12:00:00Z");
    const friday = new Date("2026-12-11T12:00:00Z");
    const tuesday = new Date("2026-12-08T12:00:00Z");
    expect(isEcuadorHolidayOrWeekend(christmas).isHoliday).toBe(true);
    expect(isEcuadorHolidayOrWeekend(friday).isWeekend).toBe(true);
    expect(isEcuadorHolidayOrWeekend(tuesday).isWeekend).toBe(false);
  });

  it("calcula noches entre fechas correctamente", () => {
    const d1 = new Date("2026-12-10T14:00:00Z");
    const d2 = new Date("2026-12-13T12:00:00Z");
    expect(diffNights(d1, d2)).toBe(3);
  });

  it("parsea eventos VEVENT de un feed iCal", () => {
    const sampleIcs = [
      "BEGIN:VCALENDAR",
      "BEGIN:VEVENT",
      "UID:booking-123",
      "SUMMARY:Reserva Booking",
      "DTSTART;VALUE=DATE:20270110",
      "DTEND;VALUE=DATE:20270112",
      "END:VEVENT",
      "END:VCALENDAR",
    ].join("\r\n");

    const events = parseIcalText(sampleIcs);
    expect(events).toHaveLength(1);
    expect(events[0].uid).toBe("booking-123");
    expect(events[0].summary).toBe("Reserva Booking");
  });
});

describe("WhatsApp Helper", () => {
  it("formatea enlace wa.me con mensaje codificado", () => {
    const url = normalizeWhatsAppLink("+593961167612", "Hola Hospedaje Caballerito");
    expect(url).toContain("https://wa.me/593961167612?text=");
    expect(crypto.createHash("sha256").update(url).digest("hex")).toHaveLength(64);
  });
});

describe("Filtros y Busqueda Normalizada", () => {
  it("normaliza tildes y mayusculas conservando la ñ", () => {
    expect(normalizarBusqueda("Habitacion Amazonica Logroño")).toBe("habitacion amazonica logroño");
    expect(normalizarBusqueda("Sofía Pérez")).toBe("sofia perez");
    expect(coincideBusqueda(["Suite Amazonica Caballerito", "301"], "amazónica")).toBe(true);
    expect(coincideBusqueda(["Cabaña Familiar Rio Upano"], "cabaña")).toBe(true);
    expect(coincideBusqueda(["Habitacion Doble"], "suite")).toBe(false);
  });
});
