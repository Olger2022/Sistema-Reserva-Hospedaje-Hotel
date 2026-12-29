import Link from "next/link";
import { Trees, Home } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFoundPage() {
  return (
    <main className="min-h-screen flex items-center justify-center p-6 bg-background">
      <div className="max-w-md w-full text-center space-y-6 rounded-3xl border border-border bg-card p-8 shadow-sm">
        <div className="mx-auto w-16 h-16 rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
          <Trees className="w-8 h-8" />
        </div>
        <div className="space-y-2">
          <p className="text-sm font-bold uppercase tracking-widest text-accent">
            Error 404
          </p>
          <h1 className="text-2xl font-bold">Sendero no encontrado</h1>
          <p className="text-sm text-muted-foreground">
            La pagina que buscas no existe o ha sido movida dentro de la selva amazonica.
          </p>
        </div>
        <Link href="/">
          <Button>
            <Home className="w-4 h-4" /> Volver al inicio
          </Button>
        </Link>
      </div>
    </main>
  );
}
