import Link from "next/link";
import { getPublicHotelSettings } from "@/lib/settings";
import { BarraNavegacion } from "@/components/publico/barra-navegacion";
import { PiePagina } from "@/components/publico/pie-pagina";

export const dynamic = "force-dynamic";

export default async function TermsPage() {
  const settings = await getPublicHotelSettings();

  return (
    <div className="min-h-screen flex flex-col">
      <BarraNavegacion settings={settings} />
      <main className="flex-1 mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8 space-y-6">
        <h1 className="text-3xl font-extrabold">Términos y Condiciones de Reserva</h1>

        <section className="space-y-4 text-sm leading-relaxed text-foreground/90">
          <h2 className="text-lg font-bold text-primary">1. Horarios de Estadía</h2>
          <p>
            El horario estándar de Check-in en <strong>{settings.hotel_name}</strong> es a partir de las{" "}
            <strong>{settings.check_in_time}</strong> y el Check-out hasta las{" "}
            <strong>{settings.check_out_time}</strong> (hora continental del Ecuador, {settings.hotel_timezone}).
          </p>

          <h2 className="text-lg font-bold text-primary">2. Tarifas, Impuestos y Anticipos</h2>
          <p>
            Todas las tarifas se expresan en {settings.currency} (Dólares de los Estados Unidos). Al subtotal se
            aplica el IVA vigente configurado ({settings.tax_rate}%). Para confirmar una reservación en línea se
            requiere el pago total o un anticipo mínimo del {settings.deposit_percent}%.
          </p>

          <h2 className="text-lg font-bold text-primary">3. Política de Cancelación</h2>
          <p>
            Las cancelaciones realizadas con al menos <strong>{settings.cancellation_hours} horas</strong> de
            anticipación al Check-in son gratuitas (reembolso del 100% del monto abonado). Cancelaciones fuera
            de plazo generan una penalidad equivalente al {settings.cancellation_penalty_percent}% del valor
            de la reserva.
          </p>

          <h2 className="text-lg font-bold text-primary">4. Normas de Convivencia Amazónica</h2>
          <p>
            Promovemos un ambiente familiar, seguro y respetuoso con la naturaleza de Logroño y Morona Santiago.
            Está prohibido fumar dentro de las habitaciones y generar ruidos excesivos después de las 22:00.
          </p>
        </section>

        <Link href="/" className="inline-block text-sm font-semibold text-primary underline">
          ← Volver al inicio
        </Link>
      </main>
      <PiePagina settings={settings} />
    </div>
  );
}
