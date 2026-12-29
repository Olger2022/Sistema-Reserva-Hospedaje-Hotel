import Link from "next/link";
import { ArrowRight, BedDouble, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { formatCurrency } from "@/lib/utils";

export interface TarjetaTipoHabitacion {
  id: string;
  name: string;
  slug: string;
  shortDesc: string;
  basePrice: number;
  maxGuests: number;
  sizeSqm: number | null;
  images: Array<{ url: string }>;
  amenities: Array<{ amenity: { id: string; name: string } }>;
}

/**
 * Muestra la vitrina principal de tipos de habitacion del hospedaje.
 */
export function SeccionHabitaciones({
  tiposHabitacion,
  moneda,
}: {
  tiposHabitacion: TarjetaTipoHabitacion[];
  moneda: string;
}) {
  return (
    <section id="habitaciones" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
        <div>
          <Badge className="mb-2">
            <BedDouble className="h-3 w-3 mr-1" /> Alojamiento Confortable
          </Badge>
          <h2 className="text-3xl font-extrabold tracking-tight">
            Nuestras Habitaciones
          </h2>
          <p className="text-muted-foreground mt-1">
            Espacios diseñados con calidez amazonica para descansar despues de explorar Logroño.
          </p>
        </div>
        <Link href="/reservar">
          <Button variant="outline">
            Ver disponibilidad completa <ArrowRight className="h-4 w-4" />
          </Button>
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {tiposHabitacion.map((rt) => {
          const imagenPrincipal =
            rt.images[0]?.url ||
            "https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=900&q=80";
          return (
            <Card
              key={rt.id}
              className="overflow-hidden flex flex-col justify-between group hover:shadow-xl transition-all duration-300"
            >
              <div>
                <div className="relative h-52 overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={imagenPrincipal}
                    alt={rt.name}
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                  <span className="absolute bottom-3 right-3 rounded-xl bg-black/75 backdrop-blur px-3 py-1 text-white text-sm font-bold">
                    {formatCurrency(rt.basePrice, moneda)}{" "}
                    <span className="text-[11px] font-normal text-white/80">/ noche</span>
                  </span>
                </div>

                <CardContent className="p-5 space-y-3">
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <Users className="h-3.5 w-3.5 text-primary" /> Hasta {rt.maxGuests} huespedes
                    </span>
                    {rt.sizeSqm && <span>{rt.sizeSqm} m²</span>}
                  </div>

                  <h3 className="text-lg font-bold leading-snug">{rt.name}</h3>
                  <p className="text-xs text-muted-foreground line-clamp-2">
                    {rt.shortDesc}
                  </p>

                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {rt.amenities.slice(0, 3).map(({ amenity }) => (
                      <span
                        key={amenity.id}
                        className="text-[11px] rounded-full bg-muted px-2.5 py-0.5 text-muted-foreground"
                      >
                        {amenity.name}
                      </span>
                    ))}
                  </div>
                </CardContent>
              </div>

              <div className="px-5 pb-5 flex gap-2">
                <Link href={`/habitaciones/${rt.slug}`} className="flex-1">
                  <Button variant="outline" size="sm" className="w-full">
                    Detalles
                  </Button>
                </Link>
                <Link href={`/reservar?roomType=${rt.slug}`} className="flex-1">
                  <Button variant="default" size="sm" className="w-full">
                    Reservar
                  </Button>
                </Link>
              </div>
            </Card>
          );
        })}
      </div>
    </section>
  );
}
