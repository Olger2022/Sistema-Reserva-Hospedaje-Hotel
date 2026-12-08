"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import { Trees, Lock, Mail, KeyRound, Loader2, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const ERROR_MESSAGES: Record<string, string> = {
  INVALID_CREDENTIALS: "Correo o contraseña incorrectos.",
  ACCOUNT_LOCKED: "Cuenta bloqueada temporalmente (15 min) tras varios intentos fallidos.",
  EMAIL_NOT_VERIFIED: "Debes verificar tu correo electrónico antes de iniciar sesión.",
  ACCOUNT_DISABLED: "Tu cuenta está desactivada. Contacta al administrador.",
  "2FA_REQUIRED": "Ingresa tu código de verificación en dos pasos (6 dígitos).",
  INVALID_2FA: "El código 2FA es incorrecto o ha expirado.",
  CredentialsSignin: "Correo o contraseña incorrectos.",
};

const DEMO_ACCOUNTS = [
  { role: "Super Admin", email: "superadmin@hospedajecaballerito.com" },
  { role: "Administrador", email: "admin@hospedajecaballerito.com" },
  { role: "Gerente", email: "gerente@hospedajecaballerito.com" },
  { role: "Recepcionista", email: "recepcion@hospedajecaballerito.com" },
  { role: "Finanzas", email: "finanzas@hospedajecaballerito.com" },
  { role: "Housekeeping", email: "limpieza@hospedajecaballerito.com" },
  { role: "Marketing", email: "marketing@hospedajecaballerito.com" },
  { role: "Huésped", email: "huesped@hospedajecaballerito.com" },
];

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl") || "/";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [totpCode, setTotpCode] = useState("");
  const [needs2FA, setNeeds2FA] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await signIn("credentials", {
        email,
        password,
        totpCode: needs2FA ? totpCode : undefined,
        redirect: false,
      });

      if (res?.error) {
        const code = res.code || res.error;
        if (code === "2FA_REQUIRED" || res.error.includes("2FA_REQUIRED")) {
          setNeeds2FA(true);
          setError(ERROR_MESSAGES["2FA_REQUIRED"]);
        } else {
          setError(ERROR_MESSAGES[code] || ERROR_MESSAGES[res.error] || "No se pudo iniciar sesión.");
        }
        setLoading(false);
        return;
      }

      // Fetch session to route staff to /admin or guests to callbackUrl
      const sessionRes = await fetch("/api/auth/session");
      const sessionData = await sessionRes.json();
      const roleSlug = sessionData?.user?.roleSlug;

      if (roleSlug && roleSlug !== "GUEST" && callbackUrl === "/") {
        if ((roleSlug === "ADMIN" || roleSlug === "SUPER_ADMIN") && !sessionData?.user?.twoFactorEnabled) {
          router.push("/seguridad-2fa?required=1");
        } else {
          router.push("/admin");
        }
      } else {
        router.push(callbackUrl);
      }
      router.refresh();
    } catch {
      setError("Error de conexión al iniciar sesión.");
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center p-4 bg-background">
      <div className="w-full max-w-md space-y-4">
        <div className="text-center space-y-1">
          <Link href="/" className="inline-flex items-center gap-2 text-primary font-bold text-xl">
            <Trees className="w-6 h-6 text-accent" />
            <span>Hospedaje Caballerito</span>
          </Link>
          <p className="text-xs text-muted-foreground">
            Logroño • Morona Santiago • Ecuador
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Iniciar Sesión</CardTitle>
            <CardDescription>
              Accede a tus reservas o al panel administrativo
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {error && (
              <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-600 dark:text-red-400">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="email">Correo electrónico</Label>
                <div className="relative">
                  <Mail className="w-4 h-4 absolute left-3 top-3 text-muted-foreground" />
                  <Input
                    id="email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="correo@ejemplo.com"
                    className="pl-9"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="password">Contraseña</Label>
                  <Link
                    href="/forgot-password"
                    className="text-xs text-primary hover:underline"
                  >
                    ¿Olvidaste tu contraseña?
                  </Link>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 absolute left-3 top-3 text-muted-foreground" />
                  <Input
                    id="password"
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="pl-9"
                  />
                </div>
              </div>

              {needs2FA && (
                <div className="space-y-1.5">
                  <Label htmlFor="totpCode">Código 2FA (Google Authenticator)</Label>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 absolute left-3 top-3 text-muted-foreground" />
                    <Input
                      id="totpCode"
                      type="text"
                      maxLength={6}
                      required
                      value={totpCode}
                      onChange={(e) => setTotpCode(e.target.value)}
                      placeholder="123456"
                      className="pl-9 tracking-widest font-mono"
                    />
                  </div>
                </div>
              )}

              <Button type="submit" className="w-full" disabled={loading}>
                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                {needs2FA ? "Verificar e Ingresar" : "Ingresar"}
              </Button>
            </form>

            <div className="relative my-3">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t border-border" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-card px-2 text-muted-foreground">o continúa con</span>
              </div>
            </div>

            <Button
              type="button"
              variant="outline"
              className="w-full"
              onClick={() => signIn("google", { callbackUrl })}
            >
              Continuar con Google
            </Button>

            <p className="text-center text-sm text-muted-foreground">
              ¿No tienes cuenta?{" "}
              <Link href="/register" className="text-primary font-semibold hover:underline">
                Regístrate aquí
              </Link>
            </p>
          </CardContent>
        </Card>

        <details className="rounded-2xl border border-border bg-card/70 p-4 text-xs">
          <summary className="cursor-pointer font-semibold flex items-center gap-2 text-primary">
            <ShieldCheck className="w-4 h-4" /> Credenciales de prueba (8 roles) — Contraseña: Caballerito2026!
          </summary>
          <div className="mt-3 grid grid-cols-2 gap-2">
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.email}
                type="button"
                onClick={() => {
                  setEmail(acc.email);
                  setPassword("Caballerito2026!");
                }}
                className="text-left p-2 rounded-lg border border-border hover:bg-muted transition"
              >
                <div className="font-semibold text-foreground">{acc.role}</div>
                <div className="text-[11px] text-muted-foreground truncate">{acc.email}</div>
              </button>
            ))}
          </div>
        </details>
      </div>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center">Cargando...</div>}>
      <LoginForm />
    </Suspense>
  );
}
