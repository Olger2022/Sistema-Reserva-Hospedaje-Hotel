import { prisma } from "@/lib/prisma";
import { getPublicHotelSettings } from "@/lib/settings";
import { BarraNavegacion } from "@/components/publico/barra-navegacion";
import { PiePagina } from "@/components/publico/pie-pagina";
import { BuscadorPortada } from "@/components/publico/buscador-portada";
import { SeccionPromociones } from "@/components/publico/seccion-promociones";
import { SeccionHabitaciones } from "@/components/publico/seccion-habitaciones";
import { GaleriaImagenes } from "@/components/publico/galeria-imagenes";
import { SeccionServicios } from "@/components/publico/seccion-servicios";
import { SeccionTurismo } from "@/components/publico/seccion-turismo";
import { SeccionResenas } from "@/components/publico/seccion-resenas";
import { SeccionBlog } from "@/components/publico/seccion-blog";
import { SeccionPreguntasFrecuentes } from "@/components/publico/seccion-preguntas-frecuentes";
import { SeccionUbicacion } from "@/components/publico/seccion-ubicacion";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const settings = await getPublicHotelSettings();

  const [roomTypes, promotions, reviews, faqs, blogPosts] = await Promise.all([
    prisma.roomType.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
      include: {
        images: { orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }] },
        amenities: { include: { amenity: true } },
        _count: { select: { rooms: { where: { isActive: true } } } },
      },
    }),
    prisma.promotion.findMany({
      where: {
        isActive: true,
        isFeatured: true,
        endsAt: { gte: new Date() },
      },
      include: { roomType: { select: { slug: true } } },
      orderBy: { endsAt: "asc" },
      take: 4,
    }),
    prisma.review.findMany({
      where: { status: "APPROVED" },
      orderBy: { createdAt: "desc" },
      take: 6,
    }),
    prisma.faq.findMany({
      where: { isPublished: true },
      orderBy: { sortOrder: "asc" },
    }),
    prisma.blogPost.findMany({
      where: { isPublished: true },
      orderBy: { publishedAt: "desc" },
      take: 3,
    }),
  ]);

  const imagenesGaleria = roomTypes.flatMap((rt) =>
    rt.images.map((img) => ({
      id: img.id,
      url: img.url,
      alt: img.alt,
      roomName: rt.name,
    }))
  );

  const elementosPromocion = promotions.map((p) => ({
    id: p.id,
    title: p.title,
    slug: p.slug,
    description: p.description,
    badgeText: p.badgeText,
    imageUrl: p.imageUrl,
    endsAt: p.endsAt.toISOString(),
    minNights: p.minNights,
    roomTypeSlug: p.roomType?.slug ?? null,
  }));

  return (
    <div className="min-h-screen flex flex-col">
      <BarraNavegacion settings={settings} />

      <main className="flex-1">
        <BuscadorPortada settings={settings} />
        <SeccionPromociones promotions={elementosPromocion} />
        <SeccionHabitaciones tiposHabitacion={roomTypes} moneda={settings.currency} />
        <GaleriaImagenes images={imagenesGaleria} />
        <SeccionServicios ciudadHotel={settings.hotel_city} />
        <SeccionTurismo
          ciudadHotel={settings.hotel_city}
          provinciaHotel={settings.hotel_province}
        />
        <SeccionResenas resenas={reviews} nombreHotel={settings.hotel_name} />
        <SeccionBlog articulos={blogPosts} nombreHotel={settings.hotel_name} />
        <SeccionPreguntasFrecuentes faqs={faqs} />
        <SeccionUbicacion settings={settings} />
      </main>

      <PiePagina settings={settings} />
    </div>
  );
}
