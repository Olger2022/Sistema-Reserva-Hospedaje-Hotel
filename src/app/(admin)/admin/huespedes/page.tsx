"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Users, Award, Ban, Search } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { coincideBusqueda, formatCurrency } from "@/lib/utils";

interface GuestRow {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  documentType: string;
  documentNumber: string | null;
  city: string | null;
  loyaltyPoints: number;
  loyaltyTier: string;
  totalStays: number;
  totalSpent: number;
  isBlacklisted: boolean;
  _count: { reservations: number };
}

export default function AdminGuestsPage() {
  const [guests, setGuests] = useState<GuestRow[]>([]);
  const [busqueda, setBusqueda] = useState("");
  const [filtroNivel, setFiltroNivel] = useState("ALL");
  const [filtroEstado, setFiltroEstado] = useState("ALL");

  const huespedesFiltrados = useMemo(
    () =>
      guests.filter((g) => {
        if (filtroNivel !== "ALL" && g.loyaltyTier !== filtroNivel) return false;
        if (filtroEstado === "ACTIVE" && g.isBlacklisted) return false;
        if (filtroEstado === "BLACKLISTED" && !g.isBlacklisted) return false;
        return coincideBusqueda(
          [g.firstName, g.lastName, g.email, g.phone, g.documentNumber, g.city, g.loyaltyTier],
          busqueda
        );
      }),
    [guests, busqueda, filtroNivel, filtroEstado]
  );

  async function load() {
    const res = await fetch("/api/admin/guests");
    if (res.ok) {
      const data = await res.json();
      setGuests(data.guests || []);
    }
  }

  useEffect(() => {
    let active = true;
    fetch("/api/admin/guests")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && active) setGuests(data.guests || []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  async function toggleBlacklist(g: GuestRow) {
    await fetch("/api/admin/guests", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        guestId: g.id,
        isBlacklisted: !g.isBlacklisted,
        blacklistReason: !g.isBlacklisted ? "Marcado desde CRM" : null,
      }),
    });
    load();
  }

  async function addPoints(g: GuestRow) {
    await fetch("/api/admin/guests", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        guestId: g.id,
        loyaltyPoints: g.loyaltyPoints + 100,
        loyaltyTier: g.loyaltyPoints + 100 >= 500 ? "ORO" : "PLATA",
      }),
    });
    load();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold flex items-center gap-2">
          <Users className="h-6 w-6 text-primary" /> CRM de Huespedes y Fidelidad
        </h1>
        <p className="text-sm text-muted-foreground">
          Fichas de huespedes, puntos de lealtad, historial de consumo y control de lista negra.
        </p>
      </div>

      <Card>
        <CardHeader className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <CardTitle className="text-base">
            Directorio ({huespedesFiltrados.length} de {guests.length})
          </CardTitle>
          <div className="flex flex-wrap gap-2">
            <div className="relative w-full sm:w-56">
              <Search className="h-4 w-4 absolute left-3 top-3 text-muted-foreground" />
              <Input
                placeholder="Buscar nombre, correo o cedula..."
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                className="pl-9"
              />
            </div>
            <Select
              value={filtroNivel}
              onChange={(e) => setFiltroNivel(e.target.value)}
              className="w-full sm:w-40"
            >
              <option value="ALL">Todos los niveles</option>
              <option value="BRONCE">Bronce</option>
              <option value="PLATA">Plata</option>
              <option value="ORO">Oro</option>
              <option value="AMAZONIA_VIP">Amazonia VIP</option>
            </Select>
            <Select
              value={filtroEstado}
              onChange={(e) => setFiltroEstado(e.target.value)}
              className="w-full sm:w-36"
            >
              <option value="ALL">Todos</option>
              <option value="ACTIVE">Activos</option>
              <option value="BLACKLISTED">Lista negra</option>
            </Select>
          </div>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="border-b border-border text-xs text-muted-foreground">
              <tr>
                <th className="py-2 pr-4">Huesped</th>
                <th className="py-2 pr-4">Documento</th>
                <th className="py-2 pr-4">Estadias / Gasto</th>
                <th className="py-2 pr-4">Fidelidad</th>
                <th className="py-2 pr-4">Estado</th>
                <th className="py-2 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {huespedesFiltrados.map((g) => (
                <tr key={g.id}>
                  <td className="py-3 pr-4">
                    <p className="font-bold">
                      {g.firstName} {g.lastName}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {g.email} • {g.phone || "Sin tel."}
                    </p>
                  </td>
                  <td className="py-3 pr-4 text-xs">
                    {g.documentType}: {g.documentNumber || "N/A"}
                  </td>
                  <td className="py-3 pr-4 text-xs">
                    {g._count.reservations} reservas • {formatCurrency(g.totalSpent)}
                  </td>
                  <td className="py-3 pr-4">
                    <Badge variant="accent">
                      {g.loyaltyTier} ({g.loyaltyPoints} pts)
                    </Badge>
                  </td>
                  <td className="py-3 pr-4">
                    <Badge variant={g.isBlacklisted ? "destructive" : "success"}>
                      {g.isBlacklisted ? "LISTA NEGRA" : "ACTIVO"}
                    </Badge>
                  </td>
                  <td className="py-3 text-right space-x-2">
                    <Button size="sm" variant="outline" onClick={() => addPoints(g)}>
                      <Award className="h-3.5 w-3.5" /> +100 pts
                    </Button>
                    <Button
                      size="sm"
                      variant={g.isBlacklisted ? "default" : "destructive"}
                      onClick={() => toggleBlacklist(g)}
                    >
                      <Ban className="h-3.5 w-3.5" /> {g.isBlacklisted ? "Habilitar" : "Bloquear"}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
