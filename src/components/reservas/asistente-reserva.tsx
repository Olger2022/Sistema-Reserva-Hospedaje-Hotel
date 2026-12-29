"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { AlertCircle } from "lucide-react";
import type { HotelSettingsMap } from "@/lib/settings";
import { PasoSeleccionHabitacion } from "./paso-seleccion-habitacion";
import { PasoDatosHuesped } from "./paso-datos-huesped";
import { PasoExtrasCupon } from "./paso-extras-cupon";
import { PasoResumenReserva } from "./paso-resumen-reserva";
import { PasoPagoConfirmacion } from "./paso-pago-confirmacion";
import type {
  AcompananteReserva,
  CuponAplicado,
  ModalidadPagoReserva,
  ProveedorPagoReserva,
  ResultadoHabitacion,
  ServicioExtra,
  TipoDocumentoHuesped,
} from "./tipos-reserva";

function sumarDiasIso(dias: number) {
  const fecha = new Date();
  fecha.setDate(fecha.getDate() + dias);
  return fecha.toISOString().split("T")[0];
}

const PASOS_ASISTENTE = [
  { numero: 1, titulo: "1. Habitación" },
  { numero: 2, titulo: "2. Huésped" },
  { numero: 3, titulo: "3. Extras" },
  { numero: 4, titulo: "4. Resumen" },
  { numero: 5, titulo: "5. Pago" },
];

/**
 * Orquestador principal del motor de reservas en 5 pasos.
 */
export function AsistenteReserva({ settings }: { settings: HotelSettingsMap }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data: session } = useSession();

  const [paso, setPaso] = useState(1);
  const [llegada, setLlegada] = useState(searchParams.get("checkIn") || sumarDiasIso(1));
  const [salida, setSalida] = useState(searchParams.get("checkOut") || sumarDiasIso(3));
  const [adultos, setAdultos] = useState(Number(searchParams.get("adults") || 2));
  const [ninos, setNinos] = useState(Number(searchParams.get("children") || 0));
  const [cantidadHabitaciones, setCantidadHabitaciones] = useState(
    Number(searchParams.get("rooms") || 1)
  );
  const slugPreferido = searchParams.get("roomType");

  const [cargandoDisponibilidad, setCargandoDisponibilidad] = useState(false);
  const [noches, setNoches] = useState(2);
  const [resultadosHabitacion, setResultadosHabitacion] = useState<ResultadoHabitacion[]>([]);
  const [serviciosExtra, setServiciosExtra] = useState<ServicioExtra[]>([]);
  const [idHabitacionSeleccionada, setIdHabitacionSeleccionada] = useState<string>("");

  const [nombres, setNombres] = useState("");
  const [apellidos, setApellidos] = useState("");
  const [correo, setCorreo] = useState("");
  const [telefono, setTelefono] = useState("");
  const [tipoDocumento, setTipoDocumento] = useState<TipoDocumentoHuesped>("CEDULA");
  const [numeroDocumento, setNumeroDocumento] = useState("");
  const [ciudad, setCiudad] = useState("");
  const [pais, setPais] = useState("Ecuador");
  const [solicitudesEspeciales, setSolicitudesEspeciales] = useState("");
  const [acompanantes, setAcompanantes] = useState<AcompananteReserva[]>([]);

  const [extrasSeleccionados, setExtrasSeleccionados] = useState<Record<string, number>>({});
  const [codigoCupon, setCodigoCupon] = useState("");
  const [cuponAplicado, setCuponAplicado] = useState<CuponAplicado | null>(null);
  const [errorCupon, setErrorCupon] = useState<string | null>(null);

  const [proveedorPago, setProveedorPago] = useState<ProveedorPagoReserva>("PAYPHONE");
  const [modalidadPago, setModalidadPago] = useState<ModalidadPagoReserva>("FULL");
  const [referenciaBancaria, setReferenciaBancaria] = useState("");
  const [urlComprobante, setUrlComprobante] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [errorEnvio, setErrorEnvio] = useState<string | null>(null);
  const [listaEsperaEnviada, setListaEsperaEnviada] = useState(false);

  const [usuarioPrevio, setUsuarioPrevio] = useState(session?.user ?? null);
  if (session?.user && session.user !== usuarioPrevio) {
    setUsuarioPrevio(session.user);
    const partes = (session.user.name || "").split(" ");
    if (!nombres) setNombres(partes[0] || "");
    if (!apellidos) setApellidos(partes.slice(1).join(" ") || "");
    if (!correo && session.user.email) setCorreo(session.user.email);
  }

  const aplicarDatosDisponibilidad = useCallback(
    (data: { nights: number; rooms?: ResultadoHabitacion[]; extras?: ServicioExtra[] }) => {
      setNoches(data.nights);
      setResultadosHabitacion(data.rooms || []);
      setServiciosExtra(data.extras || []);
      if (slugPreferido) {
        const coincidencia = (data.rooms || []).find(
          (r) => r.slug === slugPreferido && r.isAvailable
        );
        if (coincidencia) setIdHabitacionSeleccionada(coincidencia.id);
      }
    },
    [slugPreferido]
  );

  const construirConsultaDisponibilidad = useCallback(() => {
    return new URLSearchParams({
      checkIn: llegada,
      checkOut: salida,
      adults: String(adultos),
      children: String(ninos),
      rooms: String(cantidadHabitaciones),
    }).toString();
  }, [llegada, salida, adultos, ninos, cantidadHabitaciones]);

  const consultarDisponibilidad = useCallback(async () => {
    setCargandoDisponibilidad(true);
    try {
      const res = await fetch(`/api/availability?${construirConsultaDisponibilidad()}`);
      const data = await res.json();
      if (res.ok) {
        aplicarDatosDisponibilidad(data);
      }
    } finally {
      setCargandoDisponibilidad(false);
    }
  }, [construirConsultaDisponibilidad, aplicarDatosDisponibilidad]);

  useEffect(() => {
    let activo = true;
    const consulta = construirConsultaDisponibilidad();
    Promise.resolve().then(async () => {
      if (!activo) return;
      setCargandoDisponibilidad(true);
      try {
        const res = await fetch(`/api/availability?${consulta}`);
        const data = await res.json();
        if (res.ok && activo) {
          aplicarDatosDisponibilidad(data);
        }
      } finally {
        if (activo) setCargandoDisponibilidad(false);
      }
    });
    return () => {
      activo = false;
    };
  }, [construirConsultaDisponibilidad, aplicarDatosDisponibilidad]);

  const habitacionSeleccionada = resultadosHabitacion.find(
    (r) => r.id === idHabitacionSeleccionada
  );
  const subtotalHabitaciones = habitacionSeleccionada
    ? Number((habitacionSeleccionada.pricing.rawSubtotal * cantidadHabitaciones).toFixed(2))
    : 0;
  const descuentoPromo = habitacionSeleccionada
    ? Number((habitacionSeleccionada.pricing.promoDiscount * cantidadHabitaciones).toFixed(2))
    : 0;

  const totalExtras = serviciosExtra.reduce((acc, svc) => {
    const cantidad = extrasSeleccionados[svc.id] || 0;
    if (!cantidad) return acc;
    const multiplicador = svc.pricingUnit === "PER_NIGHT" ? noches : 1;
    return acc + svc.price * cantidad * multiplicador;
  }, 0);

  const descuentoCupon = cuponAplicado?.discountAmount ?? 0;
  const descuentoTotal = Number((descuentoPromo + descuentoCupon).toFixed(2));
  const baseImponible = Math.max(subtotalHabitaciones + totalExtras - descuentoTotal, 0);
  const tasaIva = Number(settings.tax_rate || 15);
  const montoIva = Number(((baseImponible * tasaIva) / 100).toFixed(2));
  const montoTotal = Number((baseImponible + montoIva).toFixed(2));
  const montoAnticipo = Number(
    ((montoTotal * Number(settings.deposit_percent || 30)) / 100).toFixed(2)
  );

  async function manejarValidacionCupon() {
    setErrorCupon(null);
    const res = await fetch("/api/coupons/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: codigoCupon, amount: subtotalHabitaciones }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErrorCupon(data.error || "Cupón inválido");
      setCuponAplicado(null);
    } else {
      setCuponAplicado(data);
    }
  }

  async function manejarListaEspera() {
    if (!correo || !nombres) {
      setErrorEnvio("Ingresa tu nombre y correo para anotarte en la lista de espera.");
      return;
    }
    const res = await fetch("/api/waitlist", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        guestName: `${nombres} ${apellidos}`.trim(),
        guestEmail: correo,
        guestPhone: telefono,
        checkIn: llegada,
        checkOut: salida,
        adults: adultos,
        children: ninos,
      }),
    });
    if (res.ok) setListaEsperaEnviada(true);
  }

  async function manejarConfirmacionReserva() {
    if (!habitacionSeleccionada) return;
    setEnviando(true);
    setErrorEnvio(null);

    try {
      const extrasPayload = Object.entries(extrasSeleccionados)
        .filter(([, cantidad]) => cantidad > 0)
        .map(([extraServiceId, quantity]) => ({ extraServiceId, quantity }));

      const resCrear = await fetch("/api/reservations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          roomTypeId: habitacionSeleccionada.id,
          roomsCount: cantidadHabitaciones,
          checkIn: llegada,
          checkOut: salida,
          adults: adultos,
          children: ninos,
          source: "WEB",
          guest: {
            firstName: nombres,
            lastName: apellidos || "-",
            email: correo,
            phone: telefono,
            documentType: tipoDocumento,
            documentNumber: numeroDocumento,
            city: ciudad,
            country: pais,
          },
          companions: acompanantes.filter((c) => c.fullName.trim().length >= 2),
          extras: extrasPayload,
          couponCode: cuponAplicado?.code,
          specialRequests: solicitudesEspeciales,
        }),
      });

      const datosCreados = await resCrear.json();
      if (!resCrear.ok) {
        setErrorEnvio(datosCreados.error || "No se pudo crear la reserva.");
        setEnviando(false);
        return;
      }

      const codigoReserva = datosCreados.reservation.code;

      const resPago = await fetch("/api/payments/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reservationCode: codigoReserva,
          provider: proveedorPago,
          paymentMode: modalidadPago,
          bankReference: proveedorPago === "BANK_TRANSFER" ? referenciaBancaria : undefined,
          proofUrl: proveedorPago === "BANK_TRANSFER" ? urlComprobante : undefined,
        }),
      });

      const datosPago = await resPago.json();
      if (!resPago.ok) {
        setErrorEnvio(datosPago.error || "Error al procesar el pago.");
        setEnviando(false);
        return;
      }

      if (datosPago.redirectUrl && datosPago.status === "REDIRECT") {
        window.location.href = datosPago.redirectUrl;
        return;
      }

      router.push(`/reservar/confirmacion/${codigoReserva}`);
    } catch {
      setErrorEnvio("Error de conexión al procesar la reserva.");
      setEnviando(false);
    }
  }

  return (
    <div className="space-y-8">
      <nav aria-label="Pasos de reserva" className="grid grid-cols-5 gap-2">
        {PASOS_ASISTENTE.map((p) => (
          <div
            key={p.numero}
            className={`rounded-xl border p-3 text-center text-xs sm:text-sm font-semibold transition ${
              paso === p.numero
                ? "border-primary bg-primary text-primary-foreground shadow-sm"
                : paso > p.numero
                ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                : "border-border bg-card text-muted-foreground"
            }`}
          >
            {p.titulo}
          </div>
        ))}
      </nav>

      {errorEnvio && (
        <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-600 flex items-center gap-2">
          <AlertCircle className="h-5 w-5 shrink-0" />
          <span>{errorEnvio}</span>
        </div>
      )}

      {paso === 1 && (
        <PasoSeleccionHabitacion
          llegada={llegada}
          alCambiarLlegada={setLlegada}
          salida={salida}
          alCambiarSalida={setSalida}
          adultos={adultos}
          alCambiarAdultos={setAdultos}
          ninos={ninos}
          alCambiarNinos={setNinos}
          cantidadHabitaciones={cantidadHabitaciones}
          alCambiarCantidadHabitaciones={setCantidadHabitaciones}
          cargandoDisponibilidad={cargandoDisponibilidad}
          alActualizarBusqueda={consultarDisponibilidad}
          noches={noches}
          resultadosHabitacion={resultadosHabitacion}
          idHabitacionSeleccionada={idHabitacionSeleccionada}
          alElegirHabitacion={(id) => {
            setIdHabitacionSeleccionada(id);
            setPaso(2);
          }}
          moneda={settings.currency}
          nombreHuesped={nombres}
          alCambiarNombreHuesped={setNombres}
          correoHuesped={correo}
          alCambiarCorreoHuesped={setCorreo}
          telefonoHuesped={telefono}
          alCambiarTelefonoHuesped={setTelefono}
          listaEsperaEnviada={listaEsperaEnviada}
          alUnirseListaEspera={manejarListaEspera}
        />
      )}

      {paso === 2 && (
        <PasoDatosHuesped
          nombres={nombres}
          alCambiarNombres={setNombres}
          apellidos={apellidos}
          alCambiarApellidos={setApellidos}
          correo={correo}
          alCambiarCorreo={setCorreo}
          telefono={telefono}
          alCambiarTelefono={setTelefono}
          tipoDocumento={tipoDocumento}
          alCambiarTipoDocumento={setTipoDocumento}
          numeroDocumento={numeroDocumento}
          alCambiarNumeroDocumento={setNumeroDocumento}
          ciudad={ciudad}
          alCambiarCiudad={setCiudad}
          pais={pais}
          alCambiarPais={setPais}
          acompanantes={acompanantes}
          alCambiarAcompanantes={setAcompanantes}
          solicitudesEspeciales={solicitudesEspeciales}
          alCambiarSolicitudesEspeciales={setSolicitudesEspeciales}
          alVolver={() => setPaso(1)}
          alContinuar={() => setPaso(3)}
        />
      )}

      {paso === 3 && (
        <PasoExtrasCupon
          serviciosExtra={serviciosExtra}
          extrasSeleccionados={extrasSeleccionados}
          alCambiarExtras={setExtrasSeleccionados}
          codigoCupon={codigoCupon}
          alCambiarCodigoCupon={setCodigoCupon}
          alValidarCupon={manejarValidacionCupon}
          errorCupon={errorCupon}
          cuponAplicado={cuponAplicado}
          moneda={settings.currency}
          alVolver={() => setPaso(2)}
          alContinuar={() => setPaso(4)}
        />
      )}

      {paso === 4 && habitacionSeleccionada && (
        <PasoResumenReserva
          settings={settings}
          habitacionSeleccionada={habitacionSeleccionada}
          cantidadHabitaciones={cantidadHabitaciones}
          llegada={llegada}
          salida={salida}
          noches={noches}
          adultos={adultos}
          ninos={ninos}
          nombres={nombres}
          apellidos={apellidos}
          tipoDocumento={tipoDocumento}
          numeroDocumento={numeroDocumento}
          subtotalHabitaciones={subtotalHabitaciones}
          totalExtras={totalExtras}
          descuentoTotal={descuentoTotal}
          tasaIva={tasaIva}
          montoIva={montoIva}
          montoTotal={montoTotal}
          montoAnticipo={montoAnticipo}
          alVolver={() => setPaso(3)}
          alContinuar={() => setPaso(5)}
        />
      )}

      {paso === 5 && (
        <PasoPagoConfirmacion
          settings={settings}
          modalidadPago={modalidadPago}
          alCambiarModalidadPago={setModalidadPago}
          proveedorPago={proveedorPago}
          alCambiarProveedorPago={setProveedorPago}
          referenciaBancaria={referenciaBancaria}
          alCambiarReferenciaBancaria={setReferenciaBancaria}
          urlComprobante={urlComprobante}
          alCambiarUrlComprobante={setUrlComprobante}
          montoTotal={montoTotal}
          montoAnticipo={montoAnticipo}
          enviando={enviando}
          alVolver={() => setPaso(4)}
          alConfirmarReserva={manejarConfirmacionReserva}
        />
      )}
    </div>
  );
}
