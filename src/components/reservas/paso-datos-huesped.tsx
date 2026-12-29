"use client";

import React from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { AcompananteReserva, TipoDocumentoHuesped } from "./tipos-reserva";

interface PasoDatosHuespedProps {
  nombres: string;
  alCambiarNombres: (valor: string) => void;
  apellidos: string;
  alCambiarApellidos: (valor: string) => void;
  correo: string;
  alCambiarCorreo: (valor: string) => void;
  telefono: string;
  alCambiarTelefono: (valor: string) => void;
  tipoDocumento: TipoDocumentoHuesped;
  alCambiarTipoDocumento: (valor: TipoDocumentoHuesped) => void;
  numeroDocumento: string;
  alCambiarNumeroDocumento: (valor: string) => void;
  ciudad: string;
  alCambiarCiudad: (valor: string) => void;
  pais: string;
  alCambiarPais: (valor: string) => void;
  acompanantes: AcompananteReserva[];
  alCambiarAcompanantes: (lista: AcompananteReserva[]) => void;
  solicitudesEspeciales: string;
  alCambiarSolicitudesEspeciales: (valor: string) => void;
  alVolver: () => void;
  alContinuar: () => void;
}

/**
 * Paso 2 del asistente: formulario del huesped principal, acompañantes y solicitudes especiales.
 */
export function PasoDatosHuesped({
  nombres,
  alCambiarNombres,
  apellidos,
  alCambiarApellidos,
  correo,
  alCambiarCorreo,
  telefono,
  alCambiarTelefono,
  tipoDocumento,
  alCambiarTipoDocumento,
  numeroDocumento,
  alCambiarNumeroDocumento,
  ciudad,
  alCambiarCiudad,
  pais,
  alCambiarPais,
  acompanantes,
  alCambiarAcompanantes,
  solicitudesEspeciales,
  alCambiarSolicitudesEspeciales,
  alVolver,
  alContinuar,
}: PasoDatosHuespedProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Datos del Huesped Principal y Acompañantes</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label>Nombres *</Label>
            <Input required value={nombres} onChange={(e) => alCambiarNombres(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>Apellidos *</Label>
            <Input required value={apellidos} onChange={(e) => alCambiarApellidos(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>Correo electronico *</Label>
            <Input type="email" required value={correo} onChange={(e) => alCambiarCorreo(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>Telefono / WhatsApp *</Label>
            <Input
              required
              value={telefono}
              onChange={(e) => alCambiarTelefono(e.target.value)}
              placeholder="+593991234567"
            />
          </div>
          <div className="space-y-1.5">
            <Label>Tipo de Documento</Label>
            <Select
              value={tipoDocumento}
              onChange={(e) => alCambiarTipoDocumento(e.target.value as TipoDocumentoHuesped)}
            >
              <option value="CEDULA">Cedula de Identidad</option>
              <option value="PASAPORTE">Pasaporte</option>
              <option value="RUC">RUC (para factura empresarial)</option>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Numero de Documento *</Label>
            <Input
              required
              value={numeroDocumento}
              onChange={(e) => alCambiarNumeroDocumento(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Ciudad de origen</Label>
            <Input
              value={ciudad}
              onChange={(e) => alCambiarCiudad(e.target.value)}
              placeholder="Ej. Cuenca / Quito"
            />
          </div>
          <div className="space-y-1.5">
            <Label>Pais</Label>
            <Input value={pais} onChange={(e) => alCambiarPais(e.target.value)} />
          </div>
        </div>

        <div className="space-y-3 border-t border-border pt-4">
          <div className="flex items-center justify-between">
            <h4 className="font-semibold text-sm">Acompañantes (opcional)</h4>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() =>
                alCambiarAcompanantes([
                  ...acompanantes,
                  { fullName: "", documentType: "CEDULA", documentNumber: "", isChild: false },
                ])
              }
            >
              <Plus className="h-4 w-4" /> Agregar Acompañante
            </Button>
          </div>
          {acompanantes.map((comp, idx) => (
            <div
              key={idx}
              className="grid grid-cols-1 sm:grid-cols-4 gap-2 items-center rounded-xl border border-border p-3"
            >
              <Input
                placeholder="Nombre completo"
                value={comp.fullName}
                onChange={(e) => {
                  const siguiente = [...acompanantes];
                  siguiente[idx] = { ...comp, fullName: e.target.value };
                  alCambiarAcompanantes(siguiente);
                }}
              />
              <Select
                value={comp.documentType}
                onChange={(e) => {
                  const siguiente = [...acompanantes];
                  siguiente[idx] = { ...comp, documentType: e.target.value };
                  alCambiarAcompanantes(siguiente);
                }}
              >
                <option value="CEDULA">Cedula</option>
                <option value="PASAPORTE">Pasaporte</option>
              </Select>
              <Input
                placeholder="Nro. documento"
                value={comp.documentNumber}
                onChange={(e) => {
                  const siguiente = [...acompanantes];
                  siguiente[idx] = { ...comp, documentNumber: e.target.value };
                  alCambiarAcompanantes(siguiente);
                }}
              />
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={comp.isChild}
                    onChange={(e) => {
                      const siguiente = [...acompanantes];
                      siguiente[idx] = { ...comp, isChild: e.target.checked };
                      alCambiarAcompanantes(siguiente);
                    }}
                  />
                  Menor
                </label>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  onClick={() =>
                    alCambiarAcompanantes(acompanantes.filter((_, i) => i !== idx))
                  }
                >
                  <Trash2 className="h-4 w-4 text-red-500" />
                </Button>
              </div>
            </div>
          ))}
        </div>

        <div className="space-y-1.5">
          <Label>Solicitudes especiales (hora de llegada, alergias, cama extra)</Label>
          <Textarea
            value={solicitudesEspeciales}
            onChange={(e) => alCambiarSolicitudesEspeciales(e.target.value)}
            placeholder="Ej. Llegaremos desde Macas a las 16:00, habitacion en planta baja si es posible."
          />
        </div>

        <div className="flex justify-between">
          <Button type="button" variant="outline" onClick={alVolver}>
            ← Volver
          </Button>
          <Button
            type="button"
            disabled={!nombres || !correo || !numeroDocumento}
            onClick={alContinuar}
          >
            Continuar a Extras →
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
