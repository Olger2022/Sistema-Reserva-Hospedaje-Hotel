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

interface ChatMsg {
  id: string;
  senderType: string;
  content: string;
  metadata?: string | null;
}

function getChatSessionKey(): string {
  if (typeof window === "undefined") return "";
  let key = localStorage.getItem("hc_chat_session");
  if (!key) {
    key = `web_${Math.random().toString(36).slice(2, 11)}`;
    localStorage.setItem("hc_chat_session", key);
  }
  return key;
}

export function FloatingWidgets({ settings }: { settings: HotelSettingsMap }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [chatStatus, setChatStatus] = useState("BOT");
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);

  // Lead form
  const [leadCaptured, setLeadCaptured] = useState(false);
  const [showLeadForm, setShowLeadForm] = useState(false);
  const [leadName, setLeadName] = useState("");
  const [leadEmail, setLeadEmail] = useState("");
  const [leadPhone, setLeadPhone] = useState("");

  const scrollRef = useRef<HTMLDivElement>(null);

  // Hide widgets inside admin panel
  const isAdmin = pathname?.startsWith("/admin");

  useEffect(() => {
    const sessionKey = getChatSessionKey();
    if (!open || !sessionKey || isAdmin) return;
    const load = () => {
      fetch(`/api/chat?sessionKey=${encodeURIComponent(sessionKey)}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (data) {
            setChatStatus(data.status || "BOT");
            if (Array.isArray(data.messages) && data.messages.length > 0) {
              setMessages(data.messages);
            } else {
              setMessages([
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
    load();
    const id = setInterval(load, 3000);
    return () => clearInterval(id);
  }, [open, isAdmin, settings.ai_welcome_message]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, open]);

  if (isAdmin) return null;

  const pageContextMsg = pathname?.startsWith("/habitaciones/")
    ? `Hola, quiero información sobre la habitación ${pathname.split("/").pop()?.replace(/-/g, " ")} en ${settings.hotel_name}`
    : pathname?.startsWith("/reservar")
    ? `Hola, necesito ayuda con mi reserva en ${settings.hotel_name}`
    : `Hola, quiero información sobre ${settings.hotel_name}`;

  const whatsappUrl = normalizeWhatsAppLink(settings.hotel_whatsapp, pageContextMsg);

  async function sendMessage(e: React.FormEvent) {
    e.preventDefault();
    const sessionKey = getChatSessionKey();
    if (!input.trim() || !sessionKey) return;
    const text = input.trim();
    setInput("");
    setSending(true);
    setMessages((prev) => [
      ...prev,
      { id: `tmp-${Date.now()}`, senderType: "GUEST", content: text },
    ]);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionKey,
          action: "MESSAGE",
          message: text,
          currentPage: pathname,
        }),
      });
      const data = await res.json();
      if (data.botReply) {
        setMessages((prev) => [...prev, data.botReply]);
      }
    } finally {
      setSending(false);
    }
  }

  async function escalateToHuman() {
    const sessionKey = getChatSessionKey();
    if (!sessionKey) return;
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sessionKey,
        action: "ESCALATE_HUMAN",
        currentPage: pathname,
      }),
    });
    const data = await res.json();
    setChatStatus("WAITING_AGENT");
    if (data.message) {
      setMessages((prev) => [...prev, data.message]);
    }
  }

  async function saveLead(e: React.FormEvent) {
    e.preventDefault();
    const sessionKey = getChatSessionKey();
    if (!sessionKey || !leadName) return;
    await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sessionKey,
        action: "CAPTURE_LEAD",
        currentPage: pathname,
        lead: { name: leadName, email: leadEmail, phone: leadPhone },
      }),
    });
    setLeadCaptured(true);
    setShowLeadForm(false);
  }

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end gap-3">
      {/* Chatbot / Live Chat Window */}
      {open && (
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
                  {chatStatus === "OPEN"
                    ? "En línea con Asesor"
                    : chatStatus === "WAITING_AGENT"
                    ? "Conectando con recepción..."
                    : "Asistente IA 24/7"}
                </p>
              </div>
            </div>
            <button
              type="button"
              aria-label="Cerrar chat"
              onClick={() => setOpen(false)}
              className="rounded-full p-1 hover:bg-white/15"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3 bg-background/50 text-sm">
            {messages.map((m) => {
              let actionMeta: { type?: string; url?: string; label?: string } | null = null;
              if (m.metadata) {
                try {
                  actionMeta = JSON.parse(m.metadata);
                } catch {
                  actionMeta = null;
                }
              }
              const isGuest = m.senderType === "GUEST";
              const isSystem = m.senderType === "SYSTEM";
              return (
                <div
                  key={m.id}
                  className={`flex flex-col ${
                    isGuest ? "items-end" : isSystem ? "items-center" : "items-start"
                  }`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 whitespace-pre-line text-xs leading-relaxed ${
                      isGuest
                        ? "bg-primary text-primary-foreground"
                        : isSystem
                        ? "bg-amber-500/15 text-amber-800 dark:text-amber-200 border border-amber-500/30 text-center"
                        : "bg-card border border-border text-foreground shadow-sm"
                    }`}
                  >
                    {m.content}
                  </div>
                  {actionMeta?.url && (
                    <Link
                      href={actionMeta.url}
                      className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-primary hover:underline"
                    >
                      {actionMeta.label || "Ir ahora"} <ExternalLink className="h-3 w-3" />
                    </Link>
                  )}
                </div>
              );
            })}
          </div>

          {/* Quick Actions & Lead Capture */}
          <div className="px-3 py-2 border-t border-border bg-card flex flex-wrap gap-1.5 justify-between items-center">
            <button
              type="button"
              onClick={escalateToHuman}
              className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-muted hover:bg-muted/80"
            >
              <UserCheck className="h-3 w-3 text-primary" /> Hablar con un asesor
            </button>
            <div className="flex gap-1.5">
              {!leadCaptured && (
                <button
                  type="button"
                  onClick={() => setShowLeadForm(!showLeadForm)}
                  className="text-[11px] font-semibold px-2.5 py-1 rounded-full border border-border hover:bg-muted"
                >
                  Dejar mis datos
                </button>
              )}
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noreferrer"
                className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-emerald-600 text-white hover:bg-emerald-700"
              >
                WhatsApp
              </a>
            </div>
          </div>

          {showLeadForm && (
            <form onSubmit={saveLead} className="p-3 border-t border-border bg-muted/40 space-y-2">
              <Input
                required
                placeholder="Tu nombre"
                value={leadName}
                onChange={(e) => setLeadName(e.target.value)}
                className="h-8 text-xs"
              />
              <div className="flex gap-2">
                <Input
                  type="email"
                  placeholder="Correo"
                  value={leadEmail}
                  onChange={(e) => setLeadEmail(e.target.value)}
                  className="h-8 text-xs"
                />
                <Input
                  placeholder="Teléfono"
                  value={leadPhone}
                  onChange={(e) => setLeadPhone(e.target.value)}
                  className="h-8 text-xs"
                />
              </div>
              <Button type="submit" size="sm" className="w-full h-8 text-xs">
                Guardar contacto
              </Button>
            </form>
          )}

          <form onSubmit={sendMessage} className="p-3 border-t border-border flex gap-2 bg-card">
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Pregunta sobre tarifas, fechas o código..."
              className="h-9 text-xs"
            />
            <Button type="submit" size="icon" className="h-9 w-9 shrink-0" disabled={sending}>
              <Send className="h-4 w-4" />
            </Button>
          </form>
        </div>
      )}

      {/* Floating Buttons */}
      <div className="flex items-center gap-2.5">
        <a
          href={whatsappUrl}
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
          onClick={() => setOpen(!open)}
          aria-label="Abrir asistente de Hospedaje Caballerito"
          className="h-13 w-13 rounded-full bg-primary hover:opacity-95 text-primary-foreground shadow-xl flex items-center justify-center transition hover:scale-105 relative"
        >
          <Sparkles className="h-6 w-6" />
        </button>
      </div>
    </div>
  );
}
