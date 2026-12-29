"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Calendar, Users, BedDouble, Search, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n/context";
import type { HotelSettingsMap } from "@/lib/settings";

function obtenerFechaIso(diasOffset: number) {
  const fecha = new Date();
  fecha.setDate(fecha.getDate() + diasOffset);
  return fecha.toISOString().split("T")[0];
}

/**
 * Portada principal con imagen o video de fondo y barra de búsqueda de disponibilidad.
 */
export function BuscadorPortada({ settings }: { settings: HotelSettingsMap }) {
  const router = useRouter();
  const { t } = useI18n();

  const [llegada, setLlegada] = useState(obtenerFechaIso(1));
  const [salida, setSalida] = useState(obtenerFechaIso(3));
  const [adultos, setAdultos] = useState(2);
  const [ninos, setNinos] = useState(0);
  const [habitaciones, setHabitaciones] = useState(1);

  function manejarBusqueda(e: React.FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams({
      checkIn: llegada,
      checkOut: salida,
      adults: String(adultos),
      children: String(ninos),
      rooms: String(habitaciones),
    });
    router.push(`/reservar?${params.toString()}`);
  }

  return (
    <section className="relative min-h-[88vh] flex items-center justify-center overflow-hidden">
      {settings.hero_video_url ? (
        <video
          autoPlay
          muted
          loop
          playsInline
          className="absolute inset-0 h-full w-full object-cover"
          src={settings.hero_video_url}
        />
      ) : (
        /* eslint-disable-next-line @next/next/no-img-element */
        <img
          src={settings.hero_image_url}
          alt={`${settings.hotel_name} en ${settings.hotel_city}, ${settings.hotel_province}`}
          className="absolute inset-0 h-full w-full object-cover"
        />
      )}

      <div className="absolute inset-0 bg-gradient-to-b from-black/65 via-emerald-950/55 to-background" />

      <div className="relative z-10 mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8 w-full text-center text-white space-y-8">
        <div className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-black/35 px-4 py-1.5 text-xs sm:text-sm font-medium backdrop-blur-md">
          <Sparkles className="h-4 w-4 text-amber-400" />
          <span>{t.hero.badge}</span>
        </div>

        <div className="space-y-4 max-w-3xl mx-auto">
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-tight drop-shadow">
            {settings.hotel_name}
          </h1>
          <p className="text-lg sm:text-xl text-white/90 font-normal leading-relaxed">
            {settings.hotel_slogan}
          </p>
        </div>

        <form
          onSubmit={manejarBusqueda}
          className="mx-auto max-w-5xl rounded-3xl border border-white/20 bg-card/95 text-card-foreground p-4 sm:p-5 shadow-2xl backdrop-blur-lg"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end text-left">
            <div className="space-y-1">
              <label htmlFor="hero-checkin" className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-primary" /> {t.hero.checkIn}
              </label>
              <input
                id="hero-checkin"
                type="date"
                required
                min={obtenerFechaIso(0)}
                value={llegada}
                onChange={(e) => setLlegada(e.target.value)}
                className="w-full h-11 rounded-xl border border-border bg-background px-3 text-sm font-medium"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="hero-checkout" className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-primary" /> {t.hero.checkOut}
              </label>
              <input
                id="hero-checkout"
                type="date"
                required
                min={llegada}
                value={salida}
                onChange={(e) => setSalida(e.target.value)}
                className="w-full h-11 rounded-xl border border-border bg-background px-3 text-sm font-medium"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="hero-adults" className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5 text-primary" /> {t.hero.adults}
              </label>
              <select
                id="hero-adults"
                value={adultos}
                onChange={(e) => setAdultos(Number(e.target.value))}
                className="w-full h-11 rounded-xl border border-border bg-background px-3 text-sm font-medium"
              >
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <option key={n} value={n}>{n} {n === 1 ? "Adulto" : "Adultos"}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label htmlFor="hero-children" className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5 text-primary" /> {t.hero.children}
              </label>
              <select
                id="hero-children"
                value={ninos}
                onChange={(e) => setNinos(Number(e.target.value))}
                className="w-full h-11 rounded-xl border border-border bg-background px-3 text-sm font-medium"
              >
                {[0, 1, 2, 3, 4].map((n) => (
                  <option key={n} value={n}>{n} {n === 1 ? "Niño" : "Niños"}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label htmlFor="hero-rooms" className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5">
                <BedDouble className="h-3.5 w-3.5 text-primary" /> {t.hero.rooms}
              </label>
              <select
                id="hero-rooms"
                value={habitaciones}
                onChange={(e) => setHabitaciones(Number(e.target.value))}
                className="w-full h-11 rounded-xl border border-border bg-background px-3 text-sm font-medium"
              >
                {[1, 2, 3, 4].map((n) => (
                  <option key={n} value={n}>{n} {n === 1 ? "Habitación" : "Habitaciones"}</option>
                ))}
              </select>
            </div>

            <Button type="submit" variant="accent" size="lg" className="h-11 w-full">
              <Search className="h-4 w-4" /> {t.hero.searchBtn}
            </Button>
          </div>
        </form>
      </div>
    </section>
  );
}
