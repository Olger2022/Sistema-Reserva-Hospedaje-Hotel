import Link from "next/link";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { CheckCircle2, FileDown, MessageCircle, Receipt, ArrowRight } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getPublicHotelSettings } from "@/lib/settings";
import { formatCurrency, formatDateEC, normalizeWhatsAppLink } from "@/lib/utils";
import { BarraNavegacion } from "@/components/publico/barra-navegacion";
import { PiePagina } from "@/components/publico/pie-pagina";
import { traducirEstadoPago, traducirEstadoReserva, traducirProveedorPago } from "@/lib/estados-es";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export const dynamic = "force-dynamic";

export default async function ReservationConfirmationPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const settings = await getPublicHotelSettings();

  const reservation = await prisma.reservation.findUnique({
    where: { code: code.toUpperCase() },
    include: {
      guest: true,
      rooms: { include: { room: true, roomType: true } },
      extras: { include: { extraService: true } },
      payments: { orderBy: { createdAt: "desc" } },
      invoices: true,
    },
  });

  if (!reservation) notFound();

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const qrDataUrl = await QRCode.toDataURL(
    `${appUrl}/reservar/confirmacion/${reservation.code}`,
    { width: 180, margin: 1 }
  );

  const pendingBalance = Math.max(reservation.totalAmount - reservation.paidAmount, 0);
  const waMsg = `Hola ${settings.hotel_name}, acabo de generar mi reserva ${reservation.code} del ${formatDateEC(
    reservation.checkIn
  )} al ${formatDateEC(reservation.checkOut)}. Titular: ${reservation.guest.firstName} ${reservation.guest.lastName}.`;

  return (
    <div className="min-h-screen flex flex-col">
      <BarraNavegacion settings={settings} />
      <main className="flex-1 mx-auto max-w-4xl px-4 py-12 sm:px-6 w-full space-y-6">
        <div className="rounded-3xl border border-emerald-500/30 bg-emerald-500/10 p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <CheckCircle2 className="h-12 w-12 text-emerald-600 shrink-0" />
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                Estado: {traducirEstadoReserva(reservation.status)}
              </p>
              <h1 className="text-2xl font-extrabold">
                Reserva {reservation.code}
              </h1>
              <p className="text-sm text-muted-foreground">
                Enviamos los detalles a {reservation.guest.email}.
              </p>
            </div>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={qrDataUrl}
            alt={`Codigo QR reserva ${reservation.code}`}
            className="h-28 w-28 rounded-xl border border-border bg-white p-1"
          />
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Detalles del Alojamiento y Pagos</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <p className="text-muted-foreground">Huesped</p>
                <p className="font-bold">
                  {reservation.guest.firstName} {reservation.guest.lastName}
                </p>
                <p className="text-xs text-muted-foreground">
                  {reservation.guest.documentType}: {reservation.guest.documentNumber || "N/A"}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">Fechas de Estadia</p>
                <p className="font-bold">
                  {formatDateEC(reservation.checkIn)} — {formatDateEC(reservation.checkOut)}
                </p>
                <p className="text-xs text-muted-foreground">
                  {reservation.nights} noches • {reservation.adults} adultos, {reservation.children} niños
                </p>
              </div>
            </div>

            <div className="border-t border-border pt-4 space-y-2">
              {reservation.rooms.map((r) => (
                <div key={r.id} className="flex justify-between">
                  <span>
                    {r.roomType.name} (Hab. #{r.room.number})
                  </span>
                  <span className="font-semibold">
                    {formatCurrency(r.subtotal, settings.currency)}
                  </span>
                </div>
              ))}
              {reservation.extras.map((ex) => (
                <div key={ex.id} className="flex justify-between text-muted-foreground">
                  <span>
                    Extra: {ex.extraService.name} × {ex.quantity}
                  </span>
                  <span>{formatCurrency(ex.totalPrice, settings.currency)}</span>
                </div>
              ))}
              <div className="flex justify-between">
                <span>IVA ({reservation.taxRate}%)</span>
                <span>{formatCurrency(reservation.taxAmount, settings.currency)}</span>
              </div>
              <div className="border-t border-border pt-2 flex justify-between font-extrabold text-base">
                <span>Total Reserva</span>
                <span>{formatCurrency(reservation.totalAmount, settings.currency)}</span>
              </div>
              <div className="flex justify-between text-emerald-600 font-semibold">
                <span>Total Pagado</span>
                <span>{formatCurrency(reservation.paidAmount, settings.currency)}</span>
              </div>
              {pendingBalance > 0 && (
                <div className="flex justify-between text-amber-600 font-semibold">
                  <span>Saldo Pendiente</span>
                  <span>{formatCurrency(pendingBalance, settings.currency)}</span>
                </div>
              )}
            </div>

            {reservation.payments.length > 0 && (
              <div className="border-t border-border pt-4 space-y-2">
                <h4 className="font-bold text-xs uppercase text-muted-foreground">Pagos registrados</h4>
                {reservation.payments.map((p) => (
                  <div key={p.id} className="flex items-center justify-between text-xs">
                    <span>
                      {traducirProveedorPago(p.provider)} ({p.transactionId || p.bankReference})
                    </span>
                    <div className="flex items-center gap-2">
                      <Badge variant={p.status === "COMPLETED" ? "success" : "warning"}>
                        {traducirEstadoPago(p.status)}
                      </Badge>
                      <span className="font-bold">{formatCurrency(p.amount, settings.currency)}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="pt-4 flex flex-wrap gap-3">
              <a href={`/api/reservations/${reservation.code}/pdf`}>
                <Button variant="default">
                  <FileDown className="h-4 w-4" /> Descargar Comprobante PDF
                </Button>
              </a>
              {reservation.invoices[0] && (
                <a href={`/api/invoices/${reservation.invoices[0].id}/pdf`}>
                  <Button variant="outline">
                    <Receipt className="h-4 w-4" /> Descargar Factura SRI PDF
                  </Button>
                </a>
              )}
              <a
                href={normalizeWhatsAppLink(settings.hotel_whatsapp, waMsg)}
                target="_blank"
                rel="noreferrer"
              >
                <Button variant="accent">
                  <MessageCircle className="h-4 w-4" /> Confirmar por WhatsApp
                </Button>
              </a>
              <Link href="/mi-cuenta">
                <Button variant="ghost">
                  Ir a Mi Cuenta <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </main>
      <PiePagina settings={settings} />
    </div>
  );
}
