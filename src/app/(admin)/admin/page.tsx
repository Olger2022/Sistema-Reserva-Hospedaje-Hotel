"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  BedDouble,
  DollarSign,
  TrendingUp,
  CalendarCheck,
  AlertTriangle,
  Clock,
  ArrowRight,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  BarChart,
  Bar,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatCurrency, formatDateEC } from "@/lib/utils";
import { traducirCanalReserva, traducirEstadoReserva } from "@/lib/estados-es";

interface OverviewData {
  kpis: {
    totalRooms: number;
    occupiedRooms: number;
    occupancyRate: number;
    monthlyRevenue: number;
    adr: number;
    revpar: number;
    arrivalsToday: number;
    departuresToday: number;
    cancelledCount: number;
    pendingTransfers: number;
    openTickets: number;
    totalReservations: number;
  };
  revenueBySource: Array<{ source: string; total: number }>;
  dailyTrend: Array<{ day: string; ocupacion: number; ingresos: number }>;
  recentReservations: Array<{
    id: string;
    code: string;
    status: string;
    source: string;
    checkIn: string;
    checkOut: string;
    totalAmount: number;
    guest: { firstName: string; lastName: string };
  }>;
}

export default function AdminDashboardPage() {
  const [data, setData] = useState<OverviewData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/admin/overview")
      .then(async (res) => {
        if (!res.ok) {
          const d = await res.json();
          throw new Error(d.error || "Error");
        }
        return res.json();
      })
      .then(setData)
      .catch((e) => setError(e.message));
  }, []);

  if (error) {
    return (
      <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-6 text-sm text-red-600">
        {error}
      </div>
    );
  }

  if (!data) {
    return <div className="py-12 text-center text-muted-foreground">Cargando metricas del hotel...</div>;
  }

  const { kpis } = data;

  const cards = [
    {
      title: "Ocupacion Actual",
      value: `${kpis.occupancyRate}%`,
      sub: `${kpis.occupiedRooms} de ${kpis.totalRooms} habitaciones`,
      icon: BedDouble,
    },
    {
      title: "Ingresos del Mes",
      value: formatCurrency(kpis.monthlyRevenue),
      sub: `ADR: ${formatCurrency(kpis.adr)} | RevPAR: ${formatCurrency(kpis.revpar)}`,
      icon: DollarSign,
    },
    {
      title: "Llegadas / Salidas Hoy",
      value: `${kpis.arrivalsToday} / ${kpis.departuresToday}`,
      sub: `${kpis.totalReservations} reservas totales`,
      icon: CalendarCheck,
    },
    {
      title: "Alertas Operativas",
      value: `${kpis.pendingTransfers + kpis.openTickets}`,
      sub: `${kpis.pendingTransfers} transferencias • ${kpis.openTickets} tickets mant.`,
      icon: AlertTriangle,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Panel de Control Operativo
          </h1>
          <p className="text-sm text-muted-foreground">
            KPIs en tiempo real: ocupacion, ADR, RevPAR, canales y movimientos del dia.
          </p>
        </div>
        <div className="flex gap-2">
          <Link href="/admin/reservas">
            <Button size="sm">
              <Clock className="h-4 w-4" /> Ir a Recepcion y Calendario
            </Button>
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <Card key={c.title}>
              <CardContent className="p-5 flex items-start justify-between">
                <div className="space-y-1">
                  <p className="text-xs font-medium text-muted-foreground">{c.title}</p>
                  <p className="text-2xl font-extrabold">{c.value}</p>
                  <p className="text-xs text-muted-foreground">{c.sub}</p>
                </div>
                <div className="h-10 w-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                  <Icon className="h-5 w-5" />
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-primary" /> Ocupacion (%) e Ingresos Estimados (Ultimos 7 dias)
            </CardTitle>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.dailyTrend}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                <XAxis dataKey="day" fontSize={12} />
                <YAxis fontSize={12} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="ingresos"
                  name="Ingresos (USD)"
                  stroke="#14532d"
                  fill="#22c55e"
                  fillOpacity={0.25}
                />
                <Area
                  type="monotone"
                  dataKey="ocupacion"
                  name="Ocupacion (%)"
                  stroke="#b45309"
                  fill="#f59e0b"
                  fillOpacity={0.2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Ingresos por Canal</CardTitle>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.revenueBySource.map((item) => ({ ...item, sourceLabel: traducirCanalReserva(item.source) }))}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                <XAxis dataKey="sourceLabel" fontSize={11} />
                <YAxis fontSize={11} />
                <Tooltip />
                <Bar dataKey="total" name="USD" fill="#14532d" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Recent Reservations */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-base">Reservas Recientes</CardTitle>
          <Link href="/admin/reservas" className="text-xs font-semibold text-primary hover:underline flex items-center gap-1">
            Ver todas <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="border-b border-border text-xs text-muted-foreground">
                <tr>
                  <th className="py-2 pr-4">Codigo</th>
                  <th className="py-2 pr-4">Huesped</th>
                  <th className="py-2 pr-4">Canal</th>
                  <th className="py-2 pr-4">Fechas</th>
                  <th className="py-2 pr-4">Estado</th>
                  <th className="py-2 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {data.recentReservations.map((r) => (
                  <tr key={r.id}>
                    <td className="py-3 pr-4 font-mono font-bold text-primary">{r.code}</td>
                    <td className="py-3 pr-4">
                      {r.guest.firstName} {r.guest.lastName}
                    </td>
                    <td className="py-3 pr-4 text-xs">{traducirCanalReserva(r.source)}</td>
                    <td className="py-3 pr-4 text-xs">
                      {formatDateEC(r.checkIn)} — {formatDateEC(r.checkOut)}
                    </td>
                    <td className="py-3 pr-4">
                      <Badge
                        variant={
                          r.status === "CONFIRMED" || r.status === "CHECKED_IN"
                            ? "success"
                            : r.status === "CANCELLED"
                            ? "destructive"
                            : "warning"
                        }
                      >
                        {traducirEstadoReserva(r.status)}
                      </Badge>
                    </td>
                    <td className="py-3 text-right font-semibold">{formatCurrency(r.totalAmount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
