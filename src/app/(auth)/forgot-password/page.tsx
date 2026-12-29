"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Loader2, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [devResetUrl, setDevResetUrl] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const res = await fetch("/api/auth/forgot-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    const data = await res.json();
    setMessage(data.message || data.error);
    if (data.devResetUrl) setDevResetUrl(data.devResetUrl);
    setLoading(false);
  }

  return (
    <main className="min-h-screen flex items-center justify-center p-4 bg-background">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Recuperar Contraseña</CardTitle>
          <CardDescription>
            Te enviaremos un enlace seguro valido por 1 hora
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {message ? (
            <div className="space-y-3">
              <p className="text-sm text-foreground bg-primary/10 border border-primary/20 rounded-xl p-3">
                {message}
              </p>
              {devResetUrl && (
                <Link
                  href={devResetUrl.replace(process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000", "")}
                  className="block text-xs text-primary underline break-all"
                >
                  Enlace dev: restablecer contraseña ahora
                </Link>
              )}
              <Link href="/login">
                <Button variant="outline" className="w-full">Volver a Login</Button>
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="email">Correo electronico</Label>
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
              <Button type="submit" className="w-full" disabled={loading}>
                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                Enviar enlace de recuperacion
              </Button>
              <Link href="/login" className="block text-center text-xs text-muted-foreground hover:underline">
                Volver a Iniciar Sesion
              </Link>
            </form>
          )}
        </CardContent>
      </Card>
    </main>
  );
}
