"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, RotateCcw, Home } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[Application Error]", error);
  }, [error]);

  return (
    <main className="min-h-screen flex items-center justify-center p-6 bg-background">
      <div className="max-w-md w-full text-center space-y-6 rounded-3xl border border-border bg-card p-8 shadow-sm">
        <div className="mx-auto w-16 h-16 rounded-2xl bg-amber-500/15 text-amber-600 flex items-center justify-center">
          <AlertTriangle className="w-8 h-8" />
        </div>
        <div className="space-y-2">
          <p className="text-sm font-bold uppercase tracking-widest text-accent">
            Error 500
          </p>
          <h1 className="text-2xl font-bold">Algo salió mal</h1>
          <p className="text-sm text-muted-foreground">
            Ocurrió un inconveniente inesperado. Nuestro equipo técnico ha registrado el evento.
          </p>
        </div>
        <div className="flex gap-3 justify-center">
          <Button onClick={reset}>
            <RotateCcw className="w-4 h-4" /> Reintentar
          </Button>
          <Link href="/">
            <Button variant="outline">
              <Home className="w-4 h-4" /> Inicio
            </Button>
          </Link>
        </div>
      </div>
    </main>
  );
}
