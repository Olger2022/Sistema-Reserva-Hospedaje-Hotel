import React, { Suspense } from "react";
import { getPublicHotelSettings } from "@/lib/settings";
import { PublicNavbar } from "@/components/public/navbar";
import { PublicFooter } from "@/components/public/footer";
import { BookingWizard } from "@/components/booking/booking-wizard";

export const dynamic = "force-dynamic";

export default async function ReservarPage() {
  const settings = await getPublicHotelSettings();

  return (
    <div className="min-h-screen flex flex-col">
      <PublicNavbar settings={settings} />
      <main className="flex-1 mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 w-full space-y-6">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">
            Reserva tu Estadía en {settings.hotel_name}
          </h1>
          <p className="text-muted-foreground mt-1">
            Confirmación inmediata, mejor tarifa garantizada y atención en {settings.hotel_city}.
          </p>
        </div>

        <Suspense fallback={<div className="py-12 text-center">Cargando motor de reservas...</div>}>
          <BookingWizard settings={settings} />
        </Suspense>
      </main>
      <PublicFooter settings={settings} />
    </div>
  );
}
