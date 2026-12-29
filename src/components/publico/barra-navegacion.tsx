"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useSession, signOut } from "next-auth/react";
import { Trees, Menu, X, User, Shield, Globe, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SelectorTema } from "@/components/comunes/selector-tema";
import { useI18n } from "@/lib/i18n/context";
import type { HotelSettingsMap } from "@/lib/settings";

/**
 * Barra de navegación principal para el sitio público y acceso de huéspedes o personal.
 */
export function BarraNavegacion({ settings }: { settings: HotelSettingsMap }) {
  const { data: session } = useSession();
  const { locale, setLocale, t } = useI18n();
  const [menuAbierto, setMenuAbierto] = useState(false);

  const esPersonal =
    session?.user?.roleSlug && session.user.roleSlug !== "GUEST";

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border/70 bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="flex items-center gap-2.5 font-bold text-lg tracking-tight text-foreground"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
            <Trees className="h-5 w-5" />
          </span>
          <div className="leading-none">
            <span className="block">{settings.hotel_name}</span>
            <span className="text-[11px] font-medium text-muted-foreground">
              {settings.hotel_city}, {settings.hotel_province}
            </span>
          </div>
        </Link>

        <nav
          aria-label="Navegación principal"
          className="hidden md:flex items-center gap-6 text-sm font-medium"
        >
          <Link href="/#habitaciones" className="hover:text-primary transition-colors">
            {t.nav.rooms}
          </Link>
          <Link href="/#promociones" className="hover:text-primary transition-colors">
            {t.nav.promotions}
          </Link>
          <Link href="/#turismo" className="hover:text-primary transition-colors">
            {t.nav.experiences}
          </Link>
          <Link href="/blog" className="hover:text-primary transition-colors">
            {t.nav.blog}
          </Link>
          <Link href="/#contacto" className="hover:text-primary transition-colors">
            {t.nav.contact}
          </Link>
        </nav>

        <div className="hidden md:flex items-center gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            aria-label="Cambiar idioma"
            onClick={() => setLocale(locale === "es" ? "en" : "es")}
            className="gap-1 text-xs"
          >
            <Globe className="h-3.5 w-3.5" />
            {locale.toUpperCase()}
          </Button>
          <SelectorTema />

          {session?.user ? (
            <>
              {esPersonal && (
                <Link href="/admin">
                  <Button variant="outline" size="sm">
                    <Shield className="h-3.5 w-3.5" /> {t.nav.adminPanel}
                  </Button>
                </Link>
              )}
              <Link href="/mi-cuenta">
                <Button variant="ghost" size="sm">
                  <User className="h-3.5 w-3.5" /> {t.nav.myAccount}
                </Button>
              </Link>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Cerrar sesión"
                onClick={() => signOut({ callbackUrl: "/" })}
              >
                <LogOut className="h-4 w-4" />
              </Button>
            </>
          ) : (
            <Link href="/login">
              <Button variant="ghost" size="sm">
                {t.nav.login}
              </Button>
            </Link>
          )}

          <Link href="/reservar">
            <Button variant="accent" size="sm">
              {t.nav.bookNow}
            </Button>
          </Link>
        </div>

        <div className="flex md:hidden items-center gap-1">
          <SelectorTema />
          <Button
            variant="ghost"
            size="icon"
            aria-label={menuAbierto ? "Cerrar menú" : "Abrir menú"}
            onClick={() => setMenuAbierto(!menuAbierto)}
          >
            {menuAbierto ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>
        </div>
      </div>

      {menuAbierto && (
        <div className="md:hidden border-t border-border bg-card px-4 py-4 space-y-3">
          <div className="flex flex-col space-y-2 text-sm font-medium">
            <Link href="/#habitaciones" onClick={() => setMenuAbierto(false)} className="py-1.5">
              {t.nav.rooms}
            </Link>
            <Link href="/#promociones" onClick={() => setMenuAbierto(false)} className="py-1.5">
              {t.nav.promotions}
            </Link>
            <Link href="/#turismo" onClick={() => setMenuAbierto(false)} className="py-1.5">
              {t.nav.experiences}
            </Link>
            <Link href="/blog" onClick={() => setMenuAbierto(false)} className="py-1.5">
              {t.nav.blog}
            </Link>
            <Link href="/#contacto" onClick={() => setMenuAbierto(false)} className="py-1.5">
              {t.nav.contact}
            </Link>
          </div>
          <div className="pt-2 border-t border-border flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setLocale(locale === "es" ? "en" : "es")}
            >
              <Globe className="h-3.5 w-3.5" /> {locale === "es" ? "English" : "Español"}
            </Button>
            {session?.user ? (
              <>
                {esPersonal && (
                  <Link href="/admin" onClick={() => setMenuAbierto(false)}>
                    <Button variant="outline" size="sm">{t.nav.adminPanel}</Button>
                  </Link>
                )}
                <Link href="/mi-cuenta" onClick={() => setMenuAbierto(false)}>
                  <Button variant="outline" size="sm">{t.nav.myAccount}</Button>
                </Link>
              </>
            ) : (
              <Link href="/login" onClick={() => setMenuAbierto(false)}>
                <Button variant="outline" size="sm">{t.nav.login}</Button>
              </Link>
            )}
            <Link href="/reservar" onClick={() => setMenuAbierto(false)} className="w-full">
              <Button variant="accent" className="w-full">{t.nav.bookNow}</Button>
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
