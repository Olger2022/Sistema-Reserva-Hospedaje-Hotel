"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Plus, CalendarRange } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ModalNuevaReserva } from "@/components/administracion/modal-nueva-reserva";
import { LineaTiempoReservas } from "@/components/administracion/linea-tiempo-reservas";
import { TablaReservas } from "@/components/administracion/tabla-reservas";
import type {
  DatosNuevaReservaRecepcion,
  HabitacionAdministracion,
  ReservaAdministracion,
  TipoHabitacionAdministracion,
} from "@/components/administracion/tipos-reservas-admin";

function obtenerFechaIsoConOffset(diasOffset: number) {
  const fecha = new Date();
  fecha.setDate(fecha.getDate() + diasOffset);
  return fecha.toISOString().split("T")[0];
}

export default function PaginaReservasAdministracion() {
  const [reservas, setReservas] = useState<ReservaAdministracion[]>([]);
  const [habitaciones, setHabitaciones] = useState<HabitacionAdministracion[]>([]);
  const [tiposHabitacion, setTiposHabitacion] = useState<TipoHabitacionAdministracion[]>([]);
  const [filtroGlobal, setFiltroGlobal] = useState("");
  const [filtroEstado, setFiltroEstado] = useState("ALL");
  const [modoVista, setModoVista] = useState<"TABLA" | "CALENDARIO">("CALENDARIO");
  const [mostrarNuevaReserva, setMostrarNuevaReserva] = useState(false);
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [nuevaReserva, setNuevaReserva] = useState<DatosNuevaReservaRecepcion>(() => ({
    roomTypeId: "",
    checkIn: obtenerFechaIsoConOffset(0),
    checkOut: obtenerFechaIsoConOffset(2),
    adults: 2,
    source: "RECEPTION",
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    documentNumber: "",
  }));

  const aplicarDatosReservas = useCallback(
    (data: {
      reservations?: ReservaAdministracion[];
      rooms?: HabitacionAdministracion[];
      roomTypes?: TipoHabitacionAdministracion[];
    }) => {
      setReservas(data.reservations || []);
      setHabitaciones(data.rooms || []);
      setTiposHabitacion(data.roomTypes || []);
      const primerTipoId = data.roomTypes?.[0]?.id;
      if (primerTipoId) {
        setNuevaReserva((prev) => (prev.roomTypeId ? prev : { ...prev, roomTypeId: primerTipoId }));
      }
    },
    []
  );

  const cargarDatos = useCallback(async () => {
    const params = new URLSearchParams();
    if (filtroEstado !== "ALL") params.set("status", filtroEstado);
    const res = await fetch(`/api/admin/reservations?${params.toString()}`);
    if (res.ok) {
      aplicarDatosReservas(await res.json());
    }
  }, [filtroEstado, aplicarDatosReservas]);

  useEffect(() => {
    let activo = true;
    const params = new URLSearchParams();
    if (filtroEstado !== "ALL") params.set("status", filtroEstado);
    fetch(`/api/admin/reservations?${params.toString()}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && activo) aplicarDatosReservas(data);
      })
      .catch(() => {});
    return () => {
      activo = false;
    };
  }, [filtroEstado, aplicarDatosReservas]);

  const actualizarReserva = useCallback(
    async (reservationId: string, payload: Record<string, unknown>) => {
      setMensaje(null);
      setError(null);
      const res = await fetch("/api/admin/reservations", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reservationId, ...payload }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Error al actualizar");
      } else {
        setMensaje(data.message || "Reserva actualizada");
        await cargarDatos();
      }
    },
    [cargarDatos]
  );

  async function crearReservaRecepcion(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const res = await fetch("/api/admin/reservations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        roomTypeId: nuevaReserva.roomTypeId,
        roomsCount: 1,
        checkIn: nuevaReserva.checkIn,
        checkOut: nuevaReserva.checkOut,
        adults: Number(nuevaReserva.adults),
        children: 0,
        source: nuevaReserva.source,
        guest: {
          firstName: nuevaReserva.firstName,
          lastName: nuevaReserva.lastName,
          email: nuevaReserva.email,
          phone: nuevaReserva.phone,
          documentType: "CEDULA",
          documentNumber: nuevaReserva.documentNumber,
        },
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Error al crear reserva");
    } else {
      setMensaje(`Reserva presencial ${data.reservation.code} creada`);
      setMostrarNuevaReserva(false);
      await cargarDatos();
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold">Reservas, Recepción y Calendario</h1>
          <p className="text-sm text-muted-foreground">
            Control digital de entradas y salidas, reservas presenciales o telefónicas y reasignación de habitaciones.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant={modoVista === "CALENDARIO" ? "default" : "outline"}
            size="sm"
            onClick={() => setModoVista("CALENDARIO")}
          >
            <CalendarRange className="h-4 w-4" /> Calendario de Habitaciones
          </Button>
          <Button
            variant={modoVista === "TABLA" ? "default" : "outline"}
            size="sm"
            onClick={() => setModoVista("TABLA")}
          >
            Listado de Reservas
          </Button>
          <Button
            variant="accent"
            size="sm"
            onClick={() => setMostrarNuevaReserva(!mostrarNuevaReserva)}
          >
            <Plus className="h-4 w-4" /> Nueva Reserva Recepción
          </Button>
        </div>
      </div>

      {mensaje && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-700 dark:text-emerald-300">
          {mensaje}
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-600">
          {error}
        </div>
      )}

      {mostrarNuevaReserva && (
        <ModalNuevaReserva
          tiposHabitacion={tiposHabitacion}
          datosFormulario={nuevaReserva}
          alCambiarFormulario={setNuevaReserva}
          alEnviar={crearReservaRecepcion}
          alCancelar={() => setMostrarNuevaReserva(false)}
        />
      )}

      {modoVista === "CALENDARIO" && (
        <LineaTiempoReservas
          habitaciones={habitaciones}
          reservas={reservas}
          alReasignarHabitacion={(idReserva, idHabitacion) =>
            actualizarReserva(idReserva, { reassignRoomId: idHabitacion })
          }
        />
      )}

      <TablaReservas
        reservas={reservas}
        filtroGlobal={filtroGlobal}
        alCambiarFiltroGlobal={setFiltroGlobal}
        filtroEstado={filtroEstado}
        alCambiarFiltroEstado={setFiltroEstado}
        alActualizarReserva={actualizarReserva}
      />
    </div>
  );
}
