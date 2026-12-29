import Link from "next/link";
import { Badge } from "@/components/ui/badge";

export interface ArticuloBlogResumen {
  id: string;
  slug: string;
  title: string;
  category: string;
  excerpt: string;
  coverImage: string | null;
}

/**
 * Vista previa de los articulos recientes del blog turistico en la pagina de inicio.
 */
export function SeccionBlog({
  articulos,
  nombreHotel,
}: {
  articulos: ArticuloBlogResumen[];
  nombreHotel: string;
}) {
  if (articulos.length === 0) return null;

  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="flex items-end justify-between mb-8">
        <div>
          <h2 className="text-3xl font-extrabold tracking-tight">
            Noticias y Guias de Viaje
          </h2>
          <p className="text-muted-foreground mt-1">
            Rutas recomendadas y novedades de {nombreHotel}.
          </p>
        </div>
        <Link href="/blog" className="text-sm font-semibold text-primary hover:underline">
          Ver todos los articulos →
        </Link>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {articulos.map((articulo) => (
          <Link
            key={articulo.id}
            href={`/blog/${articulo.slug}`}
            className="rounded-3xl border border-border bg-card overflow-hidden hover:shadow-lg transition group"
          >
            <div className="h-48 overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={
                  articulo.coverImage ||
                  "https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=900&q=80"
                }
                alt={articulo.title}
                className="h-full w-full object-cover group-hover:scale-105 transition duration-500"
              />
            </div>
            <div className="p-5 space-y-2">
              <Badge variant="secondary">{articulo.category}</Badge>
              <h3 className="font-bold text-base group-hover:text-primary transition">
                {articulo.title}
              </h3>
              <p className="text-xs text-muted-foreground line-clamp-2">
                {articulo.excerpt}
              </p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
