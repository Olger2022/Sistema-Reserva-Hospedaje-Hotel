"use client";

import React from "react";
import { Tag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from "@/lib/utils";
import type { CuponAplicado, ServicioExtra } from "./tipos-reserva";

interface PasoExtrasCuponProps {
  serviciosExtra: ServicioExtra[];
  extrasSeleccionados: Record<string, number>;
  alCambiarExtras: (mapa: Record<string, number>) => void;
  codigoCupon: string;
  alCambiarCodigoCupon: (valor: string) => void;
  alValidarCupon: () => void;
  errorCupon: string | null;
  cuponAplicado: CuponAplicado | null;
  moneda: string;
  alVolver: () => void;
  alContinuar: () => void;
}

/**
 * Paso 3 del asistente: seleccion de servicios adicionales y aplicacion de cupones.
 */
export function PasoExtrasCupon({
  serviciosExtra,
  extrasSeleccionados,
  alCambiarExtras,
  codigoCupon,
  alCambiarCodigoCupon,
  alValidarCupon,
  errorCupon,
  cuponAplicado,
  moneda,
  alVolver,
  alContinuar,
}: PasoExtrasCuponProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Servicios Adicionales y Cupon de Descuento</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {serviciosExtra.map((svc) => {
            const cantidad = extrasSeleccionados[svc.id] || 0;
            return (
              <div
                key={svc.id}
                className="rounded-2xl border border-border p-4 flex items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <p className="font-bold text-sm">{svc.name}</p>
                  <p className="text-xs text-muted-foreground">{svc.description}</p>
                  <p className="text-xs font-semibold text-primary">
                    {formatCurrency(svc.price, moneda)}{" "}
                    <span className="text-muted-foreground font-normal">
                      (
                      {svc.pricingUnit === "PER_NIGHT"
                        ? "por noche"
                        : svc.pricingUnit === "PER_PERSON"
                        ? "por persona"
                        : "por estadia"}
                      )
                    </span>
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    size="icon"
                    variant="outline"
                    onClick={() =>
                      alCambiarExtras({
                        ...extrasSeleccionados,
                        [svc.id]: Math.max(cantidad - 1, 0),
                      })
                    }
                  >
                    -
                  </Button>
                  <span className="w-6 text-center font-bold text-sm">{cantidad}</span>
                  <Button
                    type="button"
                    size="icon"
                    variant="outline"
                    onClick={() =>
                      alCambiarExtras({ ...extrasSeleccionados, [svc.id]: cantidad + 1 })
                    }
                  >
                    +
                  </Button>
                </div>
              </div>
            );
          })}
        </div>

        <div className="rounded-2xl border border-border bg-muted/40 p-4 space-y-2">
          <Label className="flex items-center gap-1.5">
            <Tag className="h-4 w-4 text-accent" /> ¿Tienes un codigo promocional? (Ej. AMAZONIA10)
          </Label>
          <div className="flex gap-2 max-w-md">
            <Input
              value={codigoCupon}
              onChange={(e) => alCambiarCodigoCupon(e.target.value)}
              placeholder="Codigo de cupon"
            />
            <Button type="button" variant="secondary" onClick={alValidarCupon}>
              Aplicar
            </Button>
          </div>
          {errorCupon && <p className="text-xs text-red-600">{errorCupon}</p>}
          {cuponAplicado && (
            <p className="text-xs text-emerald-600 font-semibold">
              ✓ Cupon {cuponAplicado.code} aplicado: -
              {formatCurrency(cuponAplicado.discountAmount, moneda)} ({cuponAplicado.description})
            </p>
          )}
        </div>

        <div className="flex justify-between">
          <Button type="button" variant="outline" onClick={alVolver}>
            ← Volver
          </Button>
          <Button type="button" onClick={alContinuar}>
            Revisar Resumen →
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
