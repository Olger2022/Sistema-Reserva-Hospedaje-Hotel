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
          Politica de Privacidad y Proteccion de Datos Personales
        </h1>
        <p className="text-sm text-muted-foreground">
          En cumplimiento de la Ley Organica de Proteccion de Datos Personales (LOPDP) de la Republica del Ecuador.
        </p>

        <section className="space-y-4 text-sm leading-relaxed text-foreground/90">
          <h2 className="text-lg font-bold text-primary">1. Responsable del Tratamiento</h2>
          <p>
            <strong>{settings.hotel_name}</strong> (RUC: {settings.hotel_ruc}), con domicilio en{" "}
            {settings.hotel_address}, {settings.hotel_city}, {settings.hotel_province}, {settings.hotel_country},
            correo electronico <span className="underline">{settings.hotel_email}</span> y telefono{" "}
            {settings.hotel_phone}, es el responsable del tratamiento de los datos personales recabados a traves
            de este sitio web y canales de atencion.
          </p>

          <h2 className="text-lg font-bold text-primary">2. Finalidad y Datos Recopilados</h2>
          <p>
            Recopilamos nombre, apellidos, numero de cedula o pasaporte, correo electronico, telefono y datos
            de facturacion exclusivamente para gestionar reservaciones de hospedaje, registro de huespedes ante
            autoridades turisticas del Ecuador, facturacion tributaria (SRI), atencion al cliente y envio de
            confirmaciones por correo o WhatsApp. Nunca almacenamos numeros completos ni codigos CVV de tarjetas
            de credito o debito.
          </p>

          <h2 className="text-lg font-bold text-primary">3. Derechos del Titular (ARCO+)</h2>
          <p>
            Como titular de datos personales conforme a la LOPDP del Ecuador, tienes derecho a solicitar acceso,
            rectificacion, actualizacion, eliminacion, oposicion y portabilidad de tus datos escribiendo a{" "}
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
