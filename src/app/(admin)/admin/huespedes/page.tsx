"use client";

import React, { useEffect, useState } from "react";
import { Users, Award, Ban } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/lib/utils";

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
          <Users className="h-6 w-6 text-primary" /> CRM de Huéspedes y Fidelidad
        </h1>
        <p className="text-sm text-muted-foreground">
          Fichas de huéspedes, puntos de lealtad, historial de consumo y control de lista negra.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Directorio ({guests.length})</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="border-b border-border text-xs text-muted-foreground">
              <tr>
                <th className="py-2 pr-4">Huésped</th>
                <th className="py-2 pr-4">Documento</th>
                <th className="py-2 pr-4">Estadías / Gasto</th>
                <th className="py-2 pr-4">Fidelidad</th>
                <th className="py-2 pr-4">Estado</th>
                <th className="py-2 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {guests.map((g) => (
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
