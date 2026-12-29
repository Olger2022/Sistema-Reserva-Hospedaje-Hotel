"use client";

import React, { useMemo } from "react";
import { GripVertical } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { traducirEstadoHabitacion } from "@/lib/estados-es";
import type {
  HabitacionAdministracion,
  ReservaAdministracion,
} from "./tipos-reservas-admin";

interface LineaTiempoReservasProps {
  habitaciones: HabitacionAdministracion[];
  reservas: ReservaAdministracion[];
  alReasignarHabitacion: (idReserva: string, idNuevaHabitacion: string) => void;
}

/**
 * Calendario visual de 10 días con soporte de arrastrar y soltar para reasignar habitaciones.
 */
export function LineaTiempoReservas({
  habitaciones,
  reservas,
  alReasignarHabitacion,
}: LineaTiempoReservasProps) {
  const diasCalendario = useMemo(() => {
    const base = new Date();
    base.setHours(0, 0, 0, 0);
    base.setDate(base.getDate() - 1);
    return Array.from({ length: 10 }).map((_, idx) => {
      const fecha = new Date(base.getTime() + idx * 86400000);
      return {
        fecha,
        iso: fecha.toISOString().split("T")[0],
        etiqueta: fecha.toLocaleDateString("es-EC", { day: "2-digit", month: "short" }),
      };
    });
  }, []);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">
          Calendario de Habitaciones (Arrastra una reserva a otra habitación para reasignar)
        </CardTitle>
      </CardHeader>
      <CardContent className="overflow-x-auto">
        <table className="w-full text-xs border-collapse min-w-[820px]">
          <thead>
            <tr className="border-b border-border text-muted-foreground">
              <th className="p-2 text-left w-44">Habitación</th>
              {diasCalendario.map((d) => (
                <th key={d.iso} className="p-2 text-center border-l border-border/50">
                  {d.etiqueta}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {habitaciones.map((habitacion) => (
              <tr
                key={habitacion.id}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const idReserva = e.dataTransfer.getData("text/plain");
                  if (idReserva) {
                    alReasignarHabitacion(idReserva, habitacion.id);
                  }
                }}
                className="border-b border-border/50 hover:bg-muted/30"
              >
                <td className="p-2.5 font-semibold">
                  <div className="flex items-center justify-between">
                    <span>#{habitacion.number}</span>
                    <Badge
                      variant={
                        habitacion.status === "AVAILABLE"
                          ? "success"
                          : habitacion.status === "OCCUPIED"
                          ? "accent"
                          : "warning"
                      }
                    >
                      {traducirEstadoHabitacion(habitacion.status)}
                    </Badge>
                  </div>
                  <p className="text-[10px] text-muted-foreground truncate max-w-[155px]">
                    {habitacion.roomType.name}
                  </p>
                </td>

                {diasCalendario.map((dia) => {
                  const finDia = new Date(dia.fecha.getTime() + 86400000);
                  const reservaCoincidente = reservas.find(
                    (r) =>
                      !["CANCELLED", "NO_SHOW"].includes(r.status) &&
                      r.rooms.some((rm) => rm.roomId === habitacion.id) &&
                      new Date(r.checkIn) < finDia &&
                      new Date(r.checkOut) > dia.fecha
                  );

                  return (
                    <td
                      key={dia.iso}
                      className="p-1 border-l border-border/40 text-center align-middle"
                    >
                      {reservaCoincidente && (
                        <div
                          draggable
                          onDragStart={(e) =>
                            e.dataTransfer.setData("text/plain", reservaCoincidente.id)
                          }
                          title={`${reservaCoincidente.code} - ${reservaCoincidente.guest.firstName} ${reservaCoincidente.guest.lastName}`}
                          className={`cursor-grab active:cursor-grabbing rounded-lg px-1.5 py-1 text-[10px] font-bold text-white flex items-center gap-1 justify-center shadow-sm ${
                            reservaCoincidente.status === "CHECKED_IN"
                              ? "bg-emerald-600"
                              : reservaCoincidente.status === "CONFIRMED"
                              ? "bg-primary"
                              : "bg-amber-600"
                          }`}
                        >
                          <GripVertical className="h-3 w-3 shrink-0 opacity-75" />
                          <span className="truncate max-w-[60px]">
                            {reservaCoincidente.guest.firstName}
                          </span>
                        </div>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </CardContent>
    </Card>
  );
}
