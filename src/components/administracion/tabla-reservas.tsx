"use client";

import React, { useMemo } from "react";
import {
  useReactTable,
  getCoreRowModel,
  getFilteredRowModel,
  flexRender,
  type ColumnDef,
} from "@tanstack/react-table";
import { Search, LogIn, LogOut, XCircle, FileDown } from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { coincideBusqueda, formatCurrency, formatDateEC } from "@/lib/utils";
import { traducirCanalReserva, traducirEstadoReserva } from "@/lib/estados-es";
import type { ReservaAdministracion } from "./tipos-reservas-admin";

interface TablaReservasProps {
  reservas: ReservaAdministracion[];
  filtroGlobal: string;
  alCambiarFiltroGlobal: (valor: string) => void;
  filtroEstado: string;
  alCambiarFiltroEstado: (valor: string) => void;
  alActualizarReserva: (idReserva: string, payload: Record<string, unknown>) => void;
}

/**
 * Tabla interactiva de reservas con filtros, cambios de estado y descarga de comprobante PDF.
 */
export function TablaReservas({
  reservas,
  filtroGlobal,
  alCambiarFiltroGlobal,
  filtroEstado,
  alCambiarFiltroEstado,
  alActualizarReserva,
}: TablaReservasProps) {
  const columnas = useMemo<ColumnDef<ReservaAdministracion>[]>(
    () => [
      {
        accessorKey: "code",
        header: "Codigo",
        cell: ({ row }) => (
          <div>
            <span className="font-mono font-bold text-primary">{row.original.code}</span>
            <p className="text-[11px] text-muted-foreground">
              {traducirCanalReserva(row.original.source)}
            </p>
          </div>
        ),
      },
      {
        id: "guestName",
        header: "Huesped",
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
        header: "Habitacion",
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
        header: "Estadia",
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
            {traducirEstadoReserva(row.original.status)}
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
        header: "Operacion",
        cell: ({ row }) => {
          const r = row.original;
          return (
            <div className="flex flex-wrap gap-1.5">
              {(r.status === "CONFIRMED" || r.status === "PENDING") && (
                <Button
                  size="sm"
                  variant="default"
                  onClick={() => alActualizarReserva(r.id, { status: "CHECKED_IN" })}
                >
                  <LogIn className="h-3.5 w-3.5" /> Registrar Entrada
                </Button>
              )}
              {r.status === "CHECKED_IN" && (
                <Button
                  size="sm"
                  variant="accent"
                  onClick={() => alActualizarReserva(r.id, { status: "CHECKED_OUT" })}
                >
                  <LogOut className="h-3.5 w-3.5" /> Registrar Salida
                </Button>
              )}
              {!["CANCELLED", "CHECKED_OUT"].includes(r.status) && (
                <Button
                  size="sm"
                  variant="ghost"
                  aria-label="Cancelar reserva"
                  onClick={() => alActualizarReserva(r.id, { status: "CANCELLED" })}
                >
                  <XCircle className="h-3.5 w-3.5 text-red-500" />
                </Button>
              )}
              <a href={`/api/reservations/${r.code}/pdf`} aria-label="Descargar PDF">
                <Button size="sm" variant="outline">
                  <FileDown className="h-3.5 w-3.5" />
                </Button>
              </a>
            </div>
          );
        },
      },
    ],
    [alActualizarReserva]
  );

  // eslint-disable-next-line react-hooks/incompatible-library
  const tabla = useReactTable({
    data: reservas,
    columns: columnas,
    state: { globalFilter: filtroGlobal },
    onGlobalFilterChange: alCambiarFiltroGlobal,
    globalFilterFn: (row, _columnId, filterValue) => {
      const r = row.original;
      return coincideBusqueda(
        [
          r.code,
          r.guest.firstName,
          r.guest.lastName,
          r.guest.email,
          traducirCanalReserva(r.source),
          traducirEstadoReserva(r.status),
          ...r.rooms.flatMap((rm) => [rm.room.number, rm.roomType.name]),
        ],
        String(filterValue ?? "")
      );
    },
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
  });

  return (
    <Card>
      <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative w-full sm:max-w-xs">
          <Search className="h-4 w-4 absolute left-3 top-3 text-muted-foreground" />
          <Input
            placeholder="Buscar codigo, huesped o habitacion..."
            value={filtroGlobal}
            onChange={(e) => alCambiarFiltroGlobal(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select
          value={filtroEstado}
          onChange={(e) => alCambiarFiltroEstado(e.target.value)}
          className="w-full sm:w-48"
        >
          <option value="ALL">Todos los estados</option>
          <option value="PENDING">Pendientes</option>
          <option value="CONFIRMED">Confirmadas</option>
          <option value="CHECKED_IN">En estadia</option>
          <option value="CHECKED_OUT">Finalizadas</option>
          <option value="CANCELLED">Canceladas</option>
          <option value="NO_SHOW">No se presento</option>
        </Select>
      </CardHeader>
      <CardContent className="overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="border-b border-border text-xs text-muted-foreground">
            {tabla.getHeaderGroups().map((hg) => (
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
            {tabla.getRowModel().rows.map((row) => (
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
  );
}
