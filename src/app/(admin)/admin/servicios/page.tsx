"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Utensils, Plus, Search } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { coincideBusqueda, formatCurrency } from "@/lib/utils";
import { traducirCategoriaServicio } from "@/lib/estados-es";

export default function AdminServicesPage() {
  const [services, setServices] = useState<Array<{ id: string; name: string; category: string; price: number; pricingUnit: string }>>([]);
  const [reservations, setReservations] = useState<Array<{ id: string; code: string; guest: { firstName: string; lastName: string } }>>([]);

  const [newSvc, setNewSvc] = useState({ name: "", category: "RESTAURANT", price: "12" });
  const [charge, setCharge] = useState({ reservationId: "", extraServiceId: "", quantity: "1" });
  const [msg, setMsg] = useState<string | null>(null);
  const [busquedaSvc, setBusquedaSvc] = useState("");
  const [filtroCatSvc, setFiltroCatSvc] = useState("ALL");

  const serviciosFiltrados = useMemo(
    () =>
      services.filter((s) => {
        if (filtroCatSvc !== "ALL" && s.category !== filtroCatSvc) return false;
        return coincideBusqueda([s.name, traducirCategoriaServicio(s.category)], busquedaSvc);
      }),
    [services, busquedaSvc, filtroCatSvc]
  );

  const applyServicesData = useCallback((data: {
    services?: typeof services;
    activeReservations?: typeof reservations;
  }) => {
    setServices(data.services || []);
    setReservations(data.activeReservations || []);
    const firstResId = data.activeReservations?.[0]?.id;
    const firstSvcId = data.services?.[0]?.id;
    if (firstResId || firstSvcId) {
      setCharge((c) => ({
        ...c,
        reservationId: c.reservationId || firstResId || "",
        extraServiceId: c.extraServiceId || firstSvcId || "",
      }));
    }
  }, []);

  async function load() {
    const res = await fetch("/api/admin/services");
    if (res.ok) {
      applyServicesData(await res.json());
    }
  }

  useEffect(() => {
    let active = true;
    fetch("/api/admin/services")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && active) applyServicesData(data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [applyServicesData]);

  async function handleCharge(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/services", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "CHARGE_TO_ROOM", ...charge }),
    });
    const data = await res.json();
    if (res.ok) {
      setMsg(`Consumo cargado a la habitacion (+$${data.charged.toFixed(2)} con IVA)`);
    }
  }

  async function handleCreateService(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/services", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newSvc),
    });
    if (res.ok) {
      setNewSvc({ name: "", category: "RESTAURANT", price: "12" });
      setMsg("Servicio creado");
      load();
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold flex items-center gap-2">
          <Utensils className="h-6 w-6 text-primary" /> Servicios Adicionales y Restaurante
        </h1>
        <p className="text-sm text-muted-foreground">
          Catalogo de extras, tours y consumos cargados directamente a la cuenta de la habitacion.
        </p>
      </div>

      {msg && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-700 dark:text-emerald-300">
          {msg}
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Cargar Consumo / Restaurante a Habitacion</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCharge} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <Select
              value={charge.reservationId}
              onChange={(e) => setCharge({ ...charge, reservationId: e.target.value })}
            >
              {reservations.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.code} — {r.guest.firstName} {r.guest.lastName}
                </option>
              ))}
            </Select>
            <Select
              value={charge.extraServiceId}
              onChange={(e) => setCharge({ ...charge, extraServiceId: e.target.value })}
            >
              {services.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({formatCurrency(s.price)})
                </option>
              ))}
            </Select>
            <Input
              type="number"
              min="1"
              value={charge.quantity}
              onChange={(e) => setCharge({ ...charge, quantity: e.target.value })}
            />
            <Button type="submit" variant="accent">Cargar a Reserva</Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <CardTitle className="text-base">
              Catalogo de Servicios ({serviciosFiltrados.length} de {services.length})
            </CardTitle>
            <form onSubmit={handleCreateService} className="flex flex-wrap gap-2">
              <Input
                required
                placeholder="Nombre servicio"
                value={newSvc.name}
                onChange={(e) => setNewSvc({ ...newSvc, name: e.target.value })}
              />
              <Select
                value={newSvc.category}
                onChange={(e) => setNewSvc({ ...newSvc, category: e.target.value })}
                className="w-40"
              >
                <option value="BREAKFAST">Desayuno</option>
                <option value="RESTAURANT">Restaurante</option>
                <option value="TOUR">Excursion / Tour</option>
                <option value="TRANSPORT">Transporte</option>
                <option value="LATE_CHECKOUT">Late Check-Out</option>
                <option value="EXTRA_BED">Cama Adicional</option>
                <option value="OTHER">Otro servicio</option>
              </Select>
              <Input
                required
                type="number"
                placeholder="USD"
                value={newSvc.price}
                onChange={(e) => setNewSvc({ ...newSvc, price: e.target.value })}
                className="w-24"
              />
              <Button type="submit" size="sm">
                <Plus className="h-4 w-4" /> Agregar
              </Button>
            </form>
          </div>
          <div className="flex flex-wrap gap-2">
            <div className="relative w-full sm:w-56">
              <Search className="h-4 w-4 absolute left-3 top-3 text-muted-foreground" />
              <Input
                placeholder="Buscar servicio..."
                value={busquedaSvc}
                onChange={(e) => setBusquedaSvc(e.target.value)}
                className="pl-9"
              />
            </div>
            <Select
              value={filtroCatSvc}
              onChange={(e) => setFiltroCatSvc(e.target.value)}
              className="w-full sm:w-48"
            >
              <option value="ALL">Todas las categorias</option>
              <option value="BREAKFAST">Desayuno</option>
              <option value="RESTAURANT">Restaurante</option>
              <option value="TOUR">Excursion / Tour</option>
              <option value="TRANSPORT">Transporte</option>
              <option value="LATE_CHECKOUT">Late Check-Out</option>
              <option value="EXTRA_BED">Cama Adicional</option>
              <option value="OTHER">Otro servicio</option>
            </Select>
          </div>
        </CardHeader>
        <CardContent className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-sm">
          {serviciosFiltrados.map((s) => (
            <div key={s.id} className="rounded-xl border border-border p-4 flex justify-between items-center">
              <div>
                <p className="font-bold">{s.name}</p>
                <p className="text-xs text-muted-foreground">{traducirCategoriaServicio(s.category)}</p>
              </div>
              <span className="font-extrabold text-primary">{formatCurrency(s.price)}</span>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
