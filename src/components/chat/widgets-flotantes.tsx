"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  MessageCircle,
  Bot,
  X,
  Send,
  UserCheck,
  Sparkles,
  ExternalLink,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { normalizeWhatsAppLink } from "@/lib/utils";
import type { HotelSettingsMap } from "@/lib/settings";

interface MensajeChat {
  id: string;
  senderType: string;
  content: string;
  metadata?: string | null;
}

function obtenerClaveSesionChat(): string {
  if (typeof window === "undefined") return "";
  let clave = localStorage.getItem("hc_chat_session");
  if (!clave) {
    clave = `web_${Math.random().toString(36).slice(2, 11)}`;
    localStorage.setItem("hc_chat_session", clave);
  }
  return clave;
}

/**
 * Botones flotantes de WhatsApp y Asistente de Chat IA / en vivo para el sitio publico.
 */
export function WidgetsFlotantes({ settings }: { settings: HotelSettingsMap }) {
  const pathname = usePathname();
  const [abierto, setAbierto] = useState(false);
  const [mensajes, setMensajes] = useState<MensajeChat[]>([]);
  const [estadoChat, setEstadoChat] = useState("BOT");
  const [entrada, setEntrada] = useState("");
  const [enviando, setEnviando] = useState(false);

  const [prospectoCapturado, setProspectoCapturado] = useState(false);
  const [mostrarFormularioContacto, setMostrarFormularioContacto] = useState(false);
  const [nombreContacto, setNombreContacto] = useState("");
  const [correoContacto, setCorreoContacto] = useState("");
  const [telefonoContacto, setTelefonoContacto] = useState("");

  const referenciaScroll = useRef<HTMLDivElement>(null);
  const esPanelAdmin = pathname?.startsWith("/admin");

  useEffect(() => {
    const claveSesion = obtenerClaveSesionChat();
    if (!abierto || !claveSesion || esPanelAdmin) return;
    const cargar = () => {
      fetch(`/api/chat?sessionKey=${encodeURIComponent(claveSesion)}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (data) {
            setEstadoChat(data.status || "BOT");
            if (Array.isArray(data.messages) && data.messages.length > 0) {
              setMensajes(data.messages);
            } else {
              setMensajes([
                {
                  id: "welcome",
                  senderType: "BOT",
                  content: settings.ai_welcome_message,
                },
              ]);
            }
          }
        })
        .catch(() => {});
    };
    cargar();
    const id = setInterval(cargar, 3000);
    return () => clearInterval(id);
  }, [abierto, esPanelAdmin, settings.ai_welcome_message]);

  useEffect(() => {
    referenciaScroll.current?.scrollTo({
      top: referenciaScroll.current.scrollHeight,
      behavior: "smooth",
    });
  }, [mensajes, abierto]);

  if (esPanelAdmin) return null;

  const mensajeContexto = pathname?.startsWith("/habitaciones/")
    ? `Hola, quiero informacion sobre la habitacion ${pathname.split("/").pop()?.replace(/-/g, " ")} en ${settings.hotel_name}`
    : pathname?.startsWith("/reservar")
    ? `Hola, necesito ayuda con mi reserva en ${settings.hotel_name}`
    : `Hola, quiero informacion sobre ${settings.hotel_name}`;

  const enlaceWhatsapp = normalizeWhatsAppLink(settings.hotel_whatsapp, mensajeContexto);

  async function enviarMensaje(e: React.FormEvent) {
    e.preventDefault();
    const claveSesion = obtenerClaveSesionChat();
    if (!entrada.trim() || !claveSesion) return;
    const texto = entrada.trim();
    setEntrada("");
    setEnviando(true);
    setMensajes((prev) => [
      ...prev,
      { id: `tmp-${Date.now()}`, senderType: "GUEST", content: texto },
    ]);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionKey: claveSesion,
          action: "MESSAGE",
          message: texto,
          currentPage: pathname,
        }),
      });
      const data = await res.json();
      if (data.botReply) {
        setMensajes((prev) => [...prev, data.botReply]);
      }
    } finally {
      setEnviando(false);
    }
  }

  async function solicitarAsesorHumano() {
    const claveSesion = obtenerClaveSesionChat();
    if (!claveSesion) return;
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sessionKey: claveSesion,
        action: "ESCALATE_HUMAN",
        currentPage: pathname,
      }),
    });
    const data = await res.json();
    setEstadoChat("WAITING_AGENT");
    if (data.message) {
      setMensajes((prev) => [...prev, data.message]);
    }
  }

  async function guardarContacto(e: React.FormEvent) {
    e.preventDefault();
    const claveSesion = obtenerClaveSesionChat();
    if (!claveSesion || !nombreContacto) return;
    await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sessionKey: claveSesion,
        action: "CAPTURE_LEAD",
        currentPage: pathname,
        lead: { name: nombreContacto, email: correoContacto, phone: telefonoContacto },
      }),
    });
    setProspectoCapturado(true);
    setMostrarFormularioContacto(false);
  }

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end gap-3">
      {abierto && (
        <div
          role="dialog"
          aria-label={settings.ai_assistant_name}
          className="w-[340px] sm:w-[380px] h-[500px] rounded-3xl border border-border bg-card shadow-2xl flex flex-col overflow-hidden"
        >
          <div className="bg-primary text-primary-foreground p-4 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-full bg-white/15 flex items-center justify-center">
                <Bot className="h-5 w-5" />
              </div>
              <div className="leading-tight">
                <p className="font-bold text-sm">{settings.ai_assistant_name}</p>
                <p className="text-[11px] opacity-85">
                  {estadoChat === "OPEN"
                    ? "En linea con Asesor"
                    : estadoChat === "WAITING_AGENT"
                    ? "Conectando con recepcion..."
                    : "Asistente IA 24/7"}
                </p>
              </div>
            </div>
            <button
              type="button"
              aria-label="Cerrar chat"
              onClick={() => setAbierto(false)}
              className="rounded-full p-1 hover:bg-white/15"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div
            ref={referenciaScroll}
            className="flex-1 overflow-y-auto p-4 space-y-3 bg-background/50 text-sm"
          >
            {mensajes.map((m) => {
              let accionMeta: { type?: string; url?: string; label?: string } | null = null;
              if (m.metadata) {
                try {
                  accionMeta = JSON.parse(m.metadata);
                } catch {
                  accionMeta = null;
                }
              }
              const esHuesped = m.senderType === "GUEST";
              const esSistema = m.senderType === "SYSTEM";
              return (
                <div
                  key={m.id}
                  className={`flex flex-col ${
                    esHuesped ? "items-end" : esSistema ? "items-center" : "items-start"
                  }`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 whitespace-pre-line text-xs leading-relaxed ${
                      esHuesped
                        ? "bg-primary text-primary-foreground"
                        : esSistema
                        ? "bg-amber-500/15 text-amber-800 dark:text-amber-200 border border-amber-500/30 text-center"
                        : "bg-card border border-border text-foreground shadow-sm"
                    }`}
                  >
                    {m.content}
                  </div>
                  {accionMeta?.url && (
                    <Link
                      href={accionMeta.url}
                      className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-primary hover:underline"
                    >
                      {accionMeta.label || "Ir ahora"} <ExternalLink className="h-3 w-3" />
                    </Link>
                  )}
                </div>
              );
            })}
          </div>

          <div className="px-3 py-2 border-t border-border bg-card flex flex-wrap gap-1.5 justify-between items-center">
            <button
              type="button"
              onClick={solicitarAsesorHumano}
              className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-muted hover:bg-muted/80"
            >
              <UserCheck className="h-3 w-3 text-primary" /> Hablar con un asesor
            </button>
            <div className="flex gap-1.5">
              {!prospectoCapturado && (
                <button
                  type="button"
                  onClick={() => setMostrarFormularioContacto(!mostrarFormularioContacto)}
                  className="text-[11px] font-semibold px-2.5 py-1 rounded-full border border-border hover:bg-muted"
                >
                  Dejar mis datos
                </button>
              )}
              <a
                href={enlaceWhatsapp}
                target="_blank"
                rel="noreferrer"
                className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-emerald-600 text-white hover:bg-emerald-700"
              >
                WhatsApp
              </a>
            </div>
          </div>

          {mostrarFormularioContacto && (
            <form onSubmit={guardarContacto} className="p-3 border-t border-border bg-muted/40 space-y-2">
              <Input
                required
                placeholder="Tu nombre"
                value={nombreContacto}
                onChange={(e) => setNombreContacto(e.target.value)}
                className="h-8 text-xs"
              />
              <div className="flex gap-2">
                <Input
                  type="email"
                  placeholder="Correo"
                  value={correoContacto}
                  onChange={(e) => setCorreoContacto(e.target.value)}
                  className="h-8 text-xs"
                />
                <Input
                  placeholder="Telefono"
                  value={telefonoContacto}
                  onChange={(e) => setTelefonoContacto(e.target.value)}
                  className="h-8 text-xs"
                />
              </div>
              <Button type="submit" size="sm" className="w-full h-8 text-xs">
                Guardar contacto
              </Button>
            </form>
          )}

          <form onSubmit={enviarMensaje} className="p-3 border-t border-border flex gap-2 bg-card">
            <Input
              value={entrada}
              onChange={(e) => setEntrada(e.target.value)}
              placeholder="Pregunta sobre tarifas, fechas o codigo..."
              className="h-9 text-xs"
            />
            <Button type="submit" size="icon" className="h-9 w-9 shrink-0" disabled={enviando}>
              <Send className="h-4 w-4" />
            </Button>
          </form>
        </div>
      )}

      <div className="flex items-center gap-2.5">
        <a
          href={enlaceWhatsapp}
          target="_blank"
          rel="noreferrer"
          aria-label="Chatear por WhatsApp"
          className="h-12 px-4 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg flex items-center gap-2 text-xs font-bold transition hover:scale-105"
        >
          <MessageCircle className="h-5 w-5" />
          <span className="hidden sm:inline">WhatsApp</span>
        </a>

        <button
          type="button"
          onClick={() => setAbierto(!abierto)}
          aria-label="Abrir asistente de Hospedaje Caballerito"
          className="h-13 w-13 rounded-full bg-primary hover:opacity-95 text-primary-foreground shadow-xl flex items-center justify-center transition hover:scale-105 relative"
        >
          <Sparkles className="h-6 w-6" />
        </button>
      </div>
    </div>
  );
}
