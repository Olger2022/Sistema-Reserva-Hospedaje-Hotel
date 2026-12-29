import { Star } from "lucide-react";
import { Card } from "@/components/ui/card";

export interface ResenaPublica {
  id: string;
  rating: number;
  title: string | null;
  comment: string;
  authorName: string;
  authorCity: string | null;
}

/**
 * Muestra los testimonios y calificaciones aprobadas de huéspedes anteriores.
 */
export function SeccionResenas({
  resenas,
  nombreHotel,
}: {
  resenas: ResenaPublica[];
  nombreHotel: string;
}) {
  if (resenas.length === 0) return null;

  return (
    <section className="bg-muted/50 border-y border-border">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="text-center mb-10">
          <h2 className="text-3xl font-extrabold tracking-tight">
            Lo que dicen nuestros huéspedes
          </h2>
          <p className="text-muted-foreground mt-1">
            Calificaciones reales de viajeros que eligieron {nombreHotel}.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {resenas.map((resena) => (
            <Card key={resena.id} className="p-6 space-y-3">
              <div className="flex items-center gap-1 text-amber-500">
                {Array.from({ length: resena.rating }).map((_, idx) => (
                  <Star key={idx} className="h-4 w-4 fill-current" />
                ))}
              </div>
              {resena.title && <h3 className="font-bold text-sm">{resena.title}</h3>}
              <p className="text-sm text-muted-foreground leading-relaxed">
                “{resena.comment}”
              </p>
              <div className="pt-2 border-t border-border text-xs">
                <span className="font-semibold text-foreground">{resena.authorName}</span>
                {resena.authorCity && (
                  <span className="text-muted-foreground"> • {resena.authorCity}</span>
                )}
              </div>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}
