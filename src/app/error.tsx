"use client";

import React from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4">
      <div className="max-w-md w-full rounded-2xl border border-border bg-card p-6 text-center space-y-4 shadow-sm">
        <div className="mx-auto w-12 h-12 rounded-full bg-amber-500/15 flex items-center justify-center text-amber-600">
          <AlertTriangle className="h-6 w-6" />
        </div>
        <h2 className="text-xl font-extrabold">No se pudo cargar la pagina</h2>
        <p className="text-sm text-muted-foreground">
          Ocurrio un problema al conectar con los datos del servidor. Intenta recargar en unos segundos.
        </p>
        {error?.digest && (
          <p className="text-[11px] font-mono text-muted-foreground">
            Codigo de referencia: {error.digest}
          </p>
        )}
        <div className="flex justify-center gap-2 pt-2">
          <Button onClick={() => reset()}>
            <RotateCcw className="h-4 w-4" /> Reintentar
          </Button>
        </div>
      </div>
    </div>
  );
}
