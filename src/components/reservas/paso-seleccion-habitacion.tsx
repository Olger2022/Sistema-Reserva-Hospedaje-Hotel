"use client";

import React from "react";
import { Calendar, Users, BedDouble, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/lib/utils";
import type { ResultadoHabitacion } from "./tipos-reserva";

interface PasoSeleccionHabitacionProps {
  llegada: string;
  alCambiarLlegada: (valor: string) => void;
  salida: string;
  alCambiarSalida: (valor: string) => void;
  adultos: number;
  alCambiarAdultos: (valor: number) => void;
  ninos: number;
  alCambiarNinos: (valor: number) => void;
  cantidadHabitaciones: number;
  alCambiarCantidadHabitaciones: (valor: number) => void;
  cargandoDisponibilidad: boolean;
  alActualizarBusqueda: () => void;
  noches: number;
  resultadosHabitacion: ResultadoHabitacion[];
  idHabitacionSeleccionada: string;
  alElegirHabitacion: (id: string) => void;
  moneda: string;
  nombreHuesped: string;
  alCambiarNombreHuesped: (valor: string) => void;
  correoHuesped: string;
  alCambiarCorreoHuesped: (valor: string) => void;
  telefonoHuesped: string;
  alCambiarTelefonoHuesped: (valor: string) => void;
  listaEsperaEnviada: boolean;
  alUnirseListaEspera: () => void;
}

/**
 * Paso 1 del asistente: filtros de busqueda, habitaciones disponibles y lista de espera.
 */
export function PasoSeleccionHabitacion({
  llegada,
  alCambiarLlegada,
  salida,
  alCambiarSalida,
  adultos,
  alCambiarAdultos,
  ninos,
  alCambiarNinos,
  cantidadHabitaciones,
  alCambiarCantidadHabitaciones,
  cargandoDisponibilidad,
  alActualizarBusqueda,
  noches,
  resultadosHabitacion,
  idHabitacionSeleccionada,
  alElegirHabitacion,
  moneda,
  nombreHuesped,
  alCambiarNombreHuesped,
  correoHuesped,
  alCambiarCorreoHuesped,
  telefonoHuesped,
  alCambiarTelefonoHuesped,
  listaEsperaEnviada,
  alUnirseListaEspera,
}: PasoSeleccionHabitacionProps) {
  const hayDisponibles = resultadosHabitacion.some((r) => r.isAvailable);

  return (
    <div className="space-y-6">
      <Card>
        <CardContent className="p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
          <div className="space-y-1">
            <Label className="flex items-center gap-1.5 text-xs">
              <Calendar className="h-3.5 w-3.5 text-primary" /> Llegada
            </Label>
            <Input type="date" value={llegada} onChange={(e) => alCambiarLlegada(e.target.value)} />
          </div>
          <div className="space-y-1">
            <Label className="flex items-center gap-1.5 text-xs">
              <Calendar className="h-3.5 w-3.5 text-primary" /> Salida
            </Label>
            <Input
              type="date"
              min={llegada}
              value={salida}
              onChange={(e) => alCambiarSalida(e.target.value)}
            />
          </div>
          <div className="space-y-1">
            <Label className="flex items-center gap-1.5 text-xs">
              <Users className="h-3.5 w-3.5 text-primary" /> Adultos / Niños
            </Label>
            <div className="flex gap-2">
              <Select value={adultos} onChange={(e) => alCambiarAdultos(Number(e.target.value))}>
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <option key={n} value={n}>{n} Ad.</option>
                ))}
              </Select>
              <Select value={ninos} onChange={(e) => alCambiarNinos(Number(e.target.value))}>
                {[0, 1, 2, 3, 4].map((n) => (
                  <option key={n} value={n}>{n} Niñ.</option>
                ))}
              </Select>
            </div>
          </div>
          <div className="space-y-1">
            <Label className="flex items-center gap-1.5 text-xs">
              <BedDouble className="h-3.5 w-3.5 text-primary" /> Habitaciones
            </Label>
            <Select
              value={cantidadHabitaciones}
              onChange={(e) => alCambiarCantidadHabitaciones(Number(e.target.value))}
            >
              {[1, 2, 3, 4].map((n) => (
                <option key={n} value={n}>{n} Habitacion(es)</option>
              ))}
            </Select>
          </div>
          <Button type="button" onClick={alActualizarBusqueda} disabled={cargandoDisponibilidad}>
            {cargandoDisponibilidad ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              "Actualizar Busqueda"
            )}
          </Button>
        </CardContent>
      </Card>

      {cargandoDisponibilidad ? (
        <div className="py-12 text-center text-muted-foreground">
          Verificando disponibilidad en tiempo real...
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {resultadosHabitacion.map((rt) => (
            <Card
              key={rt.id}
              className={`overflow-hidden transition ${
                idHabitacionSeleccionada === rt.id
                  ? "ring-2 ring-primary border-primary"
                  : ""
              } ${!rt.isAvailable ? "opacity-65" : ""}`}
            >
              <div className="grid grid-cols-1 sm:grid-cols-5 h-full">
                <div className="sm:col-span-2 h-48 sm:h-auto">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={
                      rt.images[0]?.url ||
                      "https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=800&q=80"
                    }
                    alt={rt.name}
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="sm:col-span-3 p-5 flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant={rt.isAvailable ? "success" : "destructive"}>
                        {rt.isAvailable
                          ? `${rt.availableCount} disponible(s)`
                          : !rt.fitsCapacity
                          ? `Cap. max ${rt.maxGuests}/hab`
                          : "Agotada"}
                      </Badge>
                      {rt.pricing.appliedPromoTitle && (
                        <Badge variant="accent">Promo aplicada</Badge>
                      )}
                    </div>
                    <h3 className="font-bold text-lg">{rt.name}</h3>
                    <p className="text-xs text-muted-foreground">{rt.shortDesc}</p>
                    <p className="text-xs text-muted-foreground">
                      {rt.bedConfig} • Hasta {rt.maxGuests} huespedes
                    </p>
                  </div>

                  <div className="flex items-end justify-between border-t border-border pt-3">
                    <div>
                      <p className="text-xs text-muted-foreground">
                        {noches} noches × {cantidadHabitaciones} hab.
                      </p>
                      <p className="text-xl font-extrabold text-primary">
                        {formatCurrency(
                          (rt.pricing.rawSubtotal - rt.pricing.promoDiscount) * cantidadHabitaciones,
                          moneda
                        )}
                      </p>
                    </div>
                    <Button
                      type="button"
                      disabled={!rt.isAvailable}
                      variant={idHabitacionSeleccionada === rt.id ? "accent" : "default"}
                      onClick={() => alElegirHabitacion(rt.id)}
                    >
                      {idHabitacionSeleccionada === rt.id ? "Seleccionada" : "Elegir"}
                    </Button>
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {!cargandoDisponibilidad && !hayDisponibles && (
        <Card className="p-6 space-y-4 border-amber-500/30 bg-amber-500/5">
          <h3 className="font-bold text-lg">
            ¿Sin disponibilidad para estas fechas? Unete a la Lista de Espera
          </h3>
          {listaEsperaEnviada ? (
            <p className="text-sm text-emerald-600 font-semibold">
              ✓ Te registramos en la lista de espera. Te avisaremos apenas se libere una habitacion.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <Input
                placeholder="Tu nombre"
                value={nombreHuesped}
                onChange={(e) => alCambiarNombreHuesped(e.target.value)}
              />
              <Input
                type="email"
                placeholder="Tu correo"
                value={correoHuesped}
                onChange={(e) => alCambiarCorreoHuesped(e.target.value)}
              />
              <Input
                placeholder="WhatsApp (+593...)"
                value={telefonoHuesped}
                onChange={(e) => alCambiarTelefonoHuesped(e.target.value)}
              />
              <Button type="button" variant="accent" onClick={alUnirseListaEspera}>
                Anotarme en Espera
              </Button>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
