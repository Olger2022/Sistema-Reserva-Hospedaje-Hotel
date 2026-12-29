"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { ShieldCheck, KeyRound, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

function TwoFactorSetupContent() {
  const { data: session, update } = useSession();
  const router = useRouter();
  const searchParams = useSearchParams();
  const required = searchParams.get("required") === "1";

  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [secret, setSecret] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleGenerate() {
    setLoading(true);
    setError(null);
    const res = await fetch("/api/auth/2fa/setup", { method: "POST" });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Error al generar 2FA");
    } else {
      setQrDataUrl(data.qrDataUrl);
      setSecret(data.secret);
    }
    setLoading(false);
  }

  async function handleVerify(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const res = await fetch("/api/auth/2fa/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code, action: "enable" }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Codigo invalido");
    } else {
      setMessage(data.message);
      await update();
    }
    setLoading(false);
  }

  return (
    <main className="min-h-screen flex items-center justify-center p-4 bg-background">
      <Card className="w-full max-w-md">
        <CardHeader>
          <div className="flex items-center gap-2 text-primary">
            <ShieldCheck className="w-6 h-6" />
            <CardTitle>Autenticacion en Dos Pasos (2FA)</CardTitle>
          </div>
          <CardDescription>
            {required
              ? "Obligatorio para roles de Administrador. Protege tu cuenta con Google Authenticator o Authy."
              : "Añade una capa adicional de seguridad a tu cuenta."}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-sm text-red-600">
              {error}
            </div>
          )}
          {message && (
            <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-sm text-emerald-700 dark:text-emerald-300 space-y-2">
              <p>{message}</p>
              <Button
                size="sm"
                onClick={() =>
                  router.push(session?.user?.roleSlug === "GUEST" ? "/mi-cuenta" : "/admin")
                }
              >
                Continuar al panel
              </Button>
            </div>
          )}

          {!qrDataUrl ? (
            <div className="space-y-3">
              <Button onClick={handleGenerate} className="w-full" disabled={loading}>
                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                Generar Codigo QR 2FA
              </Button>
              {!required && (
                <Link href="/mi-cuenta" className="block text-center text-xs text-muted-foreground hover:underline">
                  Volver a Mi Cuenta
                </Link>
              )}
              {required && (
                <Link href="/admin" className="block text-center text-xs text-muted-foreground hover:underline">
                  Configurar mas tarde en Seguridad (solo entorno demo)
                </Link>
              )}
            </div>
          ) : (
            <form onSubmit={handleVerify} className="space-y-4">
              <div className="flex flex-col items-center gap-2 p-4 rounded-2xl border border-border bg-white">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={qrDataUrl} alt="QR 2FA TOTP" className="w-44 h-44" />
                <p className="text-[11px] font-mono text-neutral-700 break-all text-center">
                  Clave manual: {secret}
                </p>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="code">Codigo de 6 digitos</Label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 absolute left-3 top-3 text-muted-foreground" />
                  <Input
                    id="code"
                    required
                    maxLength={6}
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    placeholder="000000"
                    className="pl-9 font-mono tracking-widest"
                  />
                </div>
              </div>
              <Button type="submit" className="w-full" disabled={loading}>
                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                Activar 2FA
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </main>
  );
}

export default function TwoFactorPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center">Cargando...</div>}>
      <TwoFactorSetupContent />
    </Suspense>
  );
}
