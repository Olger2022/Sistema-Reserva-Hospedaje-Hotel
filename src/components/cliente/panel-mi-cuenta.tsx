"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signOut } from "next-auth/react";
import {
  CalendarCheck,
  FileDown,
  ShieldCheck,
  User,
  KeyRound,
  LogOut,
  XCircle,
  Loader2,
  Receipt,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatCurrency, formatDateEC } from "@/lib/utils";
import { traducirEstadoReserva } from "@/lib/estados-es";

interface PanelMiCuentaProps {
  user: {
    id: string;
    name: string;
    email: string;
    phone: string | null;
    documentType: string | null;
    documentNumber: string | null;
    twoFactorEnabled: boolean;
    roleName: string;
  };
  reservations: Array<{
    id: string;
    code: string;
    status: string;
    checkIn: string;
    checkOut: string;
    nights: number;
    totalAmount: number;
    paidAmount: number;
    currency: string;
    roomNames: string[];
    invoiceId: string | null;
  }>;
  auditLogs: Array<{
    id: string;
    action: string;
    details: string | null;
    ipAddress: string | null;
    createdAt: string;
  }>;
}

/**
 * Panel privado del huésped para gestionar reservas, perfil personal y seguridad 2FA.
 */
export function PanelMiCuenta({ user, reservations, auditLogs }: PanelMiCuentaProps) {
  const router = useRouter();
  const [nombre, setNombre] = useState(user.name);
  const [telefono, setTelefono] = useState(user.phone || "");
  const [numeroDocumento, setNumeroDocumento] = useState(user.documentNumber || "");
  const [contrasenaActual, setContrasenaActual] = useState("");
  const [nuevaContrasena, setNuevaContrasena] = useState("");
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);

  async function manejarGuardarPerfil(e: React.FormEvent) {
    e.preventDefault();
    setOcupado(true);
    setMensaje(null);
    setError(null);
    const res = await fetch("/api/account/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: nombre, phone: telefono, documentNumber: numeroDocumento }),
    });
    const data = await res.json();
    if (res.ok) setMensaje(data.message);
    else setError(data.error);
    setOcupado(false);
    router.refresh();
  }

  async function manejarCambioContrasena(e: React.FormEvent) {
    e.preventDefault();
    setOcupado(true);
    setMensaje(null);
    setError(null);
    const res = await fetch("/api/account/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ currentPassword: contrasenaActual, newPassword: nuevaContrasena }),
    });
    const data = await res.json();
    if (res.ok) {
      setMensaje(data.message);
      setContrasenaActual("");
      setNuevaContrasena("");
    } else setError(data.error);
    setOcupado(false);
  }

  async function manejarCancelarReserva(codigo: string) {
    if (!confirm(`¿Seguro que deseas cancelar la reserva ${codigo}?`)) return;
    const res = await fetch(`/api/reservations/${codigo}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "cancel", reason: "Cancelada desde Mi Cuenta" }),
    });
    const data = await res.json();
    if (res.ok) {
      setMensaje(
        data.penaltyApplies
          ? `Reserva cancelada con penalidad de $${data.penaltyAmount}. Reembolso pendiente: $${data.refundable}.`
          : `Reserva cancelada sin penalidad. Reembolso pendiente: $${data.refundable}.`
      );
      router.refresh();
    } else {
      setError(data.error || "No se pudo cancelar");
    }
  }

  async function manejarCerrarTodasSesiones() {
    await fetch("/api/auth/logout-all", { method: "POST" });
    await signOut({ callbackUrl: "/login" });
  }

  return (
    <div className="space-y-8">
      {mensaje && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-700 dark:text-emerald-300">
          {mensaje}
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-600">
          {error}
        </div>
      )}

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <CalendarCheck className="h-5 w-5 text-primary" /> Mis Reservaciones
          </CardTitle>
          <Link href="/reservar">
            <Button size="sm" variant="accent">Nueva Reserva</Button>
          </Link>
        </CardHeader>
        <CardContent className="space-y-4">
          {reservations.length === 0 ? (
            <p className="text-sm text-muted-foreground">Aún no tienes reservaciones registradas.</p>
          ) : (
            reservations.map((r) => (
              <div
                key={r.id}
                className="rounded-2xl border border-border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-primary">{r.code}</span>
                    <Badge
                      variant={
                        r.status === "CONFIRMED" || r.status === "CHECKED_IN"
                          ? "success"
                          : r.status === "CANCELLED"
                          ? "destructive"
                          : "warning"
                      }
                    >
                      {traducirEstadoReserva(r.status)}
                    </Badge>
                  </div>
                  <p className="text-sm font-medium">{r.roomNames.join(", ")}</p>
                  <p className="text-xs text-muted-foreground">
                    {formatDateEC(r.checkIn)} al {formatDateEC(r.checkOut)} ({r.nights} noches) • Pagado:{" "}
                    {formatCurrency(r.paidAmount, r.currency)} / {formatCurrency(r.totalAmount, r.currency)}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Link href={`/reservar/confirmacion/${r.code}`}>
                    <Button size="sm" variant="outline">Ver Detalle</Button>
                  </Link>
                  <a href={`/api/reservations/${r.code}/pdf`}>
                    <Button size="sm" variant="secondary">
                      <FileDown className="h-3.5 w-3.5" /> Comprobante PDF
                    </Button>
                  </a>
                  {r.invoiceId && (
                    <a href={`/api/invoices/${r.invoiceId}/pdf`}>
                      <Button size="sm" variant="outline">
                        <Receipt className="h-3.5 w-3.5" /> Factura
                      </Button>
                    </a>
                  )}
                  {["PENDING", "CONFIRMED"].includes(r.status) && (
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => manejarCancelarReserva(r.code)}
                    >
                      <XCircle className="h-3.5 w-3.5" /> Cancelar
                    </Button>
                  )}
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="h-5 w-5 text-primary" /> Datos Personales ({user.roleName})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={manejarGuardarPerfil} className="space-y-4">
              <div className="space-y-1">
                <Label>Correo electrónico</Label>
                <Input value={user.email} disabled />
              </div>
              <div className="space-y-1">
                <Label>Nombre completo</Label>
                <Input value={nombre} onChange={(e) => setNombre(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label>Teléfono / WhatsApp</Label>
                <Input value={telefono} onChange={(e) => setTelefono(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label>Cédula / Pasaporte</Label>
                <Input value={numeroDocumento} onChange={(e) => setNumeroDocumento(e.target.value)} />
              </div>
              <Button type="submit" disabled={ocupado}>
                {ocupado && <Loader2 className="h-4 w-4 animate-spin" />}
                Guardar Cambios
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-primary" /> Seguridad y Sesiones
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex items-center justify-between rounded-xl border border-border p-3">
              <div>
                <p className="font-semibold text-sm">Autenticación en Dos Pasos (2FA)</p>
                <p className="text-xs text-muted-foreground">
                  Estado: {user.twoFactorEnabled ? "Activado ✓" : "Desactivado"}
                </p>
              </div>
              <Link href="/seguridad-2fa">
                <Button size="sm" variant="outline">
                  <KeyRound className="h-3.5 w-3.5" /> Configurar 2FA
                </Button>
              </Link>
            </div>

            <form onSubmit={manejarCambioContrasena} className="space-y-3 border-t border-border pt-4">
              <p className="font-semibold text-sm">Cambiar Contraseña</p>
              <Input
                type="password"
                placeholder="Contraseña actual"
                value={contrasenaActual}
                onChange={(e) => setContrasenaActual(e.target.value)}
              />
              <Input
                type="password"
                placeholder="Nueva contraseña segura"
                value={nuevaContrasena}
                onChange={(e) => setNuevaContrasena(e.target.value)}
              />
              <Button type="submit" size="sm" disabled={ocupado}>
                Actualizar Contraseña
              </Button>
            </form>

            <div className="border-t border-border pt-4 flex items-center justify-between">
              <span className="text-xs text-muted-foreground">
                ¿Iniciaste sesión en otro dispositivo?
              </span>
              <Button type="button" size="sm" variant="destructive" onClick={manejarCerrarTodasSesiones}>
                <LogOut className="h-3.5 w-3.5" /> Cerrar todas las sesiones
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Historial de Actividad Reciente</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2 text-xs">
            {auditLogs.map((log) => (
              <div key={log.id} className="flex justify-between border-b border-border/50 pb-2">
                <span>
                  <strong>{log.action}</strong> {log.details ? `— ${log.details}` : ""}
                </span>
                <span className="text-muted-foreground">
                  {formatDateEC(log.createdAt)} • {log.ipAddress || "local"}
                </span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
