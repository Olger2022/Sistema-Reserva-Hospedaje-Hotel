"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Trees, MapPin, Phone, Mail, Clock, Send, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { normalizeWhatsAppLink } from "@/lib/utils";
import type { HotelSettingsMap } from "@/lib/settings";

/**
 * Pie de pagina institucional con datos de contacto, politicas y suscripcion al boletin.
 */
export function PiePagina({ settings }: { settings: HotelSettingsMap }) {
  const [correo, setCorreo] = useState("");
  const [estadoSuscripcion, setEstadoSuscripcion] = useState<"idle" | "loading" | "done" | "error">("idle");

  async function manejarSuscripcion(e: React.FormEvent) {
    e.preventDefault();
    setEstadoSuscripcion("loading");
    try {
      const res = await fetch("/api/public/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: correo }),
      });
      if (res.ok) {
        setEstadoSuscripcion("done");
        setCorreo("");
      } else {
        setEstadoSuscripcion("error");
      }
    } catch {
      setEstadoSuscripcion("error");
    }
  }

  return (
    <footer id="contacto" className="border-t border-border bg-card text-card-foreground">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-4">
            <div className="flex items-center gap-2.5 font-bold text-lg">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                <Trees className="h-5 w-5" />
              </span>
              <span>{settings.hotel_name}</span>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed">
              {settings.hotel_description}
            </p>
            <div className="flex gap-3 text-xs font-medium">
              <a
                href={settings.facebook_url}
                target="_blank"
                rel="noreferrer"
                className="px-3 py-1.5 rounded-lg border border-border hover:bg-muted"
              >
                Facebook
              </a>
              <a
                href={settings.instagram_url}
                target="_blank"
                rel="noreferrer"
                className="px-3 py-1.5 rounded-lg border border-border hover:bg-muted"
              >
                Instagram
              </a>
              <a
                href={normalizeWhatsAppLink(
                  settings.hotel_whatsapp,
                  `Hola, quiero informacion sobre ${settings.hotel_name}`
                )}
                target="_blank"
                rel="noreferrer"
                className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700"
              >
                WhatsApp
              </a>
            </div>
          </div>

          <div className="space-y-3">
            <h4 className="font-bold text-sm uppercase tracking-wider text-accent">
              Ubicacion y Contacto
            </h4>
            <ul className="space-y-2.5 text-sm text-muted-foreground">
              <li className="flex items-start gap-2">
                <MapPin className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                <span>
                  {settings.hotel_address}, {settings.hotel_city}, {settings.hotel_province},{" "}
                  {settings.hotel_country}
                </span>
              </li>
              <li className="flex items-center gap-2">
                <Phone className="h-4 w-4 text-primary shrink-0" />
                <a href={`tel:${settings.hotel_phone}`} className="hover:text-foreground">
                  {settings.hotel_phone}
                </a>
              </li>
              <li className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-primary shrink-0" />
                <a href={`mailto:${settings.hotel_email}`} className="hover:text-foreground">
                  {settings.hotel_email}
                </a>
              </li>
              <li className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-primary shrink-0" />
                <span>
                  Entrada {settings.check_in_time} / Salida {settings.check_out_time}
                </span>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h4 className="font-bold text-sm uppercase tracking-wider text-accent">
              Explorar y Politicas
            </h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>
                <Link href="/reservar" className="hover:text-primary">
                  Motor de Reservas en Linea
                </Link>
              </li>
              <li>
                <Link href="/#habitaciones" className="hover:text-primary">
                  Habitaciones y Tarifas
                </Link>
              </li>
              <li>
                <Link href="/blog" className="hover:text-primary">
                  Guia Turistica de Logroño
                </Link>
              </li>
              <li>
                <Link href="/privacidad" className="hover:text-primary">
                  Politica de Privacidad (LOPDP Ecuador)
                </Link>
              </li>
              <li>
                <Link href="/terminos" className="hover:text-primary">
                  Terminos y Condiciones
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h4 className="font-bold text-sm uppercase tracking-wider text-accent">
              Ofertas Amazonicas (Boletin)
            </h4>
            <p className="text-xs text-muted-foreground">
              Recibe promociones de temporada, feriados de Ecuador y guias de aventura en Morona Santiago.
            </p>
            {estadoSuscripcion === "done" ? (
              <div className="flex items-center gap-2 text-xs text-emerald-600 font-semibold p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                ¡Suscripcion confirmada! Gracias por unirte.
              </div>
            ) : (
              <form onSubmit={manejarSuscripcion} className="flex gap-2">
                <Input
                  type="email"
                  required
                  value={correo}
                  onChange={(e) => setCorreo(e.target.value)}
                  placeholder="tu@correo.com"
                  aria-label="Correo para boletin informativo"
                />
                <Button type="submit" size="icon" aria-label="Suscribirse" disabled={estadoSuscripcion === "loading"}>
                  <Send className="h-4 w-4" />
                </Button>
              </form>
            )}
          </div>
        </div>

        <div className="mt-10 border-t border-border pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-muted-foreground">
          <p>
            © {new Date().getFullYear()} {settings.hotel_name} — {settings.hotel_city},{" "}
            {settings.hotel_province}, {settings.hotel_country}. Todos los derechos reservados.
          </p>
          <p>
            Moneda: {settings.currency} • Zona horaria: {settings.hotel_timezone} • RUC:{" "}
            {settings.hotel_ruc}
          </p>
        </div>
      </div>
    </footer>
  );
}
