"use client";

import React from "react";
import { Building2, CheckCircle2, CreditCard, Loader2, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from "@/lib/utils";
import type { HotelSettingsMap } from "@/lib/settings";
import type { ModalidadPagoReserva, ProveedorPagoReserva } from "./tipos-reserva";

interface PasoPagoConfirmacionProps {
  settings: HotelSettingsMap;
  modalidadPago: ModalidadPagoReserva;
  alCambiarModalidadPago: (modalidad: ModalidadPagoReserva) => void;
  proveedorPago: ProveedorPagoReserva;
  alCambiarProveedorPago: (proveedor: ProveedorPagoReserva) => void;
  referenciaBancaria: string;
  alCambiarReferenciaBancaria: (valor: string) => void;
  urlComprobante: string;
  alCambiarUrlComprobante: (valor: string) => void;
  montoTotal: number;
  montoAnticipo: number;
  enviando: boolean;
  alVolver: () => void;
  alConfirmarReserva: () => void;
}

const METODOS_PAGO: Array<{
  id: ProveedorPagoReserva;
  etiqueta: string;
  subtitulo: string;
  icono: typeof Wallet;
}> = [
  { id: "PAYPHONE", etiqueta: "PayPhone Ecuador", subtitulo: "Tarjetas locales e internacionales", icono: Wallet },
  { id: "STRIPE", etiqueta: "Tarjeta (Stripe)", subtitulo: "Visa / Mastercard / Amex", icono: CreditCard },
  { id: "PAYPAL", etiqueta: "PayPal", subtitulo: "Pago internacional rapido", icono: Wallet },
  { id: "BANK_TRANSFER", etiqueta: "Transferencia Bancaria", subtitulo: "Sube tu comprobante", icono: Building2 },
  { id: "HOTEL_CASH", etiqueta: "Pago en el Hotel", subtitulo: "Reserva con garantia", icono: CheckCircle2 },
];

/**
 * Paso 5 del asistente: eleccion de modalidad, pasarela de pago y confirmacion final.
 */
export function PasoPagoConfirmacion({
  settings,
  modalidadPago,
  alCambiarModalidadPago,
  proveedorPago,
  alCambiarProveedorPago,
  referenciaBancaria,
  alCambiarReferenciaBancaria,
  urlComprobante,
  alCambiarUrlComprobante,
  montoTotal,
  montoAnticipo,
  enviando,
  alVolver,
  alConfirmarReserva,
}: PasoPagoConfirmacionProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Forma de Pago Segura</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <button
            type="button"
            onClick={() => alCambiarModalidadPago("FULL")}
            className={`p-4 rounded-2xl border text-left transition ${
              modalidadPago === "FULL" ? "border-primary bg-primary/10" : "border-border"
            }`}
          >
            <p className="font-bold">Pago Total (100%)</p>
            <p className="text-xl font-extrabold text-primary">
              {formatCurrency(montoTotal, settings.currency)}
            </p>
          </button>
          <button
            type="button"
            onClick={() => alCambiarModalidadPago("DEPOSIT")}
            className={`p-4 rounded-2xl border text-left transition ${
              modalidadPago === "DEPOSIT" ? "border-primary bg-primary/10" : "border-border"
            }`}
          >
            <p className="font-bold">Anticipo ({settings.deposit_percent}%)</p>
            <p className="text-xl font-extrabold text-accent">
              {formatCurrency(montoAnticipo, settings.currency)}
            </p>
            <p className="text-xs text-muted-foreground">Saldo al llegar al hotel</p>
          </button>
        </div>

        <div className="space-y-2">
          <Label>Selecciona tu metodo de pago</Label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {METODOS_PAGO.map((metodo) => {
              const Icono = metodo.icono;
              return (
                <button
                  key={metodo.id}
                  type="button"
                  onClick={() => alCambiarProveedorPago(metodo.id)}
                  className={`p-4 rounded-2xl border text-left space-y-1 transition ${
                    proveedorPago === metodo.id
                      ? "border-primary bg-primary/10 ring-1 ring-primary"
                      : "border-border hover:bg-muted/50"
                  }`}
                >
                  <Icono className="h-5 w-5 text-primary" />
                  <p className="font-bold text-sm">{metodo.etiqueta}</p>
                  <p className="text-xs text-muted-foreground">{metodo.subtitulo}</p>
                </button>
              );
            })}
          </div>
        </div>

        {proveedorPago === "BANK_TRANSFER" && (
          <div className="rounded-2xl border border-border bg-muted/40 p-4 space-y-3">
            <p className="text-sm font-semibold">
              Datos para Transferencia / Deposito:
            </p>
            <p className="text-xs text-muted-foreground">
              {String(settings.bank_account_info || "Banco Pichincha • Cuenta Corriente • Hospedaje Caballerito")}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Numero de Comprobante / Referencia *</Label>
                <Input
                  required
                  value={referenciaBancaria}
                  onChange={(e) => alCambiarReferenciaBancaria(e.target.value)}
                  placeholder="Ej. 8839201"
                />
              </div>
              <div className="space-y-1">
                <Label>URL o enlace del comprobante (opcional)</Label>
                <Input
                  value={urlComprobante}
                  onChange={(e) => alCambiarUrlComprobante(e.target.value)}
                  placeholder="https://..."
                />
              </div>
            </div>
          </div>
        )}

        <p className="text-xs text-muted-foreground">
          🔒 Seguridad PCI-DSS: Nunca almacenamos numeros completos ni codigos CVV de tu tarjeta en nuestros servidores.
        </p>

        <div className="flex justify-between">
          <Button type="button" variant="outline" onClick={alVolver}>
            ← Volver
          </Button>
          <Button
            type="button"
            variant="accent"
            size="lg"
            disabled={enviando || (proveedorPago === "BANK_TRANSFER" && !referenciaBancaria)}
            onClick={alConfirmarReserva}
          >
            {enviando && <Loader2 className="h-4 w-4 animate-spin" />}
            Confirmar y Completar Reserva
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
