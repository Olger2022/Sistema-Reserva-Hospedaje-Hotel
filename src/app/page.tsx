import Link from "next/link";
import {
  Trees,
  UtensilsCrossed,
  Waves,
  CalendarHeart,
  Wifi,
  Star,
  MapPin,
  ArrowRight,
  Users,
  BedDouble,
  Sparkles,
  Compass,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getPublicHotelSettings } from "@/lib/settings";
import { formatCurrency, normalizeWhatsAppLink } from "@/lib/utils";
import { PublicNavbar } from "@/components/public/navbar";
import { PublicFooter } from "@/components/public/footer";
import { HeroSearch } from "@/components/public/hero-search";
import { PromotionsSection } from "@/components/public/promotions-section";
import { GalleryLightbox } from "@/components/public/gallery-lightbox";
import { FaqSection } from "@/components/public/faq-section";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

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

  const galleryImages = roomTypes.flatMap((rt) =>
    rt.images.map((img) => ({
      id: img.id,
      url: img.url,
      alt: img.alt,
      roomName: rt.name,
    }))
  );

  const promoItems = promotions.map((p) => ({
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

  const services = [
    {
      icon: UtensilsCrossed,
      title: "Restaurante Amazónico",
      desc: "Ayampaco de tilapia, tigrillo, café de altura y té de guayusa fresca preparado al momento.",
    },
    {
      icon: Waves,
      title: "Ríos y Cascadas de Logroño",
      desc: "Coordinamos excursiones hacia los balnearios del río Upano, cascadas y cavernas de Morona Santiago.",
    },
    {
      icon: CalendarHeart,
      title: "Eventos y Retiros",
      desc: "Salón acogedor para talleres, retiros corporativos, bodas íntimas y celebraciones familiares.",
    },
    {
      icon: Wifi,
      title: "Confort y Conectividad",
      desc: "Fibra óptica estable, parqueadero privado vigilado, aire acondicionado y agua caliente 24/7.",
    },
  ];

  const tourismSpots = [
    {
      title: "Río Upano & Balnearios Naturales",
      tag: "Naturaleza & Aventura",
      img: "https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=900&q=80",
      desc: "Aguas cristalinas rodeadas de vegetación subtropical ideales para rafting, fotografía y descanso.",
    },
    {
      title: "Cultura Viva Shuar",
      tag: "Cultura Ancestral",
      img: "https://images.unsplash.com/photo-1542273917363-3b1817f69a2d?auto=format&fit=crop&w=900&q=80",
      desc: "Encuentros comunitarios, artesanías en mullos y sabiduría ancestral del bosque amazónico.",
    },
    {
      title: "Gastronomía de Morona Santiago",
      tag: "Sabores Locales",
      img: "https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=900&q=80",
      desc: "Cacao fino de aroma, chontaduro, yuca asada y platos tradicionales envueltos en hoja de bijao.",
    },
  ];

  return (
    <div className="min-h-screen flex flex-col">
      <PublicNavbar settings={settings} />

      <main className="flex-1">
        <HeroSearch settings={settings} />

        {/* Promociones con cuenta regresiva */}
        <PromotionsSection promotions={promoItems} />

        {/* Habitaciones */}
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
                Espacios diseñados con calidez amazónica para descansar después de explorar Logroño.
              </p>
            </div>
            <Link href="/reservar">
              <Button variant="outline">
                Ver disponibilidad completa <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {roomTypes.map((rt) => {
              const primary = rt.images[0]?.url ||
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
                        src={primary}
                        alt={rt.name}
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                      />
                      <span className="absolute bottom-3 right-3 rounded-xl bg-black/75 backdrop-blur px-3 py-1 text-white text-sm font-bold">
                        {formatCurrency(rt.basePrice, settings.currency)}{" "}
                        <span className="text-[11px] font-normal text-white/80">/ noche</span>
                      </span>
                    </div>

                    <CardContent className="p-5 space-y-3">
                      <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span className="inline-flex items-center gap-1">
                          <Users className="h-3.5 w-3.5 text-primary" /> Hasta {rt.maxGuests} huéspedes
                        </span>
                        <span>{rt.sizeSqm} m²</span>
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

        {/* Galería con Lightbox */}
        <GalleryLightbox images={galleryImages} />

        {/* Servicios e Instalaciones */}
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
                Todo lo que necesitas para una estadía memorable en {settings.hotel_city}.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {services.map((srv) => {
                const Icon = srv.icon;
                return (
                  <Card key={srv.title} className="p-6 space-y-3 hover:border-primary/40 transition">
                    <div className="w-11 h-11 rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
                      <Icon className="h-6 w-6" />
                    </div>
                    <h3 className="font-bold text-base">{srv.title}</h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">{srv.desc}</p>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        {/* Turismo Logroño y Morona Santiago */}
        <section id="turismo" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <Badge variant="accent" className="mb-2">
                <Compass className="h-3 w-3 mr-1" /> Descubre {settings.hotel_province}
              </Badge>
              <h2 className="text-3xl font-extrabold tracking-tight">
                Naturaleza, Cultura y Gastronomía en {settings.hotel_city}
              </h2>
              <p className="text-muted-foreground mt-1 max-w-2xl">
                Vive la magia de la Amazonía ecuatoriana entre cascadas escondidas, senderos ecológicos y hospitalidad local.
              </p>
            </div>
            <Link href="/blog">
              <Button variant="outline">
                Explorar Blog Turístico <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {tourismSpots.map((spot) => (
              <div
                key={spot.title}
                className="overflow-hidden rounded-3xl border border-border bg-card shadow-sm group"
              >
                <div className="h-56 overflow-hidden relative">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={spot.img}
                    alt={spot.title}
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                  <span className="absolute top-3 left-3 rounded-full bg-black/65 backdrop-blur px-3 py-1 text-xs font-semibold text-white">
                    {spot.tag}
                  </span>
                </div>
                <div className="p-5 space-y-2">
                  <h3 className="font-bold text-lg">{spot.title}</h3>
                  <p className="text-sm text-muted-foreground">{spot.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Testimonios */}
        {reviews.length > 0 && (
          <section className="bg-muted/50 border-y border-border">
            <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
              <div className="text-center mb-10">
                <h2 className="text-3xl font-extrabold tracking-tight">
                  Lo que dicen nuestros huéspedes
                </h2>
                <p className="text-muted-foreground mt-1">
                  Calificaciones reales de viajeros que eligieron {settings.hotel_name}.
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {reviews.map((rev) => (
                  <Card key={rev.id} className="p-6 space-y-3">
                    <div className="flex items-center gap-1 text-amber-500">
                      {Array.from({ length: rev.rating }).map((_, idx) => (
                        <Star key={idx} className="h-4 w-4 fill-current" />
                      ))}
                    </div>
                    {rev.title && <h3 className="font-bold text-sm">{rev.title}</h3>}
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      “{rev.comment}”
                    </p>
                    <div className="pt-2 border-t border-border text-xs">
                      <span className="font-semibold text-foreground">{rev.authorName}</span>
                      {rev.authorCity && (
                        <span className="text-muted-foreground"> • {rev.authorCity}</span>
                      )}
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Blog Preview */}
        {blogPosts.length > 0 && (
          <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
            <div className="flex items-end justify-between mb-8">
              <div>
                <h2 className="text-3xl font-extrabold tracking-tight">
                  Noticias y Guías de Viaje
                </h2>
                <p className="text-muted-foreground mt-1">
                  Rutas recomendadas y novedades de {settings.hotel_name}.
                </p>
              </div>
              <Link href="/blog" className="text-sm font-semibold text-primary hover:underline">
                Ver todos los artículos →
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {blogPosts.map((post) => (
                <Link
                  key={post.id}
                  href={`/blog/${post.slug}`}
                  className="rounded-3xl border border-border bg-card overflow-hidden hover:shadow-lg transition group"
                >
                  <div className="h-48 overflow-hidden">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={
                        post.coverImage ||
                        "https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=900&q=80"
                      }
                      alt={post.title}
                      className="h-full w-full object-cover group-hover:scale-105 transition duration-500"
                    />
                  </div>
                  <div className="p-5 space-y-2">
                    <Badge variant="secondary">{post.category}</Badge>
                    <h3 className="font-bold text-base group-hover:text-primary transition">
                      {post.title}
                    </h3>
                    <p className="text-xs text-muted-foreground line-clamp-2">
                      {post.excerpt}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* FAQ */}
        <FaqSection faqs={faqs} />

        {/* Mapa y Ubicación en Logroño */}
        <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
          <div className="rounded-3xl border border-border bg-card overflow-hidden grid grid-cols-1 lg:grid-cols-5 shadow-sm">
            <div className="lg:col-span-2 p-8 flex flex-col justify-between space-y-6">
              <div className="space-y-3">
                <Badge>
                  <MapPin className="h-3 w-3 mr-1" /> Cómo Llegar
                </Badge>
                <h2 className="text-2xl font-extrabold">
                  Encuéntranos en {settings.hotel_city}
                </h2>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Estamos en el corazón de {settings.hotel_city}, provincia de{" "}
                  {settings.hotel_province}, {settings.hotel_country}. Acceso directo por la
                  Troncal Amazónica E45 a 35 minutos de Macas.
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
                    <Trees className="h-4 w-4" /> Pedir Ubicación por WhatsApp
                  </Button>
                </a>
              </div>
            </div>
            <div className="lg:col-span-3 min-h-[320px] bg-muted">
              <iframe
                title={`Mapa de ubicación de ${settings.hotel_name} en ${settings.hotel_city}`}
                className="w-full h-full min-h-[320px] border-0"
                loading="lazy"
                src={`https://www.openstreetmap.org/export/embed.html?bbox=${Number(settings.map_lng) - 0.025}%2C${Number(settings.map_lat) - 0.02}%2C${Number(settings.map_lng) + 0.025}%2C${Number(settings.map_lat) + 0.02}&layer=mapnik&marker=${settings.map_lat}%2C${settings.map_lng}`}
              />
            </div>
          </div>
        </section>
      </main>

      <PublicFooter settings={settings} />
    </div>
  );
}
