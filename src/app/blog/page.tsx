import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getPublicHotelSettings } from "@/lib/settings";
import { formatDateEC } from "@/lib/utils";
import { BarraNavegacion } from "@/components/publico/barra-navegacion";
import { PiePagina } from "@/components/publico/pie-pagina";
import { Badge } from "@/components/ui/badge";

export const dynamic = "force-dynamic";

export default async function BlogIndexPage() {
  const settings = await getPublicHotelSettings();
  const posts = await prisma.blogPost.findMany({
    where: { isPublished: true },
    orderBy: { publishedAt: "desc" },
  });

  return (
    <div className="min-h-screen flex flex-col">
      <BarraNavegacion settings={settings} />
      <main className="flex-1 mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 w-full space-y-8">
        <div>
          <Badge className="mb-2">Blog & Turismo</Badge>
          <h1 className="text-3xl sm:text-4xl font-extrabold">
            Descubre {settings.hotel_city} y {settings.hotel_province}
          </h1>
          <p className="text-muted-foreground mt-2">
            Guias locales, rutas naturales, gastronomia amazonica y noticias de {settings.hotel_name}.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {posts.map((post) => (
            <Link
              key={post.id}
              href={`/blog/${post.slug}`}
              className="rounded-3xl border border-border bg-card overflow-hidden hover:shadow-lg transition flex flex-col"
            >
              <div className="h-52 overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={
                    post.coverImage ||
                    "https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=900&q=80"
                  }
                  alt={post.title}
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="p-6 space-y-2 flex-1 flex flex-col justify-between">
                <div className="space-y-2">
                  <Badge variant="secondary">{post.category}</Badge>
                  <h2 className="text-xl font-bold">{post.title}</h2>
                  <p className="text-sm text-muted-foreground">{post.excerpt}</p>
                </div>
                <p className="text-xs text-muted-foreground pt-4">
                  {post.authorName} • {post.publishedAt ? formatDateEC(post.publishedAt) : ""}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </main>
      <PiePagina settings={settings} />
    </div>
  );
}
