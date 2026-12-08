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
import { ThemeToggle } from "@/components/theme-toggle";
import { canAccessModuleFromList } from "@/lib/auth/rbac";

interface AdminShellProps {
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

const NAV_ITEMS = [
  { href: "/admin", label: "Dashboard", module: "dashboard", icon: LayoutDashboard },
  { href: "/admin/reservas", label: "Reservas & Timeline", module: "reservations", icon: CalendarRange },
  { href: "/admin/habitaciones", label: "Habitaciones & iCal", module: "rooms", icon: BedDouble },
  { href: "/admin/tarifas", label: "Tarifas & Promos", module: "rates", icon: Tags },
  { href: "/admin/huespedes", label: "Huéspedes (CRM)", module: "guests", icon: Users },
  { href: "/admin/pagos", label: "Pagos & Facturas", module: "payments", icon: CreditCard },
  { href: "/admin/housekeeping", label: "Housekeeping", module: "housekeeping", icon: Sparkles },
  { href: "/admin/servicios", label: "Servicios & Consumos", module: "services", icon: Utensils },
  { href: "/admin/chat", label: "Chat en Vivo & WA", module: "chat", icon: MessageSquare },
  { href: "/admin/contenido", label: "Contenido & Reseñas", module: "content", icon: FileText },
  { href: "/admin/reportes", label: "Reportes (PDF/XLSX)", module: "reports", icon: BarChart3 },
  { href: "/admin/usuarios", label: "Usuarios & Roles", module: "users", icon: Shield },
  { href: "/admin/configuracion", label: "Configuración", module: "settings", icon: Settings },
];

export function AdminShell({ children, hotelName, user }: AdminShellProps) {
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifications, setNotifications] = useState<
    Array<{ id: string; title: string; message: string; isRead: boolean; link: string | null }>
  >([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifOpen, setNotifOpen] = useState(false);

  const visibleNav = NAV_ITEMS.filter((item) => {
    if (item.module === "content") {
      return (
        canAccessModuleFromList(user.permissions, user.roleSlug, "content", "view") ||
        canAccessModuleFromList(user.permissions, user.roleSlug, "reviews", "view")
      );
    }
    return canAccessModuleFromList(user.permissions, user.roleSlug, item.module, "view");
  });

  useEffect(() => {
    const load = () => {
      fetch("/api/admin/notifications")
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (data) {
            setNotifications(data.notifications || []);
            setUnreadCount(data.unreadCount || 0);
          }
        })
        .catch(() => {});
    };
    load();
    const id = setInterval(load, 15000);
    return () => clearInterval(id);
  }, []);

  async function markAllRead() {
    await fetch("/api/admin/notifications", { method: "PATCH" });
    setUnreadCount(0);
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
  }

  return (
    <div className="min-h-screen flex bg-background">
      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 border-r border-border bg-card flex flex-col transition-transform lg:static lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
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
            className="lg:hidden p-1"
            onClick={() => setSidebarOpen(false)}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {visibleNav.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/admin"
                ? pathname === "/admin"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                  active
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-3 border-t border-border space-y-2">
          <Link
            href="/"
            className="flex items-center justify-between rounded-xl border border-border px-3 py-2 text-xs font-semibold hover:bg-muted"
          >
            <span>Ver Sitio Público</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="w-full justify-start text-red-600 hover:text-red-700"
            onClick={() => signOut({ callbackUrl: "/login" })}
          >
            <LogOut className="h-4 w-4" /> Cerrar Sesión
          </Button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 border-b border-border bg-card/80 backdrop-blur px-4 sm:px-6 flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="lg:hidden"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu className="h-5 w-5" />
            </Button>
            <div>
              <p className="text-sm font-bold">{user.name}</p>
              <p className="text-[11px] text-muted-foreground">{user.email}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 relative">
            <ThemeToggle />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Notificaciones"
              onClick={() => setNotifOpen(!notifOpen)}
              className="relative"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 h-4 w-4 rounded-full bg-accent text-[10px] font-bold text-white flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </Button>

            {notifOpen && (
              <div className="absolute right-0 top-12 w-80 rounded-2xl border border-border bg-card shadow-xl p-4 space-y-3 z-50">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-xs uppercase">Notificaciones</span>
                  <button
                    type="button"
                    onClick={markAllRead}
                    className="text-xs text-primary hover:underline"
                  >
                    Marcar leídas
                  </button>
                </div>
                <div className="max-h-64 overflow-y-auto space-y-2">
                  {notifications.length === 0 ? (
                    <p className="text-xs text-muted-foreground">Sin notificaciones.</p>
                  ) : (
                    notifications.map((n) => (
                      <Link
                        key={n.id}
                        href={n.link || "/admin"}
                        onClick={() => setNotifOpen(false)}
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
