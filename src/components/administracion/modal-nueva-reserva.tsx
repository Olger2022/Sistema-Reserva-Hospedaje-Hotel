"use client";

import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/input";
import type {
  DatosNuevaReservaRecepcion,
  TipoHabitacionAdministracion,
} from "./tipos-reservas-admin";

interface ModalNuevaReservaProps {
  tiposHabitacion: TipoHabitacionAdministracion[];
  datosFormulario: DatosNuevaReservaRecepcion;
  alCambiarFormulario: (datos: DatosNuevaReservaRecepcion) => void;
  alEnviar: (e: React.FormEvent) => void;
  alCancelar: () => void;
}

/**
 * Formulario rapido para registrar reservas presenciales, telefonicas o por WhatsApp desde recepcion.
 */
export function ModalNuevaReserva({
  tiposHabitacion,
  datosFormulario,
  alCambiarFormulario,
  alEnviar,
  alCancelar,
}: ModalNuevaReservaProps) {
  return (
    <Card className="border-primary/40">
      <CardHeader>
        <CardTitle className="text-base">
          Registrar Reserva Presencial o Telefonica
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={alEnviar} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <Label className="text-xs">Tipo de Habitacion</Label>
            <Select
              value={datosFormulario.roomTypeId}
              onChange={(e) =>
                alCambiarFormulario({ ...datosFormulario, roomTypeId: e.target.value })
              }
            >
              {tiposHabitacion.map((rt) => (
                <option key={rt.id} value={rt.id}>
                  {rt.name} (${rt.basePrice})
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label className="text-xs">Llegada (Check-in)</Label>
            <Input
              type="date"
              value={datosFormulario.checkIn}
              onChange={(e) =>
                alCambiarFormulario({ ...datosFormulario, checkIn: e.target.value })
              }
            />
          </div>
          <div>
            <Label className="text-xs">Salida (Check-out)</Label>
            <Input
              type="date"
              value={datosFormulario.checkOut}
              onChange={(e) =>
                alCambiarFormulario({ ...datosFormulario, checkOut: e.target.value })
              }
            />
          </div>
          <Input
            required
            placeholder="Nombre *"
            value={datosFormulario.firstName}
            onChange={(e) =>
              alCambiarFormulario({ ...datosFormulario, firstName: e.target.value })
            }
          />
          <Input
            required
            placeholder="Apellido *"
            value={datosFormulario.lastName}
            onChange={(e) =>
              alCambiarFormulario({ ...datosFormulario, lastName: e.target.value })
            }
          />
          <Input
            required
            type="email"
            placeholder="Correo *"
            value={datosFormulario.email}
            onChange={(e) =>
              alCambiarFormulario({ ...datosFormulario, email: e.target.value })
            }
          />
          <Input
            placeholder="Telefono"
            value={datosFormulario.phone}
            onChange={(e) =>
              alCambiarFormulario({ ...datosFormulario, phone: e.target.value })
            }
          />
          <Input
            placeholder="Cedula / Pasaporte"
            value={datosFormulario.documentNumber}
            onChange={(e) =>
              alCambiarFormulario({ ...datosFormulario, documentNumber: e.target.value })
            }
          />
          <Select
            value={datosFormulario.source}
            onChange={(e) =>
              alCambiarFormulario({ ...datosFormulario, source: e.target.value })
            }
          >
            <option value="RECEPTION">Presencial (Recepcion)</option>
            <option value="PHONE">Telefonica</option>
            <option value="WHATSAPP">WhatsApp</option>
          </Select>
          <div className="sm:col-span-3 flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={alCancelar}>
              Cancelar
            </Button>
            <Button type="submit">Confirmar Reserva</Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
