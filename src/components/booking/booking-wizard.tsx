"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import {
  Calendar,
  Users,
  BedDouble,
  CheckCircle2,
  Plus,
  Trash2,
  CreditCard,
  Building2,
  Wallet,
  Loader2,
  Tag,
  AlertCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/lib/utils";
import type { HotelSettingsMap } from "@/lib/settings";

interface RoomResult {
  id: string;
  name: string;
  slug: string;
  shortDesc: string;
  maxGuests: number;
  bedConfig: string;
  images: Array<{ url: string; alt: string }>;
  availableCount: number;
  isAvailable: boolean;
  fitsCapacity: boolean;
  pricing: {
    nights: number;
    rawSubtotal: number;
    promoDiscount: number;
    appliedPromoTitle: string | null;
    averageNightlyRate: number;
  };
}

interface ExtraSvc {
  id: string;
  name: string;
  description: string;
  category: string;
  price: number;
  pricingUnit: string;
}

function addDaysIso(days: number) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().split("T")[0];
}

export function BookingWizard({ settings }: { settings: HotelSettingsMap }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data: session } = useSession();

  const [step, setStep] = useState(1);
  const [checkIn, setCheckIn] = useState(searchParams.get("checkIn") || addDaysIso(1));
  const [checkOut, setCheckOut] = useState(searchParams.get("checkOut") || addDaysIso(3));
  const [adults, setAdults] = useState(Number(searchParams.get("adults") || 2));
  const [children, setChildren] = useState(Number(searchParams.get("children") || 0));
  const [roomsCount, setRoomsCount] = useState(Number(searchParams.get("rooms") || 1));
  const preferredSlug = searchParams.get("roomType");

  const [loadingAvail, setLoadingAvail] = useState(false);
  const [nights, setNights] = useState(2);
  const [roomResults, setRoomResults] = useState<RoomResult[]>([]);
  const [extrasList, setExtrasList] = useState<ExtraSvc[]>([]);
  const [selectedRoomId, setSelectedRoomId] = useState<string>("");

  // Step 2: Guest & companions
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [documentType, setDocumentType] = useState<"CEDULA" | "PASAPORTE" | "RUC">("CEDULA");
  const [documentNumber, setDocumentNumber] = useState("");
  const [city, setCity] = useState("");
  const [country, setCountry] = useState("Ecuador");
  const [specialRequests, setSpecialRequests] = useState("");
  const [companions, setCompanions] = useState<
    Array<{ fullName: string; documentType: string; documentNumber: string; isChild: boolean }>
  >([]);

  // Step 3: Extras & coupon
  const [selectedExtras, setSelectedExtras] = useState<Record<string, number>>({});
  const [couponInput, setCouponInput] = useState("");
  const [couponApplied, setCouponApplied] = useState<{
    code: string;
    description: string;
    discountAmount: number;
  } | null>(null);
  const [couponError, setCouponError] = useState<string | null>(null);

  // Step 5: Payment
  const [provider, setProvider] = useState<
    "STRIPE" | "PAYPHONE" | "PAYPAL" | "BANK_TRANSFER" | "HOTEL_CASH"
  >("PAYPHONE");
  const [paymentMode, setPaymentMode] = useState<"FULL" | "DEPOSIT">("FULL");
  const [bankReference, setBankReference] = useState("");
  const [proofUrl, setProofUrl] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Waitlist
  const [waitlistSent, setWaitlistSent] = useState(false);

  const [prevSessionUser, setPrevSessionUser] = useState(session?.user ?? null);
  if (session?.user && session.user !== prevSessionUser) {
    setPrevSessionUser(session.user);
    const parts = (session.user.name || "").split(" ");
    if (!firstName) setFirstName(parts[0] || "");
    if (!lastName) setLastName(parts.slice(1).join(" ") || "");
    if (!email && session.user.email) setEmail(session.user.email);
  }

  const applyAvailabilityData = useCallback(
    (data: { nights: number; rooms?: RoomResult[]; extras?: ExtraSvc[] }) => {
      setNights(data.nights);
      setRoomResults(data.rooms || []);
      setExtrasList(data.extras || []);
      if (preferredSlug) {
        const match = (data.rooms || []).find(
          (r: RoomResult) => r.slug === preferredSlug && r.isAvailable
        );
        if (match) setSelectedRoomId(match.id);
      }
    },
    [preferredSlug]
  );

  const buildAvailabilityQuery = useCallback(() => {
    return new URLSearchParams({
      checkIn,
      checkOut,
      adults: String(adults),
      children: String(children),
      rooms: String(roomsCount),
    }).toString();
  }, [checkIn, checkOut, adults, children, roomsCount]);

  const fetchAvailability = useCallback(async () => {
    setLoadingAvail(true);
    try {
      const res = await fetch(`/api/availability?${buildAvailabilityQuery()}`);
      const data = await res.json();
      if (res.ok) {
        applyAvailabilityData(data);
      }
    } finally {
      setLoadingAvail(false);
    }
  }, [buildAvailabilityQuery, applyAvailabilityData]);

  useEffect(() => {
    let active = true;
    const query = buildAvailabilityQuery();
    Promise.resolve().then(async () => {
      if (!active) return;
      setLoadingAvail(true);
      try {
        const res = await fetch(`/api/availability?${query}`);
        const data = await res.json();
        if (res.ok && active) {
          applyAvailabilityData(data);
        }
      } finally {
        if (active) setLoadingAvail(false);
      }
    });
    return () => {
      active = false;
    };
  }, [buildAvailabilityQuery, applyAvailabilityData]);

  const selectedRoom = roomResults.find((r) => r.id === selectedRoomId);
  const roomsSubtotal = selectedRoom
    ? Number((selectedRoom.pricing.rawSubtotal * roomsCount).toFixed(2))
    : 0;
  const promoDiscount = selectedRoom
    ? Number((selectedRoom.pricing.promoDiscount * roomsCount).toFixed(2))
    : 0;

  const extrasTotal = extrasList.reduce((acc, svc) => {
    const qty = selectedExtras[svc.id] || 0;
    if (!qty) return acc;
    const mult = svc.pricingUnit === "PER_NIGHT" ? nights : 1;
    return acc + svc.price * qty * mult;
  }, 0);

  const couponDiscount = couponApplied?.discountAmount ?? 0;
  const totalDiscount = Number((promoDiscount + couponDiscount).toFixed(2));
  const taxable = Math.max(roomsSubtotal + extrasTotal - totalDiscount, 0);
  const taxRate = Number(settings.tax_rate || 15);
  const taxAmount = Number(((taxable * taxRate) / 100).toFixed(2));
  const totalAmount = Number((taxable + taxAmount).toFixed(2));
  const depositAmount = Number(
    ((totalAmount * Number(settings.deposit_percent || 30)) / 100).toFixed(2)
  );

  async function handleValidateCoupon() {
    setCouponError(null);
    const res = await fetch("/api/coupons/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: couponInput, amount: roomsSubtotal }),
    });
    const data = await res.json();
    if (!res.ok) {
      setCouponError(data.error || "Cupón inválido");
      setCouponApplied(null);
    } else {
      setCouponApplied(data);
    }
  }

  async function handleJoinWaitlist() {
    if (!email || !firstName) {
      setSubmitError("Ingresa tu nombre y correo para anotarte en la lista de espera.");
      return;
    }
    const res = await fetch("/api/waitlist", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        guestName: `${firstName} ${lastName}`.trim(),
        guestEmail: email,
        guestPhone: phone,
        checkIn,
        checkOut,
        adults,
        children,
      }),
    });
    if (res.ok) setWaitlistSent(true);
  }

  async function handleCompleteBooking() {
    if (!selectedRoom) return;
    setSubmitting(true);
    setSubmitError(null);

    try {
      const extrasPayload = Object.entries(selectedExtras)
        .filter(([, qty]) => qty > 0)
        .map(([extraServiceId, quantity]) => ({ extraServiceId, quantity }));

      const resCreate = await fetch("/api/reservations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          roomTypeId: selectedRoom.id,
          roomsCount,
          checkIn,
          checkOut,
          adults,
          children,
          source: "WEB",
          guest: {
            firstName,
            lastName: lastName || "-",
            email,
            phone,
            documentType,
            documentNumber,
            city,
            country,
          },
          companions: companions.filter((c) => c.fullName.trim().length >= 2),
          extras: extrasPayload,
          couponCode: couponApplied?.code,
          specialRequests,
        }),
      });

      const createdData = await resCreate.json();
      if (!resCreate.ok) {
        setSubmitError(createdData.error || "No se pudo crear la reserva.");
        setSubmitting(false);
        return;
      }

      const code = createdData.reservation.code;

      const payRes = await fetch("/api/payments/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reservationCode: code,
          provider,
          paymentMode,
          bankReference: provider === "BANK_TRANSFER" ? bankReference : undefined,
          proofUrl: provider === "BANK_TRANSFER" ? proofUrl : undefined,
        }),
      });

      const payData = await payRes.json();
      if (!payRes.ok) {
        setSubmitError(payData.error || "Error al procesar el pago.");
        setSubmitting(false);
        return;
      }

      if (payData.redirectUrl && payData.status === "REDIRECT") {
        window.location.href = payData.redirectUrl;
        return;
      }

      router.push(`/reservar/confirmacion/${code}`);
    } catch {
      setSubmitError("Error de conexión al procesar la reserva.");
      setSubmitting(false);
    }
  }

  const steps = [
    { num: 1, title: "1. Habitación" },
    { num: 2, title: "2. Huésped" },
    { num: 3, title: "3. Extras" },
    { num: 4, title: "4. Resumen" },
    { num: 5, title: "5. Pago" },
  ];

  const anyAvailable = roomResults.some((r) => r.isAvailable);

  return (
    <div className="space-y-8">
      {/* Stepper */}
      <nav aria-label="Pasos de reserva" className="grid grid-cols-5 gap-2">
        {steps.map((s) => (
          <div
            key={s.num}
            className={`rounded-xl border p-3 text-center text-xs sm:text-sm font-semibold transition ${
              step === s.num
                ? "border-primary bg-primary text-primary-foreground shadow-sm"
                : step > s.num
                ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                : "border-border bg-card text-muted-foreground"
            }`}
          >
            {s.title}
          </div>
        ))}
      </nav>

      {submitError && (
        <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-600 flex items-center gap-2">
          <AlertCircle className="h-5 w-5 shrink-0" />
          <span>{submitError}</span>
        </div>
      )}

      {/* STEP 1: Search & Room Selection */}
      {step === 1 && (
        <div className="space-y-6">
          <Card>
            <CardContent className="p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
              <div className="space-y-1">
                <Label className="flex items-center gap-1.5 text-xs">
                  <Calendar className="h-3.5 w-3.5 text-primary" /> Llegada
                </Label>
                <Input type="date" value={checkIn} onChange={(e) => setCheckIn(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label className="flex items-center gap-1.5 text-xs">
                  <Calendar className="h-3.5 w-3.5 text-primary" /> Salida
                </Label>
                <Input type="date" min={checkIn} value={checkOut} onChange={(e) => setCheckOut(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label className="flex items-center gap-1.5 text-xs">
                  <Users className="h-3.5 w-3.5 text-primary" /> Adultos / Niños
                </Label>
                <div className="flex gap-2">
                  <Select value={adults} onChange={(e) => setAdults(Number(e.target.value))}>
                    {[1, 2, 3, 4, 5, 6].map((n) => (
                      <option key={n} value={n}>{n} Ad.</option>
                    ))}
                  </Select>
                  <Select value={children} onChange={(e) => setChildren(Number(e.target.value))}>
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
                <Select value={roomsCount} onChange={(e) => setRoomsCount(Number(e.target.value))}>
                  {[1, 2, 3, 4].map((n) => (
                    <option key={n} value={n}>{n} Habitación(es)</option>
                  ))}
                </Select>
              </div>
              <Button type="button" onClick={fetchAvailability} disabled={loadingAvail}>
                {loadingAvail ? <Loader2 className="h-4 w-4 animate-spin" /> : "Actualizar Búsqueda"}
              </Button>
            </CardContent>
          </Card>

          {loadingAvail ? (
            <div className="py-12 text-center text-muted-foreground">
              Verificando disponibilidad en tiempo real...
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {roomResults.map((rt) => (
                <Card
                  key={rt.id}
                  className={`overflow-hidden transition ${
                    selectedRoomId === rt.id
                      ? "ring-2 ring-primary border-primary"
                      : ""
                  } ${!rt.isAvailable ? "opacity-65" : ""}`}
                >
                  <div className="grid grid-cols-1 sm:grid-cols-5 h-full">
                    <div className="sm:col-span-2 h-48 sm:h-auto">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={rt.images[0]?.url || "https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=800&q=80"}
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
                              ? `Cap. máx ${rt.maxGuests}/hab`
                              : "Agotada"}
                          </Badge>
                          {rt.pricing.appliedPromoTitle && (
                            <Badge variant="accent">Promo aplicada</Badge>
                          )}
                        </div>
                        <h3 className="font-bold text-lg">{rt.name}</h3>
                        <p className="text-xs text-muted-foreground">{rt.shortDesc}</p>
                        <p className="text-xs text-muted-foreground">
                          {rt.bedConfig} • Hasta {rt.maxGuests} huéspedes
                        </p>
                      </div>

                      <div className="flex items-end justify-between border-t border-border pt-3">
                        <div>
                          <p className="text-xs text-muted-foreground">
                            {nights} noches × {roomsCount} hab.
                          </p>
                          <p className="text-xl font-extrabold text-primary">
                            {formatCurrency(
                              (rt.pricing.rawSubtotal - rt.pricing.promoDiscount) * roomsCount,
                              settings.currency
                            )}
                          </p>
                        </div>
                        <Button
                          type="button"
                          disabled={!rt.isAvailable}
                          variant={selectedRoomId === rt.id ? "accent" : "default"}
                          onClick={() => {
                            setSelectedRoomId(rt.id);
                            setStep(2);
                          }}
                        >
                          {selectedRoomId === rt.id ? "Seleccionada" : "Elegir"}
                        </Button>
                      </div>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}

          {!loadingAvail && !anyAvailable && (
            <Card className="p-6 space-y-4 border-amber-500/30 bg-amber-500/5">
              <h3 className="font-bold text-lg">
                ¿Sin disponibilidad para estas fechas? Únete a la Lista de Espera
              </h3>
              {waitlistSent ? (
                <p className="text-sm text-emerald-600 font-semibold">
                  ✓ Te registramos en la lista de espera. Te avisaremos apenas se libere una habitación.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <Input
                    placeholder="Tu nombre"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                  />
                  <Input
                    type="email"
                    placeholder="Tu correo"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                  <Input
                    placeholder="WhatsApp (+593...)"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                  <Button type="button" variant="accent" onClick={handleJoinWaitlist}>
                    Anotarme en Espera
                  </Button>
                </div>
              )}
            </Card>
          )}
        </div>
      )}

      {/* STEP 2: Guest & Companions */}
      {step === 2 && (
        <Card>
          <CardHeader>
            <CardTitle>Datos del Huésped Principal y Acompañantes</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Nombres *</Label>
                <Input required value={firstName} onChange={(e) => setFirstName(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Apellidos *</Label>
                <Input required value={lastName} onChange={(e) => setLastName(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Correo electrónico *</Label>
                <Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Teléfono / WhatsApp *</Label>
                <Input required value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+593991234567" />
              </div>
              <div className="space-y-1.5">
                <Label>Tipo de Documento</Label>
                <Select
                  value={documentType}
                  onChange={(e) => setDocumentType(e.target.value as "CEDULA" | "PASAPORTE" | "RUC")}
                >
                  <option value="CEDULA">Cédula de Identidad</option>
                  <option value="PASAPORTE">Pasaporte</option>
                  <option value="RUC">RUC (para factura empresarial)</option>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Número de Documento *</Label>
                <Input required value={documentNumber} onChange={(e) => setDocumentNumber(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Ciudad de origen</Label>
                <Input value={city} onChange={(e) => setCity(e.target.value)} placeholder="Ej. Cuenca / Quito" />
              </div>
              <div className="space-y-1.5">
                <Label>País</Label>
                <Input value={country} onChange={(e) => setCountry(e.target.value)} />
              </div>
            </div>

            <div className="space-y-3 border-t border-border pt-4">
              <div className="flex items-center justify-between">
                <h4 className="font-semibold text-sm">Acompañantes (opcional)</h4>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setCompanions([
                      ...companions,
                      { fullName: "", documentType: "CEDULA", documentNumber: "", isChild: false },
                    ])
                  }
                >
                  <Plus className="h-4 w-4" /> Agregar Acompañante
                </Button>
              </div>
              {companions.map((comp, idx) => (
                <div key={idx} className="grid grid-cols-1 sm:grid-cols-4 gap-2 items-center rounded-xl border border-border p-3">
                  <Input
                    placeholder="Nombre completo"
                    value={comp.fullName}
                    onChange={(e) => {
                      const next = [...companions];
                      next[idx].fullName = e.target.value;
                      setCompanions(next);
                    }}
                  />
                  <Select
                    value={comp.documentType}
                    onChange={(e) => {
                      const next = [...companions];
                      next[idx].documentType = e.target.value;
                      setCompanions(next);
                    }}
                  >
                    <option value="CEDULA">Cédula</option>
                    <option value="PASAPORTE">Pasaporte</option>
                  </Select>
                  <Input
                    placeholder="Nro. documento"
                    value={comp.documentNumber}
                    onChange={(e) => {
                      const next = [...companions];
                      next[idx].documentNumber = e.target.value;
                      setCompanions(next);
                    }}
                  />
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-xs flex items-center gap-1.5">
                      <input
                        type="checkbox"
                        checked={comp.isChild}
                        onChange={(e) => {
                          const next = [...companions];
                          next[idx].isChild = e.target.checked;
                          setCompanions(next);
                        }}
                      />
                      Menor
                    </label>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      onClick={() => setCompanions(companions.filter((_, i) => i !== idx))}
                    >
                      <Trash2 className="h-4 w-4 text-red-500" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>

            <div className="space-y-1.5">
              <Label>Solicitudes especiales (hora de llegada, alergias, cama extra)</Label>
              <Textarea
                value={specialRequests}
                onChange={(e) => setSpecialRequests(e.target.value)}
                placeholder="Ej. Llegaremos desde Macas a las 16:00, habitación en planta baja si es posible."
              />
            </div>

            <div className="flex justify-between">
              <Button type="button" variant="outline" onClick={() => setStep(1)}>
                ← Volver
              </Button>
              <Button
                type="button"
                disabled={!firstName || !email || !documentNumber}
                onClick={() => setStep(3)}
              >
                Continuar a Extras →
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* STEP 3: Extras & Coupons */}
      {step === 3 && (
        <Card>
          <CardHeader>
            <CardTitle>Servicios Adicionales y Cupón de Descuento</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {extrasList.map((svc) => {
                const qty = selectedExtras[svc.id] || 0;
                return (
                  <div
                    key={svc.id}
                    className="rounded-2xl border border-border p-4 flex items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <p className="font-bold text-sm">{svc.name}</p>
                      <p className="text-xs text-muted-foreground">{svc.description}</p>
                      <p className="text-xs font-semibold text-primary">
                        {formatCurrency(svc.price, settings.currency)}{" "}
                        <span className="text-muted-foreground font-normal">
                          ({svc.pricingUnit === "PER_NIGHT" ? "por noche" : svc.pricingUnit === "PER_PERSON" ? "por persona" : "por estadía"})
                        </span>
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        size="icon"
                        variant="outline"
                        onClick={() =>
                          setSelectedExtras({
                            ...selectedExtras,
                            [svc.id]: Math.max(qty - 1, 0),
                          })
                        }
                      >
                        -
                      </Button>
                      <span className="w-6 text-center font-bold text-sm">{qty}</span>
                      <Button
                        type="button"
                        size="icon"
                        variant="outline"
                        onClick={() =>
                          setSelectedExtras({ ...selectedExtras, [svc.id]: qty + 1 })
                        }
                      >
                        +
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="rounded-2xl border border-border bg-muted/40 p-4 space-y-2">
              <Label className="flex items-center gap-1.5">
                <Tag className="h-4 w-4 text-accent" /> ¿Tienes un código promocional? (Ej. AMAZONIA10)
              </Label>
              <div className="flex gap-2 max-w-md">
                <Input
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value)}
                  placeholder="Código de cupón"
                />
                <Button type="button" variant="secondary" onClick={handleValidateCoupon}>
                  Aplicar
                </Button>
              </div>
              {couponError && <p className="text-xs text-red-600">{couponError}</p>}
              {couponApplied && (
                <p className="text-xs text-emerald-600 font-semibold">
                  ✓ Cupón {couponApplied.code} aplicado: -{formatCurrency(couponApplied.discountAmount, settings.currency)} ({couponApplied.description})
                </p>
              )}
            </div>

            <div className="flex justify-between">
              <Button type="button" variant="outline" onClick={() => setStep(2)}>
                ← Volver
              </Button>
              <Button type="button" onClick={() => setStep(4)}>
                Revisar Resumen →
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* STEP 4: Summary */}
      {step === 4 && selectedRoom && (
        <Card>
          <CardHeader>
            <CardTitle>Resumen de tu Estadía en {settings.hotel_name}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
              <div className="space-y-2 rounded-2xl border border-border p-4">
                <h4 className="font-bold text-primary">Detalles de Reserva</h4>
                <p><strong>Habitación:</strong> {selectedRoom.name} × {roomsCount}</p>
                <p><strong>Check-in:</strong> {checkIn} (desde {settings.check_in_time})</p>
                <p><strong>Check-out:</strong> {checkOut} (hasta {settings.check_out_time})</p>
                <p><strong>Duración:</strong> {nights} noches • {adults} adultos, {children} niños</p>
                <p><strong>Titular:</strong> {firstName} {lastName} ({documentType}: {documentNumber})</p>
              </div>

              <div className="space-y-2 rounded-2xl border border-border p-4 bg-muted/30">
                <h4 className="font-bold text-primary">Desglose Económico ({settings.currency})</h4>
                <div className="flex justify-between">
                  <span>Alojamiento ({nights} noches)</span>
                  <span>{formatCurrency(roomsSubtotal, settings.currency)}</span>
                </div>
                {extrasTotal > 0 && (
                  <div className="flex justify-between">
                    <span>Extras y servicios</span>
                    <span>{formatCurrency(extrasTotal, settings.currency)}</span>
                  </div>
                )}
                {totalDiscount > 0 && (
                  <div className="flex justify-between text-emerald-600 font-semibold">
                    <span>Descuentos aplicados</span>
                    <span>-{formatCurrency(totalDiscount, settings.currency)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>IVA ({taxRate}%)</span>
                  <span>{formatCurrency(taxAmount, settings.currency)}</span>
                </div>
                <div className="border-t border-border pt-2 flex justify-between text-lg font-extrabold">
                  <span>Total a Pagar</span>
                  <span className="text-primary">{formatCurrency(totalAmount, settings.currency)}</span>
                </div>
                <p className="text-xs text-muted-foreground">
                  Anticipo mínimo requerido ({settings.deposit_percent}%):{" "}
                  <strong>{formatCurrency(depositAmount, settings.currency)}</strong>
                </p>
              </div>
            </div>

            <div className="flex justify-between">
              <Button type="button" variant="outline" onClick={() => setStep(3)}>
                ← Volver
              </Button>
              <Button type="button" variant="accent" onClick={() => setStep(5)}>
                Ir al Pago →
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* STEP 5: Payment */}
      {step === 5 && (
        <Card>
          <CardHeader>
            <CardTitle>Forma de Pago Segura</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => setPaymentMode("FULL")}
                className={`p-4 rounded-2xl border text-left transition ${
                  paymentMode === "FULL"
                    ? "border-primary bg-primary/10"
                    : "border-border"
                }`}
              >
                <p className="font-bold">Pago Total (100%)</p>
                <p className="text-xl font-extrabold text-primary">
                  {formatCurrency(totalAmount, settings.currency)}
                </p>
              </button>
              <button
                type="button"
                onClick={() => setPaymentMode("DEPOSIT")}
                className={`p-4 rounded-2xl border text-left transition ${
                  paymentMode === "DEPOSIT"
                    ? "border-primary bg-primary/10"
                    : "border-border"
                }`}
              >
                <p className="font-bold">Anticipo ({settings.deposit_percent}%)</p>
                <p className="text-xl font-extrabold text-accent">
                  {formatCurrency(depositAmount, settings.currency)}
                </p>
                <p className="text-xs text-muted-foreground">Saldo al llegar al hotel</p>
              </button>
            </div>

            <div className="space-y-2">
              <Label>Selecciona tu método de pago</Label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {[
                  { id: "PAYPHONE", label: "PayPhone Ecuador", sub: "Tarjetas locales e internacionales", icon: Wallet },
                  { id: "STRIPE", label: "Tarjeta (Stripe)", sub: "Visa / Mastercard / Amex", icon: CreditCard },
                  { id: "PAYPAL", label: "PayPal", sub: "Pago internacional rápido", icon: Wallet },
                  { id: "BANK_TRANSFER", label: "Transferencia Bancaria", sub: "Sube tu comprobante", icon: Building2 },
                  { id: "HOTEL_CASH", label: "Pago en el Hotel", sub: "Reserva con garantía", icon: CheckCircle2 },
                ].map((m) => {
                  const Icon = m.icon;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setProvider(m.id as typeof provider)}
                      className={`p-4 rounded-2xl border text-left space-y-1 transition ${
                        provider === m.id
                          ? "border-primary bg-primary/10 ring-1 ring-primary"
                          : "border-border hover:bg-muted/50"
                      }`}
                    >
                      <Icon className="h-5 w-5 text-primary" />
                      <p className="font-bold text-sm">{m.label}</p>
                      <p className="text-xs text-muted-foreground">{m.sub}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            {provider === "BANK_TRANSFER" && (
              <div className="rounded-2xl border border-border bg-muted/40 p-4 space-y-3">
                <p className="text-sm font-semibold">
                  Datos para Transferencia / Depósito:
                </p>
                <p className="text-xs text-muted-foreground">
                  {String(settings.bank_account_info || "Banco Pichincha • Cuenta Corriente • Hospedaje Caballerito")}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label>Número de Comprobante / Referencia *</Label>
                    <Input
                      required
                      value={bankReference}
                      onChange={(e) => setBankReference(e.target.value)}
                      placeholder="Ej. 8839201"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>URL o enlace del comprobante (opcional)</Label>
                    <Input
                      value={proofUrl}
                      onChange={(e) => setProofUrl(e.target.value)}
                      placeholder="https://..."
                    />
                  </div>
                </div>
              </div>
            )}

            <p className="text-xs text-muted-foreground">
              🔒 Seguridad PCI-DSS: Nunca almacenamos números completos ni códigos CVV de tu tarjeta en nuestros servidores.
            </p>

            <div className="flex justify-between">
              <Button type="button" variant="outline" onClick={() => setStep(4)}>
                ← Volver
              </Button>
              <Button
                type="button"
                variant="accent"
                size="lg"
                disabled={submitting || (provider === "BANK_TRANSFER" && !bankReference)}
                onClick={handleCompleteBooking}
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                Confirmar y Completar Reserva
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
