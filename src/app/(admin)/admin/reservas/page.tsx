"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  useReactTable,
  getCoreRowModel,
  getFilteredRowModel,
  flexRender,
  type ColumnDef,
} from "@tanstack/react-table";
import {
  Plus,
  Search,
  LogIn,
  LogOut,
  XCircle,
  CalendarRange,
  GripVertical,
  FileDown,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { formatCurrency, formatDateEC } from "@/lib/utils";

interface ReservationItem {
  id: string;
  code: string;
  status: string;
  source: string;
  checkIn: string;
  checkOut: string;
  nights: number;
  totalAmount: number;
  paidAmount: number;
  earlyCheckIn: boolean;
  lateCheckOut: boolean;
  guest: { firstName: string; lastName: string; email: string; phone: string | null };
  rooms: Array<{
    roomId: string;
    room: { id: string; number: string };
    roomType: { name: string };
  }>;
}

interface RoomItem {
  id: string;
  number: string;
  status: string;
  roomType: { id: string; name: string };
}

interface RoomTypeItem {
  id: string;
  name: string;
  basePrice: number;
}

export default function AdminReservationsPage() {
  const [reservations, setReservations] = useState<ReservationItem[]>([]);
  const [rooms, setRooms] = useState<RoomItem[]>([]);
  const [roomTypes, setRoomTypes] = useState<RoomTypeItem[]>([]);
  const [globalFilter, setGlobalFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [viewMode, setViewMode] = useState<"TABLE" | "TIMELINE">("TIMELINE");
  const [showNewModal, setShowNewModal] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  // Reception new booking form
  const [newBooking, setNewBooking] = useState({
    roomTypeId: "",
    checkIn: new Date().toISOString().split("T")[0],
    checkOut: new Date(Date.now() + 86400000 * 2).toISOString().split("T")[0],
    adults: 2,
    source: "RECEPTION",
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    documentNumber: "",
  });

  const loadData = useCallback(async () => {
    const params = new URLSearchParams();
    if (statusFilter !== "ALL") params.set("status", statusFilter);
    const res = await fetch(`/api/admin/reservations?${params.toString()}`);
    if (res.ok) {
      const data = await res.json();
      setReservations(data.reservations || []);
      setRooms(data.rooms || []);
      setRoomTypes(data.roomTypes || []);
      if (!newBooking.roomTypeId && data.roomTypes?.[0]?.id) {
        setNewBooking((prev) => ({ ...prev, roomTypeId: data.roomTypes[0].id }));
      }
    }
  }, [statusFilter, newBooking.roomTypeId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function updateReservation(
    reservationId: string,
    payload: Record<string, unknown>
  ) {
    setMsg(null);
    setErr(null);
    const res = await fetch("/api/admin/reservations", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reservationId, ...payload }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErr(data.error || "Error al actualizar");
    } else {
      setMsg(data.message || "Reserva actualizada");
      await loadData();
    }
  }

  async function handleCreateReceptionBooking(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    const res = await fetch("/api/admin/reservations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        roomTypeId: newBooking.roomTypeId,
        roomsCount: 1,
        checkIn: newBooking.checkIn,
        checkOut: newBooking.checkOut,
        adults: Number(newBooking.adults),
        children: 0,
        source: newBooking.source,
        guest: {
          firstName: newBooking.firstName,
          lastName: newBooking.lastName,
          email: newBooking.email,
          phone: newBooking.phone,
          documentType: "CEDULA",
          documentNumber: newBooking.documentNumber,
        },
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErr(data.error || "Error al crear reserva");
    } else {
      setMsg(`Reserva presencial ${data.reservation.code} creada`);
      setShowNewModal(false);
      await loadData();
    }
  }

  const columns = useMemo<ColumnDef<ReservationItem>[]>(
    () => [
      {
        accessorKey: "code",
        header: "Código",
        cell: ({ row }) => (
          <div>
            <span className="font-mono font-bold text-primary">{row.original.code}</span>
            <p className="text-[11px] text-muted-foreground">{row.original.source}</p>
          </div>
        ),
      },
      {
        id: "guestName",
        header: "Huésped",
        accessorFn: (r) => `${r.guest.firstName} ${r.guest.lastName} ${r.guest.email}`,
        cell: ({ row }) => (
          <div>
            <p className="font-semibold">
              {row.original.guest.firstName} {row.original.guest.lastName}
            </p>
            <p className="text-xs text-muted-foreground">{row.original.guest.email}</p>
          </div>
        ),
      },
      {
        id: "room",
        header: "Habitación",
        cell: ({ row }) => (
          <div className="text-xs">
            {row.original.rooms.map((rm) => (
              <div key={rm.roomId}>
                <strong>#{rm.room.number}</strong> • {rm.roomType.name}
              </div>
            ))}
          </div>
        ),
      },
      {
        id: "dates",
        header: "Estadía",
        cell: ({ row }) => (
          <div className="text-xs">
            {formatDateEC(row.original.checkIn)} → {formatDateEC(row.original.checkOut)}
            <p className="text-muted-foreground">{row.original.nights} noches</p>
          </div>
        ),
      },
      {
        accessorKey: "status",
        header: "Estado",
        cell: ({ row }) => (
          <Badge
            variant={
              row.original.status === "CHECKED_IN" || row.original.status === "CONFIRMED"
                ? "success"
                : row.original.status === "CANCELLED"
                ? "destructive"
                : "warning"
            }
          >
            {row.original.status}
          </Badge>
        ),
      },
      {
        id: "total",
        header: "Pagado / Total",
        cell: ({ row }) => (
          <div className="text-xs font-semibold">
            {formatCurrency(row.original.paidAmount)} / {formatCurrency(row.original.totalAmount)}
          </div>
        ),
      },
      {
        id: "actions",
        header: "Operación",
        cell: ({ row }) => {
          const r = row.original;
          return (
            <div className="flex flex-wrap gap-1.5">
              {(r.status === "CONFIRMED" || r.status === "PENDING") && (
                <Button
                  size="sm"
                  variant="default"
                  onClick={() => updateReservation(r.id, { status: "CHECKED_IN" })}
                >
                  <LogIn className="h-3.5 w-3.5" /> Check-in
                </Button>
              )}
              {r.status === "CHECKED_IN" && (
                <Button
                  size="sm"
                  variant="accent"
                  onClick={() => updateReservation(r.id, { status: "CHECKED_OUT" })}
                >
                  <LogOut className="h-3.5 w-3.5" /> Check-out
                </Button>
              )}
              {!["CANCELLED", "CHECKED_OUT"].includes(r.status) && (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => updateReservation(r.id, { status: "CANCELLED" })}
                >
                  <XCircle className="h-3.5 w-3.5 text-red-500" />
                </Button>
              )}
              <a href={`/api/reservations/${r.code}/pdf`}>
                <Button size="sm" variant="outline">
                  <FileDown className="h-3.5 w-3.5" />
                </Button>
              </a>
            </div>
          );
        },
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const table = useReactTable({
    data: reservations,
    columns,
    state: { globalFilter },
    onGlobalFilterChange: setGlobalFilter,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
  });

  // 10-day timeline window starting yesterday
  const timelineDays = useMemo(() => {
    const base = new Date();
    base.setHours(0, 0, 0, 0);
    base.setDate(base.getDate() - 1);
    return Array.from({ length: 10 }).map((_, idx) => {
      const d = new Date(base.getTime() + idx * 86400000);
      return {
        date: d,
        iso: d.toISOString().split("T")[0],
        label: d.toLocaleDateString("es-EC", { day: "2-digit", month: "short" }),
      };
    });
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold">Reservas, Recepción y Timeline</h1>
          <p className="text-sm text-muted-foreground">
            Check-in/Check-out digital, reservas telefónicas/presenciales y calendario drag & drop.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant={viewMode === "TIMELINE" ? "default" : "outline"}
            size="sm"
            onClick={() => setViewMode("TIMELINE")}
          >
            <CalendarRange className="h-4 w-4" /> Timeline Drag & Drop
          </Button>
          <Button
            variant={viewMode === "TABLE" ? "default" : "outline"}
            size="sm"
            onClick={() => setViewMode("TABLE")}
          >
            Listado TanStack
          </Button>
          <Button variant="accent" size="sm" onClick={() => setShowNewModal(!showNewModal)}>
            <Plus className="h-4 w-4" /> Nueva Reserva Recepción
          </Button>
        </div>
      </div>

      {msg && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-700 dark:text-emerald-300">
          {msg}
        </div>
      )}
      {err && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-600">
          {err}
        </div>
      )}

      {showNewModal && (
        <Card className="border-primary/40">
          <CardHeader>
            <CardTitle className="text-base">Registrar Reserva Presencial o Telefónica</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreateReceptionBooking} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <Label className="text-xs">Tipo de Habitación</Label>
                <Select
                  value={newBooking.roomTypeId}
                  onChange={(e) => setNewBooking({ ...newBooking, roomTypeId: e.target.value })}
                >
                  {roomTypes.map((rt) => (
                    <option key={rt.id} value={rt.id}>{rt.name} (${rt.basePrice})</option>
                  ))}
                </Select>
              </div>
              <div>
                <Label className="text-xs">Check-in</Label>
                <Input
                  type="date"
                  value={newBooking.checkIn}
                  onChange={(e) => setNewBooking({ ...newBooking, checkIn: e.target.value })}
                />
              </div>
              <div>
                <Label className="text-xs">Check-out</Label>
                <Input
                  type="date"
                  value={newBooking.checkOut}
                  onChange={(e) => setNewBooking({ ...newBooking, checkOut: e.target.value })}
                />
              </div>
              <Input
                required
                placeholder="Nombre *"
                value={newBooking.firstName}
                onChange={(e) => setNewBooking({ ...newBooking, firstName: e.target.value })}
              />
              <Input
                required
                placeholder="Apellido *"
                value={newBooking.lastName}
                onChange={(e) => setNewBooking({ ...newBooking, lastName: e.target.value })}
              />
              <Input
                required
                type="email"
                placeholder="Correo *"
                value={newBooking.email}
                onChange={(e) => setNewBooking({ ...newBooking, email: e.target.value })}
              />
              <Input
                placeholder="Teléfono"
                value={newBooking.phone}
                onChange={(e) => setNewBooking({ ...newBooking, phone: e.target.value })}
              />
              <Input
                placeholder="Cédula / Pasaporte"
                value={newBooking.documentNumber}
                onChange={(e) => setNewBooking({ ...newBooking, documentNumber: e.target.value })}
              />
              <Select
                value={newBooking.source}
                onChange={(e) => setNewBooking({ ...newBooking, source: e.target.value })}
              >
                <option value="RECEPTION">Presencial (Walk-in)</option>
                <option value="PHONE">Telefónica</option>
                <option value="WHATSAPP">WhatsApp</option>
              </Select>
              <div className="sm:col-span-3 flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setShowNewModal(false)}>
                  Cancelar
                </Button>
                <Button type="submit">Confirmar Reserva</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {viewMode === "TIMELINE" && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              Timeline de Habitaciones (Arrastra una reserva a otra habitación para reasignar)
            </CardTitle>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <table className="w-full text-xs border-collapse min-w-[820px]">
              <thead>
                <tr className="border-b border-border text-muted-foreground">
                  <th className="p-2 text-left w-44">Habitación</th>
                  {timelineDays.map((d) => (
                    <th key={d.iso} className="p-2 text-center border-l border-border/50">
                      {d.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rooms.map((room) => (
                  <tr
                    key={room.id}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      const resId = e.dataTransfer.getData("text/plain");
                      if (resId) {
                        updateReservation(resId, { reassignRoomId: room.id });
                      }
                    }}
                    className="border-b border-border/50 hover:bg-muted/30"
                  >
                    <td className="p-2.5 font-semibold">
                      <div className="flex items-center justify-between">
                        <span>#{room.number}</span>
                        <Badge
                          variant={
                            room.status === "AVAILABLE"
                              ? "success"
                              : room.status === "OCCUPIED"
                              ? "accent"
                              : "warning"
                          }
                        >
                          {room.status}
                        </Badge>
                      </div>
                      <p className="text-[10px] text-muted-foreground truncate max-w-[155px]">
                        {room.roomType.name}
                      </p>
                    </td>

                    {timelineDays.map((day) => {
                      const dayEnd = new Date(day.date.getTime() + 86400000);
                      const matching = reservations.find(
                        (r) =>
                          !["CANCELLED", "NO_SHOW"].includes(r.status) &&
                          r.rooms.some((rm) => rm.roomId === room.id) &&
                          new Date(r.checkIn) < dayEnd &&
                          new Date(r.checkOut) > day.date
                      );

                      return (
                        <td
                          key={day.iso}
                          className="p-1 border-l border-border/40 text-center align-middle"
                        >
                          {matching && (
                            <div
                              draggable
                              onDragStart={(e) =>
                                e.dataTransfer.setData("text/plain", matching.id)
                              }
                              title={`${matching.code} - ${matching.guest.firstName} ${matching.guest.lastName}`}
                              className={`cursor-grab active:cursor-grabbing rounded-lg px-1.5 py-1 text-[10px] font-bold text-white flex items-center gap-1 justify-center shadow-sm ${
                                matching.status === "CHECKED_IN"
                                  ? "bg-emerald-600"
                                  : matching.status === "CONFIRMED"
                                  ? "bg-primary"
                                  : "bg-amber-600"
                              }`}
                            >
                              <GripVertical className="h-3 w-3 shrink-0 opacity-75" />
                              <span className="truncate max-w-[60px]">
                                {matching.guest.firstName}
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
      )}

      {/* Filter & TanStack Table */}
      <Card>
        <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative w-full sm:max-w-xs">
            <Search className="h-4 w-4 absolute left-3 top-3 text-muted-foreground" />
            <Input
              placeholder="Buscar código o huésped..."
              value={globalFilter}
              onChange={(e) => setGlobalFilter(e.target.value)}
              className="pl-9"
            />
          </div>
          <Select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full sm:w-48"
          >
            <option value="ALL">Todos los estados</option>
            <option value="PENDING">Pendientes</option>
            <option value="CONFIRMED">Confirmadas</option>
            <option value="CHECKED_IN">Check-in (Hospedados)</option>
            <option value="CHECKED_OUT">Check-out</option>
            <option value="CANCELLED">Canceladas</option>
          </Select>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="border-b border-border text-xs text-muted-foreground">
              {table.getHeaderGroups().map((hg) => (
                <tr key={hg.id}>
                  {hg.headers.map((header) => (
                    <th key={header.id} className="py-2 pr-4">
                      {flexRender(header.column.columnDef.header, header.getContext())}
                    </th>
                  ))}
                </tr>
              ))}
            </thead>
            <tbody className="divide-y divide-border/60">
              {table.getRowModel().rows.map((row) => (
                <tr key={row.id} className="hover:bg-muted/30">
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} className="py-3 pr-4">
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
