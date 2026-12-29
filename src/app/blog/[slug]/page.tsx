import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getPublicHotelSettings } from "@/lib/settings";
import { formatDateEC } from "@/lib/utils";
import { BarraNavegacion } from "@/components/publico/barra-navegacion";
import { PiePagina } from "@/components/publico/pie-pagina";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export default async function BlogDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const settings = await getPublicHotelSettings();
  const post = await prisma.blogPost.findUnique({ where: { slug } });

  if (!post || !post.isPublished) notFound();

  return (
    <div className="min-h-screen flex flex-col">
      <BarraNavegacion settings={settings} />
      <main className="flex-1 mx-auto max-w-3xl px-4 py-12 sm:px-6 w-full space-y-6">
        <Link href="/blog" className="text-sm font-semibold text-primary hover:underline">
          ← Volver al blog
        </Link>
        <div className="space-y-3">
          <Badge>{post.category}</Badge>
          <h1 className="text-3xl sm:text-4xl font-extrabold leading-tight">{post.title}</h1>
          <p className="text-sm text-muted-foreground">
            Por {post.authorName} • {post.publishedAt ? formatDateEC(post.publishedAt) : ""}
          </p>
        </div>
        {post.coverImage && (
          <div className="overflow-hidden rounded-3xl border border-border">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={post.coverImage} alt={post.title} className="w-full h-80 object-cover" />
          </div>
        )}
        <article className="space-y-4 text-base leading-relaxed text-foreground/90 whitespace-pre-line">
          {post.content}
        </article>
        <div className="rounded-2xl border border-border bg-card p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            <h3 className="font-bold">¿Planeas visitar {settings.hotel_city}?</h3>
            <p className="text-sm text-muted-foreground">
              Reserva directo en {settings.hotel_name} con la mejor tarifa garantizada.
            </p>
          </div>
          <Link href="/reservar">
            <Button variant="accent">Reservar Estadia</Button>
          </Link>
        </div>
      </main>
      <PiePagina settings={settings} />
    </div>
  );
}
