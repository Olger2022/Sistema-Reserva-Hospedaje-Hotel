"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Sparkles, Wrench, CheckCircle2, Plus, Search } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { coincideBusqueda } from "@/lib/utils";
import {
  traducirEstadoHabitacion,
  traducirEstadoLimpieza,
  traducirEstadoOperativo,
  traducirTipoTareaLimpieza,
} from "@/lib/estados-es";

export default function AdminHousekeepingPage() {
  const [rooms, setRooms] = useState<Array<{ id: string; number: string; status: string; cleaningStatus: string; roomType: { name: string } }>>([]);
  const [tasks, setTasks] = useState<Array<{ id: string; taskType: string; priority: string; status: string; notes: string | null; room: { number: string }; assignedTo: { name: string } | null }>>([]);
  const [tickets, setTickets] = useState<Array<{ id: string; title: string; priority: string; status: string; room: { number: string } | null }>>([]);
  const [staff, setStaff] = useState<Array<{ id: string; name: string }>>([]);

  const [taskRoomId, setTaskRoomId] = useState("");
  const [taskAssignee, setTaskAssignee] = useState("");
  const [ticketRoomId, setTicketRoomId] = useState("");
  const [ticketTitle, setTicketTitle] = useState("");
  const [busquedaHk, setBusquedaHk] = useState("");
  const [filtroLimpieza, setFiltroLimpieza] = useState("ALL");
  const [filtroEstadoTarea, setFiltroEstadoTarea] = useState("ALL");

  const habitacionesFiltradas = useMemo(
    () =>
      rooms.filter((rm) => {
        if (filtroLimpieza !== "ALL" && rm.cleaningStatus !== filtroLimpieza) return false;
        return coincideBusqueda(
          [rm.number, rm.roomType.name, traducirEstadoLimpieza(rm.cleaningStatus), traducirEstadoHabitacion(rm.status)],
          busquedaHk
        );
      }),
    [rooms, busquedaHk, filtroLimpieza]
  );

  const tareasFiltradas = useMemo(
    () =>
      tasks.filter((t) => {
        if (filtroEstadoTarea !== "ALL" && t.status !== filtroEstadoTarea) return false;
        return coincideBusqueda(
          [t.room.number, t.assignedTo?.name, t.notes, traducirTipoTareaLimpieza(t.taskType), traducirEstadoOperativo(t.status)],
          busquedaHk
        );
      }),
    [tasks, busquedaHk, filtroEstadoTarea]
  );

  const ticketsFiltrados = useMemo(
    () =>
      tickets.filter((tk) =>
        coincideBusqueda([tk.room?.number, tk.title, traducirEstadoOperativo(tk.status)], busquedaHk)
      ),
    [tickets, busquedaHk]
  );

  const applyHousekeepingData = useCallback((data: {
    rooms?: typeof rooms;
    tasks?: typeof tasks;
    tickets?: typeof tickets;
    staff?: typeof staff;
  }) => {
    setRooms(data.rooms || []);
    setTasks(data.tasks || []);
    setTickets(data.tickets || []);
    setStaff(data.staff || []);
    const firstRoomId = data.rooms?.[0]?.id;
    if (firstRoomId) {
      setTaskRoomId((prev) => prev || firstRoomId);
      setTicketRoomId((prev) => prev || firstRoomId);
    }
  }, []);

  async function load() {
    const res = await fetch("/api/admin/housekeeping");
    if (res.ok) {
      applyHousekeepingData(await res.json());
    }
  }

  useEffect(() => {
    let active = true;
    fetch("/api/admin/housekeeping")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && active) applyHousekeepingData(data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [applyHousekeepingData]);

  async function createTask(e: React.FormEvent) {
    e.preventDefault();
    await fetch("/api/admin/housekeeping", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ roomId: taskRoomId, assignedToId: taskAssignee || null, taskType: "DAILY_CLEANING" }),
    });
    load();
  }

  async function createTicket(e: React.FormEvent) {
    e.preventDefault();
    await fetch("/api/admin/housekeeping", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "TICKET", roomId: ticketRoomId, title: ticketTitle, blockRoom: true }),
    });
    setTicketTitle("");
    load();
  }

  async function updateItem(kind: "TASK" | "TICKET", id: string, status: string) {
    await fetch("/api/admin/housekeeping", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind, id, status }),
    });
    load();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold flex items-center gap-2">
            <Sparkles className="h-6 w-6 text-primary" /> Limpieza y Mantenimiento
          </h1>
          <p className="text-sm text-muted-foreground">
            Control de estado de limpieza por habitacion, tareas asignadas e incidencias tecnicas.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <div className="relative w-full sm:w-52">
            <Search className="h-4 w-4 absolute left-3 top-3 text-muted-foreground" />
            <Input
              placeholder="Buscar hab., responsable..."
              value={busquedaHk}
              onChange={(e) => setBusquedaHk(e.target.value)}
              className="pl-9"
            />
          </div>
          <Select
            value={filtroLimpieza}
            onChange={(e) => setFiltroLimpieza(e.target.value)}
            className="w-full sm:w-40"
          >
            <option value="ALL">Limpieza: Todas</option>
            <option value="CLEAN">Limpia</option>
            <option value="DIRTY">Sucia</option>
            <option value="INSPECTING">En revision</option>
          </Select>
          <Select
            value={filtroEstadoTarea}
            onChange={(e) => setFiltroEstadoTarea(e.target.value)}
            className="w-full sm:w-40"
          >
            <option value="ALL">Tareas: Todas</option>
            <option value="PENDING">Pendiente</option>
            <option value="IN_PROGRESS">En progreso</option>
            <option value="COMPLETED">Completada</option>
            <option value="VERIFIED">Verificada</option>
          </Select>
        </div>
      </div>

      {/* Room Cleaning Matrix */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {habitacionesFiltradas.map((rm) => (
          <Card key={rm.id} className="p-4 space-y-2">
            <div className="flex justify-between items-center">
              <span className="font-extrabold">Hab. #{rm.number}</span>
              <Badge variant={rm.cleaningStatus === "CLEAN" ? "success" : "warning"}>
                {traducirEstadoLimpieza(rm.cleaningStatus)}
              </Badge>
            </div>
            <p className="text-[11px] text-muted-foreground truncate">{rm.roomType.name}</p>
            <p className="text-[11px] font-medium">Estado: {traducirEstadoHabitacion(rm.status)}</p>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Tareas de Limpieza</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={createTask} className="flex gap-2">
              <Select value={taskRoomId} onChange={(e) => setTaskRoomId(e.target.value)}>
                {rooms.map((r) => (
                  <option key={r.id} value={r.id}>Hab. #{r.number}</option>
                ))}
              </Select>
              <Select value={taskAssignee} onChange={(e) => setTaskAssignee(e.target.value)}>
                <option value="">Sin asignar</option>
                {staff.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </Select>
              <Button type="submit" size="sm">
                <Plus className="h-4 w-4" /> Asignar
              </Button>
            </form>

            <div className="space-y-2 text-xs">
              {tareasFiltradas.map((t) => (
                <div key={t.id} className="flex items-center justify-between border-b border-border/50 pb-2">
                  <div>
                    <p className="font-bold">
                      Hab. #{t.room.number} • {traducirTipoTareaLimpieza(t.taskType)}
                    </p>
                    <p className="text-muted-foreground">
                      {t.assignedTo?.name || "Por asignar"} {t.notes ? `— ${t.notes}` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={t.status === "COMPLETED" || t.status === "VERIFIED" ? "success" : "warning"}>
                      {traducirEstadoOperativo(t.status)}
                    </Badge>
                    {t.status !== "VERIFIED" && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => updateItem("TASK", t.id, "VERIFIED")}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" /> Lista
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Wrench className="h-4 w-4 text-accent" /> Tickets de Mantenimiento
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={createTicket} className="flex gap-2">
              <Select value={ticketRoomId} onChange={(e) => setTicketRoomId(e.target.value)} className="w-32">
                {rooms.map((r) => (
                  <option key={r.id} value={r.id}>Hab. #{r.number}</option>
                ))}
              </Select>
              <Input
                required
                placeholder="Descripcion incidencia (bloquea hab.)"
                value={ticketTitle}
                onChange={(e) => setTicketTitle(e.target.value)}
              />
              <Button type="submit" size="sm" variant="destructive">Reportar</Button>
            </form>

            <div className="space-y-2 text-xs">
              {ticketsFiltrados.map((tk) => (
                <div key={tk.id} className="flex items-center justify-between border-b border-border/50 pb-2">
                  <div>
                    <p className="font-bold">
                      {tk.room ? `Hab. #${tk.room.number} • ` : ""}
                      {tk.title}
                    </p>
                    <Badge variant={tk.status === "RESOLVED" ? "success" : "destructive"}>
                      {traducirEstadoOperativo(tk.status)}
                    </Badge>
                  </div>
                  {tk.status !== "RESOLVED" && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => updateItem("TICKET", tk.id, "RESOLVED")}
                    >
                      Resolver
                    </Button>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
