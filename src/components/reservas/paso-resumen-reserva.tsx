"use client";

import React from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from "@/lib/utils";
import type { HotelSettingsMap } from "@/lib/settings";
import type { ResultadoHabitacion, TipoDocumentoHuesped } from "./tipos-reserva";

interface PasoResumenReservaProps {
  settings: HotelSettingsMap;
  habitacionSeleccionada: ResultadoHabitacion;
  cantidadHabitaciones: number;
  llegada: string;
  salida: string;
  noches: number;
  adultos: number;
  ninos: number;
  nombres: string;
  apellidos: string;
  tipoDocumento: TipoDocumentoHuesped;
  numeroDocumento: string;
  subtotalHabitaciones: number;
  totalExtras: number;
  descuentoTotal: number;
  tasaIva: number;
  montoIva: number;
  montoTotal: number;
  montoAnticipo: number;
  alVolver: () => void;
  alContinuar: () => void;
}

/**
 * Paso 4 del asistente: resumen completo de estadía y desglose económico antes del pago.
 */
export function PasoResumenReserva({
  settings,
  habitacionSeleccionada,
  cantidadHabitaciones,
  llegada,
  salida,
  noches,
  adultos,
  ninos,
  nombres,
  apellidos,
  tipoDocumento,
  numeroDocumento,
  subtotalHabitaciones,
  totalExtras,
  descuentoTotal,
  tasaIva,
  montoIva,
  montoTotal,
  montoAnticipo,
  alVolver,
  alContinuar,
}: PasoResumenReservaProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Resumen de tu Estadía en {settings.hotel_name}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
          <div className="space-y-2 rounded-2xl border border-border p-4">
            <h4 className="font-bold text-primary">Detalles de Reserva</h4>
            <p>
              <strong>Habitación:</strong> {habitacionSeleccionada.name} × {cantidadHabitaciones}
            </p>
            <p>
              <strong>Entrada (Check-in):</strong> {llegada} (desde {settings.check_in_time})
            </p>
            <p>
              <strong>Salida (Check-out):</strong> {salida} (hasta {settings.check_out_time})
            </p>
            <p>
              <strong>Duración:</strong> {noches} noches • {adultos} adultos, {ninos} niños
            </p>
            <p>
              <strong>Titular:</strong> {nombres} {apellidos} ({tipoDocumento}: {numeroDocumento})
            </p>
          </div>

          <div className="space-y-2 rounded-2xl border border-border p-4 bg-muted/30">
            <h4 className="font-bold text-primary">Desglose Económico ({settings.currency})</h4>
            <div className="flex justify-between">
              <span>Alojamiento ({noches} noches)</span>
              <span>{formatCurrency(subtotalHabitaciones, settings.currency)}</span>
            </div>
            {totalExtras > 0 && (
              <div className="flex justify-between">
                <span>Extras y servicios</span>
                <span>{formatCurrency(totalExtras, settings.currency)}</span>
              </div>
            )}
            {descuentoTotal > 0 && (
              <div className="flex justify-between text-emerald-600 font-semibold">
                <span>Descuentos aplicados</span>
                <span>-{formatCurrency(descuentoTotal, settings.currency)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span>IVA ({tasaIva}%)</span>
              <span>{formatCurrency(montoIva, settings.currency)}</span>
            </div>
            <div className="border-t border-border pt-2 flex justify-between text-lg font-extrabold">
              <span>Total a Pagar</span>
              <span className="text-primary">{formatCurrency(montoTotal, settings.currency)}</span>
            </div>
            <p className="text-xs text-muted-foreground">
              Anticipo mínimo requerido ({settings.deposit_percent}%):{" "}
              <strong>{formatCurrency(montoAnticipo, settings.currency)}</strong>
            </p>
          </div>
        </div>

        <div className="flex justify-between">
          <Button type="button" variant="outline" onClick={alVolver}>
            ← Volver
          </Button>
          <Button type="button" variant="accent" onClick={alContinuar}>
            Ir al Pago →
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
