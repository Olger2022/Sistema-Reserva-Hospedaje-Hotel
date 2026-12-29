"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Tags, Calendar, Ticket, Plus } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { formatDateEC } from "@/lib/utils";

export default function AdminRatesPage() {
  const [seasons, setSeasons] = useState<Array<{ id: string; name: string; startDate: string; endDate: string; multiplier: number; isHoliday: boolean }>>([]);
  const [promotions, setPromotions] = useState<Array<{ id: string; title: string; badgeText: string; discountValue: number; discountType: string; endsAt: string }>>([]);
  const [coupons, setCoupons] = useState<Array<{ id: string; code: string; description: string; discountValue: number; discountType: string; usedCount: number; maxUses: number }>>([]);

  const [seasonForm, setSeasonForm] = useState({ name: "", startDate: "", endDate: "", multiplier: "1.2" });
  const [couponForm, setCouponForm] = useState({ code: "", description: "", discountValue: "10", validFrom: "2026-01-01", validTo: "2028-12-31" });
  const [msg, setMsg] = useState<string | null>(null);

  const applyRatesData = useCallback((data: {
    seasons?: typeof seasons;
    promotions?: typeof promotions;
    coupons?: typeof coupons;
  }) => {
    setSeasons(data.seasons || []);
    setPromotions(data.promotions || []);
    setCoupons(data.coupons || []);
  }, []);

  async function load() {
    const res = await fetch("/api/admin/rates");
    if (res.ok) {
      applyRatesData(await res.json());
    }
  }

  useEffect(() => {
    let active = true;
    fetch("/api/admin/rates")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && active) applyRatesData(data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [applyRatesData]);

  async function createSeason(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/rates", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "SEASON", ...seasonForm, isHoliday: true }),
    });
    if (res.ok) {
      setSeasonForm({ name: "", startDate: "", endDate: "", multiplier: "1.2" });
      setMsg("Temporada/Feriado agregado");
      load();
    }
  }

  async function createCoupon(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/rates", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "COUPON", ...couponForm }),
    });
    if (res.ok) {
      setCouponForm({ code: "", description: "", discountValue: "10", validFrom: "2026-01-01", validTo: "2028-12-31" });
      setMsg("Cupon creado");
      load();
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold">Tarifas, Temporadas, Feriados y Cupones</h1>
        <p className="text-sm text-muted-foreground">
          Configura multiplicadores de temporada, feriados nacionales de Ecuador, promociones y codigos de descuento.
        </p>
      </div>

      {msg && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-700 dark:text-emerald-300">
          {msg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Calendar className="h-4 w-4 text-primary" /> Temporadas y Feriados
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={createSeason} className="grid grid-cols-2 gap-2">
              <Input
                required
                placeholder="Nombre (ej. Feriado Mayo)"
                value={seasonForm.name}
                onChange={(e) => setSeasonForm({ ...seasonForm, name: e.target.value })}
                className="col-span-2"
              />
              <Input
                required
                type="date"
                value={seasonForm.startDate}
                onChange={(e) => setSeasonForm({ ...seasonForm, startDate: e.target.value })}
              />
              <Input
                required
                type="date"
                value={seasonForm.endDate}
                onChange={(e) => setSeasonForm({ ...seasonForm, endDate: e.target.value })}
              />
              <Select
                value={seasonForm.multiplier}
                onChange={(e) => setSeasonForm({ ...seasonForm, multiplier: e.target.value })}
              >
                <option value="0.85">Temporada Baja (-15%)</option>
                <option value="1.15">Media (+15%)</option>
                <option value="1.25">Feriado (+25%)</option>
                <option value="1.35">Alta (+35%)</option>
              </Select>
              <Button type="submit" size="sm">
                <Plus className="h-4 w-4" /> Agregar
              </Button>
            </form>

            <div className="space-y-2 text-xs">
              {seasons.map((s) => (
                <div key={s.id} className="flex items-center justify-between border-b border-border/50 pb-2">
                  <div>
                    <p className="font-bold">{s.name}</p>
                    <p className="text-muted-foreground">
                      {formatDateEC(s.startDate)} — {formatDateEC(s.endDate)}
                    </p>
                  </div>
                  <Badge variant={s.multiplier > 1 ? "accent" : "success"}>
                    ×{s.multiplier}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Ticket className="h-4 w-4 text-primary" /> Cupones de Descuento
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={createCoupon} className="grid grid-cols-2 gap-2">
              <Input
                required
                placeholder="Codigo (ej. VERANO20)"
                value={couponForm.code}
                onChange={(e) => setCouponForm({ ...couponForm, code: e.target.value })}
              />
              <Input
                required
                type="number"
                placeholder="% Descuento"
                value={couponForm.discountValue}
                onChange={(e) => setCouponForm({ ...couponForm, discountValue: e.target.value })}
              />
              <Input
                required
                placeholder="Descripcion"
                value={couponForm.description}
                onChange={(e) => setCouponForm({ ...couponForm, description: e.target.value })}
                className="col-span-2"
              />
              <Button type="submit" size="sm" className="col-span-2">
                <Plus className="h-4 w-4" /> Crear Cupon
              </Button>
            </form>

            <div className="space-y-2 text-xs">
              {coupons.map((c) => (
                <div key={c.id} className="flex items-center justify-between border-b border-border/50 pb-2">
                  <div>
                    <span className="font-mono font-bold text-primary">{c.code}</span>
                    <p className="text-muted-foreground">{c.description}</p>
                  </div>
                  <Badge variant="outline">
                    {c.usedCount}/{c.maxUses} usos
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Tags className="h-4 w-4 text-primary" /> Promociones Activas en Portada
          </CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
          {promotions.map((p) => (
            <div key={p.id} className="rounded-xl border border-border p-4 flex justify-between items-center">
              <div>
                <p className="font-bold">{p.title}</p>
                <p className="text-xs text-muted-foreground">Vence: {formatDateEC(p.endsAt)}</p>
              </div>
              <Badge variant="accent">{p.badgeText}</Badge>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
