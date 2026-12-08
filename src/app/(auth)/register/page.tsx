"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Trees, Loader2, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function RegisterPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [documentType, setDocumentType] = useState<"CEDULA" | "PASAPORTE" | "RUC">("CEDULA");
  const [documentNumber, setDocumentNumber] = useState("");
  const [password, setPassword] = useState("");
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [devVerifyUrl, setDevVerifyUrl] = useState<string | null>(null);

  const checks = [
    { ok: password.length >= 8, label: "Mínimo 8 caracteres" },
    { ok: /[A-Z]/.test(password), label: "Una mayúscula" },
    { ok: /[a-z]/.test(password), label: "Una minúscula" },
    { ok: /[0-9]/.test(password), label: "Un número" },
    { ok: /[^A-Za-z0-9]/.test(password), label: "Un símbolo (!@#$)" },
  ];

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          phone,
          documentType,
          documentNumber,
          password,
          consentAccepted,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Error al registrarse");
      } else {
        setSuccessMsg(data.message);
        if (data.devVerifyUrl) setDevVerifyUrl(data.devVerifyUrl);
      }
    } catch {
      setError("Error de red al crear la cuenta.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center p-4 bg-background">
      <div className="w-full max-w-lg space-y-4">
        <div className="text-center">
          <Link href="/" className="inline-flex items-center gap-2 text-primary font-bold text-xl">
            <Trees className="w-6 h-6 text-accent" />
            <span>Hospedaje Caballerito</span>
          </Link>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Crear Cuenta de Huésped</CardTitle>
            <CardDescription>
              Gestiona tus reservas, descargas de comprobantes y beneficios en Logroño
            </CardDescription>
          </CardHeader>
          <CardContent>
            {successMsg ? (
              <div className="space-y-4 text-center py-4">
                <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
                <p className="font-semibold text-foreground">{successMsg}</p>
                {devVerifyUrl && (
                  <div className="rounded-xl bg-amber-500/10 border border-amber-500/30 p-3 text-xs text-left space-y-2">
                    <p className="font-semibold text-amber-700 dark:text-amber-300">
                      Modo Desarrollo (SMTP no configurado):
                    </p>
                    <Link
                      href={devVerifyUrl.replace(process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000", "")}
                      className="text-primary underline break-all"
                    >
                      Haz clic aquí para verificar tu correo ahora
                    </Link>
                  </div>
                )}
                <Link href="/login">
                  <Button className="w-full">Ir a Iniciar Sesión</Button>
                </Link>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                {error && (
                  <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-600">
                    {error}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5 sm:col-span-2">
                    <Label htmlFor="name">Nombre completo</Label>
                    <Input
                      id="name"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Ej. Sofía Zambrano"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="email">Correo electrónico</Label>
                    <Input
                      id="email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="correo@ejemplo.com"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="phone">Teléfono / WhatsApp</Label>
                    <Input
                      id="phone"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+593991234567"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="docType">Tipo de Documento</Label>
                    <Select
                      id="docType"
                      value={documentType}
                      onChange={(e) => setDocumentType(e.target.value as "CEDULA" | "PASAPORTE" | "RUC")}
                    >
                      <option value="CEDULA">Cédula</option>
                      <option value="PASAPORTE">Pasaporte</option>
                      <option value="RUC">RUC</option>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="docNum">Número de Documento</Label>
                    <Input
                      id="docNum"
                      value={documentNumber}
                      onChange={(e) => setDocumentNumber(e.target.value)}
                      placeholder="0104567890"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="password">Contraseña segura</Label>
                  <Input
                    id="password"
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Mínimo 8 caracteres"
                  />
                  <div className="flex flex-wrap gap-2 pt-1">
                    {checks.map((c) => (
                      <span
                        key={c.label}
                        className={`text-[11px] px-2 py-0.5 rounded-full border ${
                          c.ok
                            ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30"
                            : "bg-muted text-muted-foreground border-border"
                        }`}
                      >
                        {c.ok ? "✓ " : "• "}
                        {c.label}
                      </span>
                    ))}
                  </div>
                </div>

                <label className="flex items-start gap-2.5 text-xs text-muted-foreground cursor-pointer">
                  <input
                    type="checkbox"
                    checked={consentAccepted}
                    onChange={(e) => setConsentAccepted(e.target.checked)}
                    className="mt-0.5 rounded border-border"
                  />
                  <span>
                    Acepto los{" "}
                    <Link href="/terminos" className="text-primary underline">
                      Términos y Condiciones
                    </Link>{" "}
                    y autorizo el tratamiento de mis datos personales conforme la{" "}
                    <Link href="/privacidad" className="text-primary underline">
                      Política de Privacidad (LOPDP Ecuador)
                    </Link>
                    .
                  </span>
                </label>

                <Button type="submit" className="w-full" disabled={loading}>
                  {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                  Crear Cuenta
                </Button>

                <p className="text-center text-sm text-muted-foreground">
                  ¿Ya tienes cuenta?{" "}
                  <Link href="/login" className="text-primary font-semibold hover:underline">
                    Inicia sesión
                  </Link>
                </p>
              </form>
            )}
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
