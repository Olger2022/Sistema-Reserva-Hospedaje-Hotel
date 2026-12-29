import Link from "next/link";
import { getPublicHotelSettings } from "@/lib/settings";
import { BarraNavegacion } from "@/components/publico/barra-navegacion";
import { PiePagina } from "@/components/publico/pie-pagina";

export const dynamic = "force-dynamic";

export default async function PrivacyPage() {
  const settings = await getPublicHotelSettings();

  return (
    <div className="min-h-screen flex flex-col">
      <BarraNavegacion settings={settings} />
      <main className="flex-1 mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8 space-y-6">
        <h1 className="text-3xl font-extrabold">
          Política de Privacidad y Protección de Datos Personales
        </h1>
        <p className="text-sm text-muted-foreground">
          En cumplimiento de la Ley Orgánica de Protección de Datos Personales (LOPDP) de la República del Ecuador.
        </p>

        <section className="space-y-4 text-sm leading-relaxed text-foreground/90">
          <h2 className="text-lg font-bold text-primary">1. Responsable del Tratamiento</h2>
          <p>
            <strong>{settings.hotel_name}</strong> (RUC: {settings.hotel_ruc}), con domicilio en{" "}
            {settings.hotel_address}, {settings.hotel_city}, {settings.hotel_province}, {settings.hotel_country},
            correo electrónico <span className="underline">{settings.hotel_email}</span> y teléfono{" "}
            {settings.hotel_phone}, es el responsable del tratamiento de los datos personales recabados a través
            de este sitio web y canales de atención.
          </p>

          <h2 className="text-lg font-bold text-primary">2. Finalidad y Datos Recopilados</h2>
          <p>
            Recopilamos nombre, apellidos, número de cédula o pasaporte, correo electrónico, teléfono y datos
            de facturación exclusivamente para gestionar reservaciones de hospedaje, registro de huéspedes ante
            autoridades turísticas del Ecuador, facturación tributaria (SRI), atención al cliente y envío de
            confirmaciones por correo o WhatsApp. Nunca almacenamos números completos ni códigos CVV de tarjetas
            de crédito o débito.
          </p>

          <h2 className="text-lg font-bold text-primary">3. Derechos del Titular (ARCO+)</h2>
          <p>
            Como titular de datos personales conforme a la LOPDP del Ecuador, tienes derecho a solicitar acceso,
            rectificación, actualización, eliminación, oposición y portabilidad de tus datos escribiendo a{" "}
            <strong>{settings.hotel_email}</strong>.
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
