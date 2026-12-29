"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import {
  LayoutDashboard,
  CalendarRange,
  BedDouble,
  Tags,
  Users,
  CreditCard,
  Sparkles,
  Utensils,
  MessageSquare,
  FileText,
  Shield,
  BarChart3,
  Settings,
  Bell,
  LogOut,
  Menu,
  X,
  Trees,
  ExternalLink,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { SelectorTema } from "@/components/comunes/selector-tema";
import { canAccessModuleFromList } from "@/lib/auth/rbac";

interface MarcoAdministracionProps {
  children: React.ReactNode;
  hotelName: string;
  user: {
    name: string;
    email: string;
    roleSlug: string;
    roleName: string;
    permissions: string[];
  };
}

const ELEMENTOS_MENU_ADMIN = [
  { href: "/admin", etiqueta: "Panel Principal", modulo: "dashboard", icono: LayoutDashboard },
  { href: "/admin/reservas", etiqueta: "Reservas y Calendario", modulo: "reservations", icono: CalendarRange },
  { href: "/admin/habitaciones", etiqueta: "Habitaciones e iCal", modulo: "rooms", icono: BedDouble },
  { href: "/admin/tarifas", etiqueta: "Tarifas y Promociones", modulo: "rates", icono: Tags },
  { href: "/admin/huespedes", etiqueta: "Huespedes (CRM)", modulo: "guests", icono: Users },
  { href: "/admin/pagos", etiqueta: "Pagos y Facturas", modulo: "payments", icono: CreditCard },
  { href: "/admin/housekeeping", etiqueta: "Limpieza y Mantenimiento", modulo: "housekeeping", icono: Sparkles },
  { href: "/admin/servicios", etiqueta: "Servicios y Consumos", modulo: "services", icono: Utensils },
  { href: "/admin/chat", etiqueta: "Chat en Vivo y WhatsApp", modulo: "chat", icono: MessageSquare },
  { href: "/admin/contenido", etiqueta: "Contenido y Reseñas", modulo: "content", icono: FileText },
  { href: "/admin/reportes", etiqueta: "Reportes (PDF/Excel)", modulo: "reports", icono: BarChart3 },
  { href: "/admin/usuarios", etiqueta: "Usuarios y Roles", modulo: "users", icono: Shield },
  { href: "/admin/configuracion", etiqueta: "Configuracion", modulo: "settings", icono: Settings },
];

/**
 * Contenedor principal del panel administrativo con menu lateral por permisos y notificaciones.
 */
export function MarcoAdministracion({ children, hotelName, user }: MarcoAdministracionProps) {
  const pathname = usePathname();
  const [menuLateralAbierto, setMenuLateralAbierto] = useState(false);
  const [notificaciones, setNotificaciones] = useState<
    Array<{ id: string; title: string; message: string; isRead: boolean; link: string | null }>
  >([]);
  const [cantidadNoLeidas, setCantidadNoLeidas] = useState(0);
  const [notificacionesAbiertas, setNotificacionesAbiertas] = useState(false);

  const navegacionVisible = ELEMENTOS_MENU_ADMIN.filter((item) => {
    if (item.modulo === "content") {
      return (
        canAccessModuleFromList(user.permissions, user.roleSlug, "content", "view") ||
        canAccessModuleFromList(user.permissions, user.roleSlug, "reviews", "view")
      );
    }
    return canAccessModuleFromList(user.permissions, user.roleSlug, item.modulo, "view");
  });

  useEffect(() => {
    const cargar = () => {
      fetch("/api/admin/notifications")
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (data) {
            setNotificaciones(data.notifications || []);
            setCantidadNoLeidas(data.unreadCount || 0);
          }
        })
        .catch(() => {});
    };
    cargar();
    const id = setInterval(cargar, 15000);
    return () => clearInterval(id);
  }, []);

  async function marcarTodasLeidas() {
    await fetch("/api/admin/notifications", { method: "PATCH" });
    setCantidadNoLeidas(0);
    setNotificaciones((prev) => prev.map((n) => ({ ...n, isRead: true })));
  }

  return (
    <div className="min-h-screen flex bg-background">
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 border-r border-border bg-card flex flex-col transition-transform lg:static lg:translate-x-0 ${
          menuLateralAbierto ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="h-16 px-4 border-b border-border flex items-center justify-between">
          <Link href="/admin" className="flex items-center gap-2 font-bold text-sm">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <Trees className="h-4 w-4" />
            </span>
            <div className="leading-tight">
              <span className="block truncate max-w-[155px]">{hotelName}</span>
              <span className="text-[10px] text-accent font-semibold uppercase">
                {user.roleName}
              </span>
            </div>
          </Link>
          <button
            type="button"
            aria-label="Cerrar menu lateral"
            className="lg:hidden p-1"
            onClick={() => setMenuLateralAbierto(false)}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {navegacionVisible.map((item) => {
            const Icono = item.icono;
            const activo =
              item.href === "/admin"
                ? pathname === "/admin"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMenuLateralAbierto(false)}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                  activo
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                <Icono className="h-4 w-4 shrink-0" />
                <span>{item.etiqueta}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-3 border-t border-border space-y-2">
          <Link
            href="/"
            className="flex items-center justify-between rounded-xl border border-border px-3 py-2 text-xs font-semibold hover:bg-muted"
          >
            <span>Ver Sitio Publico</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="w-full justify-start text-red-600 hover:text-red-700"
            onClick={() => signOut({ callbackUrl: "/login" })}
          >
            <LogOut className="h-4 w-4" /> Cerrar Sesion
          </Button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 border-b border-border bg-card/80 backdrop-blur px-4 sm:px-6 flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Abrir menu lateral"
              className="lg:hidden"
              onClick={() => setMenuLateralAbierto(true)}
            >
              <Menu className="h-5 w-5" />
            </Button>
            <div>
              <p className="text-sm font-bold">{user.name}</p>
              <p className="text-[11px] text-muted-foreground">{user.email}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 relative">
            <SelectorTema />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Notificaciones"
              onClick={() => setNotificacionesAbiertas(!notificacionesAbiertas)}
              className="relative"
            >
              <Bell className="h-4 w-4" />
              {cantidadNoLeidas > 0 && (
                <span className="absolute -top-0.5 -right-0.5 h-4 w-4 rounded-full bg-accent text-[10px] font-bold text-white flex items-center justify-center">
                  {cantidadNoLeidas}
                </span>
              )}
            </Button>

            {notificacionesAbiertas && (
              <div className="absolute right-0 top-12 w-80 rounded-2xl border border-border bg-card shadow-xl p-4 space-y-3 z-50">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-xs uppercase">Notificaciones</span>
                  <button
                    type="button"
                    onClick={marcarTodasLeidas}
                    className="text-xs text-primary hover:underline"
                  >
                    Marcar leidas
                  </button>
                </div>
                <div className="max-h-64 overflow-y-auto space-y-2">
                  {notificaciones.length === 0 ? (
                    <p className="text-xs text-muted-foreground">Sin notificaciones.</p>
                  ) : (
                    notificaciones.map((n) => (
                      <Link
                        key={n.id}
                        href={n.link || "/admin"}
                        onClick={() => setNotificacionesAbiertas(false)}
                        className={`block rounded-xl p-2.5 text-xs border ${
                          n.isRead ? "border-border/50 opacity-75" : "border-primary/30 bg-primary/5"
                        }`}
                      >
                        <p className="font-bold">{n.title}</p>
                        <p className="text-muted-foreground">{n.message}</p>
                      </Link>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
