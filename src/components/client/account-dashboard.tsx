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

interface AccountProps {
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

export function AccountDashboard({ user, reservations, auditLogs }: AccountProps) {
  const router = useRouter();
  const [name, setName] = useState(user.name);
  const [phone, setPhone] = useState(user.phone || "");
  const [documentNumber, setDocumentNumber] = useState(user.documentNumber || "");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    setErr(null);
    const res = await fetch("/api/account/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, phone, documentNumber }),
    });
    const data = await res.json();
    if (res.ok) setMsg(data.message);
    else setErr(data.error);
    setBusy(false);
    router.refresh();
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    setErr(null);
    const res = await fetch("/api/account/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ currentPassword, newPassword }),
    });
    const data = await res.json();
    if (res.ok) {
      setMsg(data.message);
      setCurrentPassword("");
      setNewPassword("");
    } else setErr(data.error);
    setBusy(false);
  }

  async function handleCancelReservation(code: string) {
    if (!confirm(`¿Seguro que deseas cancelar la reserva ${code}?`)) return;
    const res = await fetch(`/api/reservations/${code}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "cancel", reason: "Cancelada desde Mi Cuenta" }),
    });
    const data = await res.json();
    if (res.ok) {
      setMsg(
        data.penaltyApplies
          ? `Reserva cancelada con penalidad de $${data.penaltyAmount}. Reembolso pendiente: $${data.refundable}.`
          : `Reserva cancelada sin penalidad. Reembolso pendiente: $${data.refundable}.`
      );
      router.refresh();
    } else {
      setErr(data.error || "No se pudo cancelar");
    }
  }

  async function handleLogoutAll() {
    await fetch("/api/auth/logout-all", { method: "POST" });
    await signOut({ callbackUrl: "/login" });
  }

  return (
    <div className="space-y-8">
      {msg && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-700 dark:text-emerald-300">
          {msg}
        </div>
      )}
      {err && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-600">
          {err}
        </div>
      )}

      {/* Reservations */}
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
                      {r.status}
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
                      <FileDown className="h-3.5 w-3.5" /> PDF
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
                      onClick={() => handleCancelReservation(r.code)}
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
        {/* Profile */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="h-5 w-5 text-primary" /> Datos Personales ({user.roleName})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div className="space-y-1">
                <Label>Correo electrónico</Label>
                <Input value={user.email} disabled />
              </div>
              <div className="space-y-1">
                <Label>Nombre completo</Label>
                <Input value={name} onChange={(e) => setName(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label>Teléfono / WhatsApp</Label>
                <Input value={phone} onChange={(e) => setPhone(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label>Cédula / Pasaporte</Label>
                <Input value={documentNumber} onChange={(e) => setDocumentNumber(e.target.value)} />
              </div>
              <Button type="submit" disabled={busy}>
                {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                Guardar Cambios
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Security */}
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

            <form onSubmit={handleChangePassword} className="space-y-3 border-t border-border pt-4">
              <p className="font-semibold text-sm">Cambiar Contraseña</p>
              <Input
                type="password"
                placeholder="Contraseña actual"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
              />
              <Input
                type="password"
                placeholder="Nueva contraseña segura"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
              <Button type="submit" size="sm" disabled={busy}>
                Actualizar Contraseña
              </Button>
            </form>

            <div className="border-t border-border pt-4 flex items-center justify-between">
              <span className="text-xs text-muted-foreground">
                ¿Iniciaste sesión en otro dispositivo?
              </span>
              <Button type="button" size="sm" variant="destructive" onClick={handleLogoutAll}>
                <LogOut className="h-3.5 w-3.5" /> Cerrar todas las sesiones
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Activity History */}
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
