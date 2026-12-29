import Link from "next/link";
import { ShieldAlert, ArrowLeft, Home } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function ForbiddenPage() {
  return (
    <main className="min-h-screen flex items-center justify-center p-6 bg-background">
      <div className="max-w-md w-full text-center space-y-6 rounded-3xl border border-border bg-card p-8 shadow-sm">
        <div className="mx-auto w-16 h-16 rounded-2xl bg-red-500/10 text-red-600 flex items-center justify-center">
          <ShieldAlert className="w-8 h-8" />
        </div>
        <div className="space-y-2">
          <p className="text-sm font-bold uppercase tracking-widest text-accent">
            Error 403
          </p>
          <h1 className="text-2xl font-bold">Acceso Denegado</h1>
          <p className="text-sm text-muted-foreground">
            No cuentas con permisos suficientes para acceder a este modulo o seccion.
            Si necesitas acceso, solicita autorizacion al Administrador.
          </p>
        </div>
        <div className="flex flex-wrap gap-3 justify-center">
          <Link href="/">
            <Button variant="default">
              <Home className="w-4 h-4" /> Ir al Inicio
            </Button>
          </Link>
          <Link href="/mi-cuenta">
            <Button variant="outline">
              <ArrowLeft className="w-4 h-4" /> Mi Cuenta
            </Button>
          </Link>
        </div>
      </div>
    </main>
  );
}
