"use client";

import React from "react";
import { BarChart3, FileDown, FileSpreadsheet, FileText } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

const REPORTS = [
  {
    type: "revenue",
    title: "Ingresos y Reservas Detallado",
    desc: "Totales facturados, montos pagados y estados por reserva.",
  },
  {
    type: "occupancy",
    title: "Ocupacion y Noches Vendidas",
    desc: "Analisis de habitaciones ocupadas, fechas y estancias.",
  },
  {
    type: "channels",
    title: "Rendimiento por Canales",
    desc: "Comparativa entre Web directa, Recepcion, WhatsApp, Booking y Airbnb.",
  },
  {
    type: "cancellations",
    title: "Cancelaciones y Motivos",
    desc: "Listado de reservas canceladas para analisis de retencion.",
  },
  {
    type: "housekeeping",
    title: "Productividad de Limpieza y Mantenimiento",
    desc: "Tareas completadas, tiempos y personal asignado.",
  },
];

export default function AdminReportsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold flex items-center gap-2">
          <BarChart3 className="h-6 w-6 text-primary" /> Reportes Exportables (PDF, Excel y CSV)
        </h1>
        <p className="text-sm text-muted-foreground">
          Descarga reportes gerenciales, financieros y operativos en tiempo real.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {REPORTS.map((rep) => (
          <Card key={rep.type}>
            <CardHeader>
              <CardTitle className="text-base">{rep.title}</CardTitle>
              <CardDescription>{rep.desc}</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              <a href={`/api/admin/reports/export?type=${rep.type}&format=pdf`}>
                <Button size="sm" variant="default">
                  <FileText className="h-4 w-4" /> Exportar PDF
                </Button>
              </a>
              <a href={`/api/admin/reports/export?type=${rep.type}&format=xlsx`}>
                <Button size="sm" variant="accent">
                  <FileSpreadsheet className="h-4 w-4" /> Exportar Excel (.xlsx)
                </Button>
              </a>
              <a href={`/api/admin/reports/export?type=${rep.type}&format=csv`}>
                <Button size="sm" variant="outline">
                  <FileDown className="h-4 w-4" /> Exportar CSV
                </Button>
              </a>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
