import Link from "next/link";
import { notFound } from "next/navigation";
import { Users, Maximize2, BedDouble, Eye, CheckCircle2, Star, CalendarCheck } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getPublicHotelSettings } from "@/lib/settings";
import { formatCurrency } from "@/lib/utils";
import { BarraNavegacion } from "@/components/publico/barra-navegacion";
import { PiePagina } from "@/components/publico/pie-pagina";
import { GaleriaImagenes } from "@/components/publico/galeria-imagenes";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function RoomDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const settings = await getPublicHotelSettings();

  const roomType = await prisma.roomType.findUnique({
    where: { slug },
    include: {
      images: { orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }] },
      amenities: { include: { amenity: true } },
      rooms: { where: { isActive: true } },
      reviews: { where: { status: "APPROVED" }, orderBy: { createdAt: "desc" } },
    },
  });

  if (!roomType) notFound();

  // Check next 14 days occupancy for visual availability calendar
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const next14 = new Date(today.getTime() + 14 * 86400000);

  const activeBookings = await prisma.reservationRoom.findMany({
    where: {
      roomTypeId: roomType.id,
      reservation: {
        status: { in: ["PENDING", "CONFIRMED", "CHECKED_IN"] },
        checkIn: { lt: next14 },
        checkOut: { gt: today },
      },
    },
    include: {
      reservation: { select: { checkIn: true, checkOut: true } },
    },
  });

  const totalPhysicalRooms = roomType.rooms.filter((r) => r.status !== "MAINTENANCE" && r.status !== "BLOCKED").length;

  const calendarDays = Array.from({ length: 14 }).map((_, idx) => {
    const day = new Date(today.getTime() + idx * 86400000);
    const dayEnd = new Date(day.getTime() + 86400000);
    const occupiedCount = activeBookings.filter(
      (b) => b.reservation.checkIn < dayEnd && b.reservation.checkOut > day
    ).length;
    const available = Math.max(totalPhysicalRooms - occupiedCount, 0);
    return {
      date: day,
      available,
      label: day.toLocaleDateString("es-EC", { day: "2-digit", month: "short" }),
    };
  });

  return (
    <div className="min-h-screen flex flex-col">
      <BarraNavegacion settings={settings} />

      <main className="flex-1 mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 w-full space-y-12">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <Link href="/#habitaciones" className="text-xs font-semibold text-primary hover:underline">
              ← Todas las habitaciones
            </Link>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">{roomType.name}</h1>
            <p className="text-muted-foreground max-w-2xl">{roomType.shortDesc}</p>
          </div>
          <div className="flex items-center gap-4 rounded-2xl border border-border bg-card p-4 shadow-sm">
            <div>
              <p className="text-xs text-muted-foreground">Tarifa estandar desde</p>
              <p className="text-2xl font-extrabold text-primary">
                {formatCurrency(roomType.basePrice, settings.currency)}
                <span className="text-xs font-normal text-muted-foreground"> / noche</span>
              </p>
            </div>
            <Link href={`/reservar?roomType=${roomType.slug}`}>
              <Button variant="accent" size="lg">
                Reservar Ahora
              </Button>
            </Link>
          </div>
        </div>

        <GaleriaImagenes
          images={roomType.images.map((i) => ({
            id: i.id,
            url: i.url,
            alt: i.alt,
            roomName: roomType.name,
          }))}
        />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-8">
            <section className="space-y-3">
              <h2 className="text-2xl font-bold">Descripcion y Experiencia</h2>
              <p className="text-muted-foreground leading-relaxed">{roomType.description}</p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                <Card className="p-4 text-center space-y-1">
                  <Users className="h-5 w-5 mx-auto text-primary" />
                  <p className="text-xs text-muted-foreground">Capacidad</p>
                  <p className="font-bold text-sm">{roomType.maxGuests} huespedes</p>
                </Card>
                <Card className="p-4 text-center space-y-1">
                  <Maximize2 className="h-5 w-5 mx-auto text-primary" />
                  <p className="text-xs text-muted-foreground">Superficie</p>
                  <p className="font-bold text-sm">{roomType.sizeSqm} m²</p>
                </Card>
                <Card className="p-4 text-center space-y-1">
                  <BedDouble className="h-5 w-5 mx-auto text-primary" />
                  <p className="text-xs text-muted-foreground">Camas</p>
                  <p className="font-bold text-sm">{roomType.bedConfig}</p>
                </Card>
                <Card className="p-4 text-center space-y-1">
                  <Eye className="h-5 w-5 mx-auto text-primary" />
                  <p className="text-xs text-muted-foreground">Vista</p>
                  <p className="font-bold text-xs">{roomType.viewType}</p>
                </Card>
              </div>
            </section>

            <section className="space-y-3">
              <h2 className="text-2xl font-bold">Comodidades Incluidas</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {roomType.amenities.map(({ amenity }) => (
                  <div
                    key={amenity.id}
                    className="flex items-center gap-2 rounded-xl border border-border bg-card p-3 text-sm"
                  >
                    <CheckCircle2 className="h-4 w-4 text-primary shrink-0" />
                    <span>{amenity.name}</span>
                  </div>
                ))}
              </div>
            </section>

            <section className="space-y-3">
              <h2 className="text-2xl font-bold flex items-center gap-2">
                <CalendarCheck className="h-5 w-5 text-primary" /> Disponibilidad Proximos 14 Dias
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-7 gap-2">
                {calendarDays.map((d) => (
                  <div
                    key={d.label}
                    className={`rounded-xl border p-2.5 text-center text-xs ${
                      d.available > 0
                        ? "border-emerald-500/30 bg-emerald-500/10"
                        : "border-red-500/30 bg-red-500/10 opacity-75"
                    }`}
                  >
                    <div className="font-bold">{d.label}</div>
                    <div className="mt-1">
                      {d.available > 0 ? `${d.available} disp.` : "Agotada"}
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {roomType.reviews.length > 0 && (
              <section className="space-y-4">
                <h2 className="text-2xl font-bold">Reseñas de esta habitacion</h2>
                <div className="space-y-3">
                  {roomType.reviews.map((rev) => (
                    <Card key={rev.id}>
                      <CardContent className="p-5 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-sm">{rev.authorName}</span>
                          <div className="flex text-amber-500">
                            {Array.from({ length: rev.rating }).map((_, i) => (
                              <Star key={i} className="h-3.5 w-3.5 fill-current" />
                            ))}
                          </div>
                        </div>
                        <p className="text-sm text-muted-foreground">{rev.comment}</p>
                        {rev.adminReply && (
                          <div className="rounded-xl bg-muted p-3 text-xs">
                            <span className="font-semibold text-primary">Respuesta del hotel:</span>{" "}
                            {rev.adminReply}
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </section>
            )}
          </div>

          <aside className="space-y-4">
            <Card className="p-6 space-y-4 sticky top-24">
              <Badge variant="accent">Politicas de la Habitacion</Badge>
              <p className="text-sm text-muted-foreground">
                {roomType.policies ||
                  `Check-in ${settings.check_in_time} / Check-out ${settings.check_out_time}. Cancelacion sin costo hasta ${settings.cancellation_hours} horas antes.`}
              </p>
              <div className="border-t border-border pt-4 space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Precio entre semana</span>
                  <span className="font-semibold">{formatCurrency(roomType.basePrice, settings.currency)}</span>
                </div>
                {roomType.weekendPrice && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Fin de semana</span>
                    <span className="font-semibold">{formatCurrency(roomType.weekendPrice, settings.currency)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-muted-foreground">IVA configurado</span>
                  <span className="font-semibold">{settings.tax_rate}%</span>
                </div>
              </div>
              <Link href={`/reservar?roomType=${roomType.slug}`} className="block">
                <Button variant="accent" className="w-full" size="lg">
                  Reservar Esta Habitacion
                </Button>
              </Link>
            </Card>
          </aside>
        </div>
      </main>

      <PiePagina settings={settings} />
    </div>
  );
}
