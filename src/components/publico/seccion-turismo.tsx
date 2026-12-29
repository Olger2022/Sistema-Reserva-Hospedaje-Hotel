import Link from "next/link";
import { ArrowRight, Compass } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

const ATRACTIVOS_TURISTICOS = [
  {
    titulo: "Rio Upano & Balnearios Naturales",
    etiqueta: "Naturaleza & Aventura",
    imagen:
      "https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=900&q=80",
    descripcion:
      "Aguas cristalinas rodeadas de vegetacion subtropical ideales para rafting, fotografia y descanso.",
  },
  {
    titulo: "Cultura Viva Shuar",
    etiqueta: "Cultura Ancestral",
    imagen:
      "https://images.unsplash.com/photo-1542273917363-3b1817f69a2d?auto=format&fit=crop&w=900&q=80",
    descripcion:
      "Encuentros comunitarios, artesanias en mullos y sabiduria ancestral del bosque amazonico.",
  },
  {
    titulo: "Gastronomia de Morona Santiago",
    etiqueta: "Sabores Locales",
    imagen:
      "https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=900&q=80",
    descripcion:
      "Cacao fino de aroma, chontaduro, yuca asada y platos tradicionales envueltos en hoja de bijao.",
  },
];

/**
 * Seccion turistica dedicada a Logroño y la provincia de Morona Santiago.
 */
export function SeccionTurismo({
  ciudadHotel,
  provinciaHotel,
}: {
  ciudadHotel: string;
  provinciaHotel: string;
}) {
  return (
    <section id="turismo" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
        <div>
          <Badge variant="accent" className="mb-2">
            <Compass className="h-3 w-3 mr-1" /> Descubre {provinciaHotel}
          </Badge>
          <h2 className="text-3xl font-extrabold tracking-tight">
            Naturaleza, Cultura y Gastronomia en {ciudadHotel}
          </h2>
          <p className="text-muted-foreground mt-1 max-w-2xl">
            Vive la magia de la Amazonia ecuatoriana entre cascadas escondidas, senderos ecologicos y hospitalidad local.
          </p>
        </div>
        <Link href="/blog">
          <Button variant="outline">
            Explorar Blog Turistico <ArrowRight className="h-4 w-4" />
          </Button>
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {ATRACTIVOS_TURISTICOS.map((lugar) => (
          <div
            key={lugar.titulo}
            className="overflow-hidden rounded-3xl border border-border bg-card shadow-sm group"
          >
            <div className="h-56 overflow-hidden relative">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={lugar.imagen}
                alt={lugar.titulo}
                className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
              />
              <span className="absolute top-3 left-3 rounded-full bg-black/65 backdrop-blur px-3 py-1 text-xs font-semibold text-white">
                {lugar.etiqueta}
              </span>
            </div>
            <div className="p-5 space-y-2">
              <h3 className="font-bold text-lg">{lugar.titulo}</h3>
              <p className="text-sm text-muted-foreground">{lugar.descripcion}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
