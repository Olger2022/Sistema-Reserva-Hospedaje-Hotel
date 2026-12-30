import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { cookies } from "next/headers";
import "./globals.css";
import { ProveedoresAplicacion } from "@/components/comunes/proveedores-aplicacion";
import { WidgetsFlotantes } from "@/components/chat/widgets-flotantes";
import { getPublicHotelSettings } from "@/lib/settings";
import { getAppUrl } from "@/lib/utils";
import type { Locale } from "@/lib/i18n/dictionaries";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getPublicHotelSettings();
  const title = `${settings.hotel_name} | ${settings.hotel_city}, ${settings.hotel_province}`;
  return {
    metadataBase: new URL(getAppUrl()),
    title: {
      default: title,
      template: `%s | ${settings.hotel_name}`,
    },
    description: settings.hotel_description,
    keywords: [
      settings.hotel_name,
      settings.hotel_city,
      settings.hotel_province,
      settings.hotel_country,
      "hotel en Logroño",
      "hospedaje Morona Santiago",
      "turismo Amazonia Ecuador",
      "reservas hotel Ecuador",
    ],
    openGraph: {
      title,
      description: settings.hotel_description,
      type: "website",
      locale: "es_EC",
      siteName: settings.hotel_name,
      images: [
        {
          url: settings.hero_image_url,
          width: 1200,
          height: 630,
          alt: settings.hotel_name,
        },
      ],
    },
  };
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const cookieStore = await cookies();
  const localeCookie = cookieStore.get("hc_locale")?.value;
  const initialLocale: Locale = localeCookie === "en" ? "en" : "es";
  const settings = await getPublicHotelSettings();

  return (
    <html
      lang={initialLocale}
      data-scroll-behavior="smooth"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-background text-foreground">
        <ProveedoresAplicacion idiomaInicial={initialLocale}>
          {children}
          <WidgetsFlotantes settings={settings} />
        </ProveedoresAplicacion>
      </body>
    </html>
  );
}
