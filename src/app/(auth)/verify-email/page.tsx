"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, XCircle, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

function VerifyContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  const [status, setStatus] = useState<"loading" | "success" | "error">(
    token ? "loading" : "error"
  );
  const [message, setMessage] = useState(
    token ? "Verificando tu correo electronico..." : "Token de verificacion no encontrado."
  );

  useEffect(() => {
    if (!token) return;

    fetch("/api/auth/verify-email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    })
      .then(async (res) => {
        const data = await res.json();
        if (res.ok) {
          setStatus("success");
          setMessage(data.message);
        } else {
          setStatus("error");
          setMessage(data.error || "No se pudo verificar.");
        }
      })
      .catch(() => {
        setStatus("error");
        setMessage("Error de conexion.");
      });
  }, [token]);

  return (
    <main className="min-h-screen flex items-center justify-center p-4 bg-background">
      <Card className="w-full max-w-md text-center">
        <CardHeader>
          <CardTitle>Verificacion de Correo</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {status === "loading" && <Loader2 className="w-10 h-10 animate-spin mx-auto text-primary" />}
          {status === "success" && <CheckCircle2 className="w-12 h-12 mx-auto text-emerald-600" />}
          {status === "error" && <XCircle className="w-12 h-12 mx-auto text-red-600" />}
          <p className="text-sm text-muted-foreground">{message}</p>
          <Link href="/login">
            <Button className="w-full">Ir a Iniciar Sesion</Button>
          </Link>
        </CardContent>
      </Card>
    </main>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center">Cargando...</div>}>
      <VerifyContent />
    </Suspense>
  );
}
