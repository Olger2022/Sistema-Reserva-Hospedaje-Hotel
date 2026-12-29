import { UtensilsCrossed, Waves, CalendarHeart, Wifi, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

const SERVICIOS_HOTEL = [
  {
    icono: UtensilsCrossed,
    titulo: "Restaurante Amazónico",
    descripcion:
      "Ayampaco de tilapia, tigrillo, café de altura y té de guayusa fresca preparado al momento.",
  },
  {
    icono: Waves,
    titulo: "Ríos y Cascadas de Logroño",
    descripcion:
      "Coordinamos excursiones hacia los balnearios del río Upano, cascadas y cavernas de Morona Santiago.",
  },
  {
    icono: CalendarHeart,
    titulo: "Eventos y Retiros",
    descripcion:
      "Salón acogedor para talleres, retiros corporativos, bodas íntimas y celebraciones familiares.",
  },
  {
    icono: Wifi,
    titulo: "Confort y Conectividad",
    descripcion:
      "Fibra óptica estable, parqueadero privado vigilado, aire acondicionado y agua caliente 24/7.",
  },
];

/**
 * Sección de servicios, restaurante y amenidades generales del hospedaje.
 */
export function SeccionServicios({ ciudadHotel }: { ciudadHotel: string }) {
  return (
    <section className="bg-muted/60 border-y border-border">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <Badge className="mb-2">
            <Sparkles className="h-3 w-3 mr-1" /> Experiencia Integral
          </Badge>
          <h2 className="text-3xl font-extrabold tracking-tight">
            Servicios, Restaurante y Eventos
          </h2>
          <p className="text-muted-foreground mt-2">
            Todo lo que necesitas para una estadía memorable en {ciudadHotel}.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {SERVICIOS_HOTEL.map((servicio) => {
            const Icono = servicio.icono;
            return (
              <Card key={servicio.titulo} className="p-6 space-y-3 hover:border-primary/40 transition">
                <div className="w-11 h-11 rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
                  <Icono className="h-6 w-6" />
                </div>
                <h3 className="font-bold text-base">{servicio.titulo}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {servicio.descripcion}
                </p>
              </Card>
            );
          })}
        </div>
      </div>
    </section>
  );
}
