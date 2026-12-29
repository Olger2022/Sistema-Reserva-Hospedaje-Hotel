import { MapPin, Trees } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { normalizeWhatsAppLink } from "@/lib/utils";
import type { HotelSettingsMap } from "@/lib/settings";

/**
 * Mapa interactivo y accesos rapidos para llegar al hospedaje en Logroño.
 */
export function SeccionUbicacion({ settings }: { settings: HotelSettingsMap }) {
  return (
    <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
      <div className="rounded-3xl border border-border bg-card overflow-hidden grid grid-cols-1 lg:grid-cols-5 shadow-sm">
        <div className="lg:col-span-2 p-8 flex flex-col justify-between space-y-6">
          <div className="space-y-3">
            <Badge>
              <MapPin className="h-3 w-3 mr-1" /> Como Llegar
            </Badge>
            <h2 className="text-2xl font-extrabold">
              Encuentranos en {settings.hotel_city}
            </h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Estamos en el corazon de {settings.hotel_city}, provincia de{" "}
              {settings.hotel_province}, {settings.hotel_country}. Acceso directo por la
              Troncal Amazonica E45 a 35 minutos de Macas.
            </p>
            <p className="text-sm font-medium">
              📍 {settings.hotel_address}
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <a
              href={`https://www.openstreetmap.org/?mlat=${settings.map_lat}&mlon=${settings.map_lng}#map=15/${settings.map_lat}/${settings.map_lng}`}
              target="_blank"
              rel="noreferrer"
            >
              <Button variant="outline" size="sm">
                Abrir Mapa Completo
              </Button>
            </a>
            <a
              href={normalizeWhatsAppLink(
                settings.hotel_whatsapp,
                `Hola, necesito indicaciones para llegar a ${settings.hotel_name} en ${settings.hotel_city}`
              )}
              target="_blank"
              rel="noreferrer"
            >
              <Button variant="accent" size="sm">
                <Trees className="h-4 w-4" /> Pedir Ubicacion por WhatsApp
              </Button>
            </a>
          </div>
        </div>
        <div className="lg:col-span-3 min-h-[320px] bg-muted">
          <iframe
            title={`Mapa de ubicacion de ${settings.hotel_name} en ${settings.hotel_city}`}
            className="w-full h-full min-h-[320px] border-0"
            loading="lazy"
            src={`https://www.openstreetmap.org/export/embed.html?bbox=${Number(settings.map_lng) - 0.025}%2C${Number(settings.map_lat) - 0.02}%2C${Number(settings.map_lng) + 0.025}%2C${Number(settings.map_lat) + 0.02}&layer=mapnik&marker=${settings.map_lat}%2C${settings.map_lng}`}
          />
        </div>
      </div>
    </section>
  );
}
