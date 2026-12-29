"use client";

import React from "react";
import { SessionProvider } from "next-auth/react";
import { ThemeProvider } from "next-themes";
import { I18nProvider } from "@/lib/i18n/context";
import type { Locale } from "@/lib/i18n/dictionaries";

/**
 * Envuelve la aplicacion con los proveedores globales de sesion, tema e idioma.
 */
export function ProveedoresAplicacion({
  children,
  idiomaInicial = "es",
}: {
  children: React.ReactNode;
  idiomaInicial?: Locale;
}) {
  return (
    <SessionProvider>
      <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
        <I18nProvider initialLocale={idiomaInicial}>{children}</I18nProvider>
      </ThemeProvider>
    </SessionProvider>
  );
}
