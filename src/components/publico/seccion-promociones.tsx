"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Timer, Tag, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export interface ElementoPromocion {
  id: string;
  title: string;
  slug: string;
  description: string;
  badgeText: string;
  imageUrl: string | null;
  endsAt: string;
  minNights: number;
  roomTypeSlug?: string | null;
}

function CuentaRegresiva({ fechaFin }: { fechaFin: string }) {
  const [texto, setTexto] = useState("Calculando...");

  useEffect(() => {
    const actualizar = () => {
      const diff = new Date(fechaFin).getTime() - Date.now();
      if (diff <= 0) {
        setTexto("Últimas horas");
        return;
      }
      const dias = Math.floor(diff / (1000 * 60 * 60 * 24));
      const horas = Math.floor((diff / (1000 * 60 * 60)) % 24);
      const minutos = Math.floor((diff / (1000 * 60)) % 60);
      const segundos = Math.floor((diff / 1000) % 60);
      setTexto(
        `${dias}d ${String(horas).padStart(2, "0")}h ${String(minutos).padStart(2, "0")}m ${String(segundos).padStart(2, "0")}s`
      );
    };
    actualizar();
    const id = setInterval(actualizar, 1000);
    return () => clearInterval(id);
  }, [fechaFin]);

  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-mono font-semibold text-amber-700 dark:text-amber-300 bg-amber-500/15 px-2.5 py-1 rounded-full">
      <Timer className="h-3.5 w-3.5" /> {texto}
    </span>
  );
}

/**
 * Sección de promociones destacadas con cuenta regresiva en tiempo real.
 */
export function SeccionPromociones({ promotions }: { promotions: ElementoPromocion[] }) {
  if (promotions.length === 0) return null;

  return (
    <section id="promociones" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div>
          <Badge variant="accent" className="mb-2">
            <Tag className="h-3 w-3 mr-1" /> Ofertas Exclusivas
          </Badge>
          <h2 className="text-3xl font-extrabold tracking-tight">
            Promociones Destacadas
          </h2>
          <p className="text-muted-foreground mt-1">
            Aprovecha nuestras tarifas especiales por tiempo limitado en Logroño.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {promotions.map((promo) => (
          <div
            key={promo.id}
            className="group relative overflow-hidden rounded-3xl border border-border bg-card shadow-sm flex flex-col sm:flex-row transition hover:shadow-lg"
          >
            <div className="sm:w-2/5 relative h-52 sm:h-auto overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={
                  promo.imageUrl ||
                  "https://images.unsplash.com/photo-1540541338287-41700207dee6?auto=format&fit=crop&w=900&q=80"
                }
                alt={promo.title}
                className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
              />
              <span className="absolute top-3 left-3 rounded-full bg-accent px-3 py-1 text-xs font-extrabold text-white shadow">
                {promo.badgeText}
              </span>
            </div>

            <div className="sm:w-3/5 p-6 flex flex-col justify-between gap-4">
              <div className="space-y-2.5">
                <CuentaRegresiva fechaFin={promo.endsAt} />
                <h3 className="text-xl font-bold">{promo.title}</h3>
                <p className="text-sm text-muted-foreground">{promo.description}</p>
                <p className="text-xs font-medium text-primary">
                  Estadía mínima: {promo.minNights} {promo.minNights === 1 ? "noche" : "noches"}
                </p>
              </div>
              <Link href={promo.roomTypeSlug ? `/habitaciones/${promo.roomTypeSlug}` : "/reservar"}>
                <Button variant="default" size="sm">
                  Aprovechar Oferta <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
