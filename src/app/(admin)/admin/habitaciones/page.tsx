"use client";

import React, { useEffect, useMemo, useState } from "react";
import { BedDouble, Wrench, CheckCircle2, CalendarSync, Copy, Plus, Search } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { coincideBusqueda, formatCurrency } from "@/lib/utils";
import { traducirCanalReserva, traducirEstadoHabitacion } from "@/lib/estados-es";

interface RoomRow {
  id: string;
  number: string;
  floor: number;
  status: string;
  cleaningStatus: string;
  icalExportToken: string;
  roomType: { id: string; name: string; basePrice: number };
}

interface RoomTypeRow {
  id: string;
  name: string;
  basePrice: number;
  weekendPrice: number | null;
  maxGuests: number;
  bedConfig: string;
}

export default function AdminRoomsPage() {
  const [rooms, setRooms] = useState<RoomRow[]>([]);
  const [roomTypes, setRoomTypes] = useState<RoomTypeRow[]>([]);
  const [icalFeeds, setIcalFeeds] = useState<Array<{ id: string; name: string; source: string; lastStatus: string | null; room: { number: string } }>>([]);
  const [newRoomNum, setNewRoomNum] = useState("");
  const [newRoomTypeId, setNewRoomTypeId] = useState("");
  const [icalImportUrl, setIcalImportUrl] = useState("");
  const [icalRoomId, setIcalRoomId] = useState("");
  const [icalSource, setIcalSource] = useState("BOOKING");
  const [msg, setMsg] = useState<string | null>(null);
  const [busquedaHab, setBusquedaHab] = useState("");
  const [filtroTipoHab, setFiltroTipoHab] = useState("ALL");
  const [filtroEstadoHab, setFiltroEstadoHab] = useState("ALL");

  const habitacionesFiltradas = useMemo(
    () =>
      rooms.filter((rm) => {
        if (filtroTipoHab !== "ALL" && rm.roomType.id !== filtroTipoHab) return false;
        if (filtroEstadoHab !== "ALL" && rm.status !== filtroEstadoHab) return false;
        return coincideBusqueda(
          [rm.number, rm.roomType.name, traducirEstadoHabitacion(rm.status)],
          busquedaHab
        );
      }),
    [rooms, busquedaHab, filtroTipoHab, filtroEstadoHab]
  );

  function applyRoomsData(data: {
    rooms?: RoomRow[];
    roomTypes?: RoomTypeRow[];
    icalFeeds?: Array<{ id: string; name: string; source: string; lastStatus: string | null; room: { number: string } }>;
  }) {
    setRooms(data.rooms || []);
    setRoomTypes(data.roomTypes || []);
    setIcalFeeds(data.icalFeeds || []);
    const firstTypeId = data.roomTypes?.[0]?.id;
    const firstRoomId = data.rooms?.[0]?.id;
    if (firstTypeId) setNewRoomTypeId((prev) => prev || firstTypeId);
    if (firstRoomId) setIcalRoomId((prev) => prev || firstRoomId);
  }

  async function load() {
    const res = await fetch("/api/admin/rooms");
    if (res.ok) {
      applyRoomsData(await res.json());
    }
  }

  useEffect(() => {
    let active = true;
    fetch("/api/admin/rooms")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && active) applyRoomsData(data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  async function changeStatus(roomId: string, status: string) {
    await fetch("/api/admin/rooms", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ roomId, status }),
    });
    setMsg("Estado de habitacion actualizado");
    load();
  }

  async function createRoom(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/rooms", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ number: newRoomNum, roomTypeId: newRoomTypeId, floor: 1 }),
    });
    if (res.ok) {
      setNewRoomNum("");
      setMsg("Habitacion agregada");
      load();
    }
  }

  async function importIcal(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/rooms", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "ICAL_IMPORT",
        roomId: icalRoomId,
        source: icalSource,
        name: `${icalSource} Sync`,
        importUrl: icalImportUrl,
      }),
    });
    if (res.ok) {
      setIcalImportUrl("");
      setMsg("Feed iCal registrado y sincronizado");
      load();
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold">Habitaciones, Tipos y Sincronizacion iCal</h1>
        <p className="text-sm text-muted-foreground">
          Control de inventario fisico, bloqueo por mantenimiento y conexion iCal con Booking/Airbnb.
        </p>
      </div>

      {msg && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-700 dark:text-emerald-300">
          {msg}
        </div>
      )}

      {/* Room Types */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {roomTypes.map((rt) => (
          <Card key={rt.id} className="p-4 space-y-2">
            <h3 className="font-bold text-sm">{rt.name}</h3>
            <p className="text-xs text-muted-foreground">{rt.bedConfig} • Max {rt.maxGuests} huespedes</p>
            <p className="text-lg font-extrabold text-primary">
              {formatCurrency(rt.basePrice)}
              {rt.weekendPrice && (
                <span className="text-xs font-normal text-muted-foreground">
                  {" "} / FDS {formatCurrency(rt.weekendPrice)}
                </span>
              )}
            </p>
          </Card>
        ))}
      </div>

      {/* Physical Rooms */}
      <Card>
        <CardHeader className="space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <CardTitle className="text-base flex items-center gap-2">
              <BedDouble className="h-5 w-5 text-primary" /> Habitaciones Fisicas ({habitacionesFiltradas.length} de {rooms.length})
            </CardTitle>
            <form onSubmit={createRoom} className="flex gap-2">
              <Input
                required
                placeholder="Nro. (ej. 303)"
                value={newRoomNum}
                onChange={(e) => setNewRoomNum(e.target.value)}
                className="w-28"
              />
              <Select value={newRoomTypeId} onChange={(e) => setNewRoomTypeId(e.target.value)} className="w-44">
                {roomTypes.map((rt) => (
                  <option key={rt.id} value={rt.id}>{rt.name}</option>
                ))}
              </Select>
              <Button type="submit" size="sm">
                <Plus className="h-4 w-4" /> Crear
              </Button>
            </form>
          </div>
          <div className="flex flex-wrap gap-2">
            <div className="relative w-full sm:w-56">
              <Search className="h-4 w-4 absolute left-3 top-3 text-muted-foreground" />
              <Input
                placeholder="Buscar numero o tipo..."
                value={busquedaHab}
                onChange={(e) => setBusquedaHab(e.target.value)}
                className="pl-9"
              />
            </div>
            <Select
              value={filtroTipoHab}
              onChange={(e) => setFiltroTipoHab(e.target.value)}
              className="w-full sm:w-52"
            >
              <option value="ALL">Todos los tipos</option>
              {roomTypes.map((rt) => (
                <option key={rt.id} value={rt.id}>{rt.name}</option>
              ))}
            </Select>
            <Select
              value={filtroEstadoHab}
              onChange={(e) => setFiltroEstadoHab(e.target.value)}
              className="w-full sm:w-44"
            >
              <option value="ALL">Todos los estados</option>
              <option value="AVAILABLE">Disponible</option>
              <option value="OCCUPIED">Ocupada</option>
              <option value="CLEANING">En limpieza</option>
              <option value="MAINTENANCE">Mantenimiento</option>
              <option value="BLOCKED">Bloqueada</option>
            </Select>
          </div>
        </CardHeader>
        <CardContent className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {habitacionesFiltradas.map((rm) => (
            <div key={rm.id} className="rounded-2xl border border-border p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-lg font-extrabold">Hab. #{rm.number}</span>
                  <p className="text-xs text-muted-foreground">{rm.roomType.name}</p>
                </div>
                <Badge
                  variant={
                    rm.status === "AVAILABLE"
                      ? "success"
                      : rm.status === "MAINTENANCE" || rm.status === "BLOCKED"
                      ? "destructive"
                      : "warning"
                  }
                >
                  {traducirEstadoHabitacion(rm.status)}
                </Badge>
              </div>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => changeStatus(rm.id, "AVAILABLE")}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" /> Disponible
                </Button>
                <Button
                  size="sm"
                  variant="destructive"
                  onClick={() => changeStatus(rm.id, "MAINTENANCE")}
                >
                  <Wrench className="h-3.5 w-3.5" /> Bloquear
                </Button>
              </div>
              <div className="pt-2 border-t border-border/60 flex items-center justify-between text-[11px] text-muted-foreground">
                <span>Exportar iCal (.ics)</span>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(
                      `${window.location.origin}/api/ical/${rm.icalExportToken}.ics`
                    );
                    setMsg(`Enlace iCal copiado para Hab. #${rm.number}`);
                  }}
                  className="inline-flex items-center gap-1 text-primary font-semibold hover:underline"
                >
                  <Copy className="h-3 w-3" /> Copiar URL
                </button>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* iCal Import */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <CalendarSync className="h-5 w-5 text-primary" /> Importar Calendario Externo (Booking.com / Airbnb)
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <form onSubmit={importIcal} className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
            <div>
              <Label className="text-xs">Habitacion</Label>
              <Select value={icalRoomId} onChange={(e) => setIcalRoomId(e.target.value)}>
                {rooms.map((r) => (
                  <option key={r.id} value={r.id}>Hab. #{r.number}</option>
                ))}
              </Select>
            </div>
            <div>
              <Label className="text-xs">Canal</Label>
              <Select value={icalSource} onChange={(e) => setIcalSource(e.target.value)}>
                <option value="BOOKING">Booking.com</option>
                <option value="AIRBNB">Airbnb</option>
                <option value="OTHER">Otro iCal</option>
              </Select>
            </div>
            <div>
              <Label className="text-xs">URL Feed .ics</Label>
              <Input
                required
                placeholder="https://admin.booking.com/...ics"
                value={icalImportUrl}
                onChange={(e) => setIcalImportUrl(e.target.value)}
              />
            </div>
            <Button type="submit">Vincular & Sincronizar</Button>
          </form>

          {icalFeeds.length > 0 && (
            <div className="space-y-2 text-xs">
              {icalFeeds.map((f) => (
                <div key={f.id} className="flex justify-between border-b border-border/50 pb-2">
                  <span>
                    <strong>Hab. #{f.room.number}</strong> • {traducirCanalReserva(f.source)} ({f.name})
                  </span>
                  <span className="text-muted-foreground">{f.lastStatus || "Pendiente"}</span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
