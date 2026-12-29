"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  MessageSquare,
  Send,
  UserCheck,
  CheckCircle2,
  Bot,
  Users,
  StickyNote,
  Search,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { coincideBusqueda, formatDateEC } from "@/lib/utils";
import { traducirCanalChat, traducirEstadoChat, traducirRemitenteChat } from "@/lib/estados-es";

interface Conversation {
  id: string;
  sessionKey: string;
  channel: string;
  status: string;
  guestName: string | null;
  guestEmail: string | null;
  guestPhone: string | null;
  assignedTo: { id: string; name: string } | null;
  lastMessageAt: string;
  messages: Array<{
    id: string;
    senderType: string;
    content: string;
    isInternalNote: boolean;
    createdAt: string;
  }>;
}

const QUICK_REPLIES = [
  "¡Hola! Bienvenido a Hospedaje Caballerito en Logroño. ¿Para que fechas buscas hospedaje?",
  "Nuestro Check-in es desde las 14:00 y el Check-out hasta las 12:00. Incluye desayuno amazonico.",
  "Puedes reservar directo en nuestra web con tarjeta, PayPhone o transferencia bancaria.",
];

export default function AdminChatPage() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [leads, setLeads] = useState<Array<{ id: string; name: string; email: string | null; phone: string | null; source: string; createdAt: string }>>([]);
  const [metrics, setMetrics] = useState({
    totalConversations: 0,
    waitingAgent: 0,
    whatsappThreads: 0,
    totalBotMsgs: 0,
    totalLeads: 0,
  });
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");
  const [isInternalNote, setIsInternalNote] = useState(false);
  const [agentStatus, setAgentStatus] = useState<"ONLINE" | "AWAY">("ONLINE");
  const [busquedaChat, setBusquedaChat] = useState("");
  const [filtroCanalChat, setFiltroCanalChat] = useState("ALL");
  const [filtroEstadoChat, setFiltroEstadoChat] = useState("ALL");

  const conversacionesFiltradas = useMemo(
    () =>
      conversations.filter((c) => {
        if (filtroCanalChat !== "ALL" && c.channel !== filtroCanalChat) return false;
        if (filtroEstadoChat !== "ALL" && c.status !== filtroEstadoChat) return false;
        return coincideBusqueda(
          [
            c.guestName,
            c.guestEmail,
            c.guestPhone,
            c.sessionKey,
            c.assignedTo?.name,
            traducirCanalChat(c.channel),
            traducirEstadoChat(c.status),
          ],
          busquedaChat
        );
      }),
    [conversations, busquedaChat, filtroCanalChat, filtroEstadoChat]
  );

  const applyChatData = useCallback((data: {
    conversations?: Conversation[];
    leads?: Array<{ id: string; name: string; email: string | null; phone: string | null; source: string; createdAt: string }>;
    metrics?: typeof metrics;
  }) => {
    setConversations(data.conversations || []);
    setLeads(data.leads || []);
    if (data.metrics) setMetrics(data.metrics);
    if (data.conversations?.[0]?.id) {
      const firstId = data.conversations[0].id;
      setSelectedId((prev) => prev || firstId);
    }
  }, []);

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/chat");
    if (res.ok) {
      applyChatData(await res.json());
    }
  }, [applyChatData]);

  useEffect(() => {
    let active = true;
    const sync = async () => {
      const res = await fetch("/api/admin/chat");
      if (res.ok && active) {
        applyChatData(await res.json());
      }
    };
    void sync();
    const id = setInterval(sync, 4000);
    return () => {
      active = false;
      clearInterval(id);
    };
  }, [applyChatData]);

  const activeConv = conversations.find((c) => c.id === selectedId);

  async function sendReply(e: React.FormEvent) {
    e.preventDefault();
    if (!activeConv || !replyText.trim()) return;
    await fetch("/api/admin/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        conversationId: activeConv.id,
        content: replyText,
        isInternalNote,
      }),
    });
    setReplyText("");
    setIsInternalNote(false);
    load();
  }

  async function convAction(action: "ASSIGN_TO_ME" | "RESOLVE") {
    if (!activeConv) return;
    await fetch("/api/admin/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ conversationId: activeConv.id, action }),
    });
    load();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold flex items-center gap-2">
            <MessageSquare className="h-6 w-6 text-primary" /> Bandeja Unificada: Chat en Vivo, IA y WhatsApp
          </h1>
          <p className="text-sm text-muted-foreground">
            Atiende chats escalados del bot, mensajes de WhatsApp Cloud API y prospectos capturados.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant={agentStatus === "ONLINE" ? "default" : "outline"}
            onClick={() => setAgentStatus(agentStatus === "ONLINE" ? "AWAY" : "ONLINE")}
          >
            Estado Agente: {agentStatus === "ONLINE" ? "🟢 En linea" : "🟡 Ausente"}
          </Button>
        </div>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Card className="p-4">
          <p className="text-xs text-muted-foreground">Conversaciones</p>
          <p className="text-2xl font-extrabold">{metrics.totalConversations}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-muted-foreground">En espera de asesor</p>
          <p className="text-2xl font-extrabold text-amber-600">{metrics.waitingAgent}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-muted-foreground flex items-center gap-1">
            <Bot className="h-3.5 w-3.5" /> Respuestas IA
          </p>
          <p className="text-2xl font-extrabold text-primary">{metrics.totalBotMsgs}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-muted-foreground flex items-center gap-1">
            <Users className="h-3.5 w-3.5" /> Prospectos Capturados
          </p>
          <p className="text-2xl font-extrabold">{metrics.totalLeads}</p>
        </Card>
      </div>

      {/* Inbox Split */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-1">
          <CardHeader className="space-y-2">
            <CardTitle className="text-sm">
              Conversaciones ({conversacionesFiltradas.length} de {conversations.length})
            </CardTitle>
            <div className="relative">
              <Search className="h-3.5 w-3.5 absolute left-3 top-3 text-muted-foreground" />
              <Input
                placeholder="Buscar conversacion..."
                value={busquedaChat}
                onChange={(e) => setBusquedaChat(e.target.value)}
                className="pl-8 h-9 text-xs"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Select
                value={filtroCanalChat}
                onChange={(e) => setFiltroCanalChat(e.target.value)}
                className="h-8 text-xs"
              >
                <option value="ALL">Canal: Todos</option>
                <option value="AI_WIDGET">Asistente IA</option>
                <option value="LIVE_CHAT">Chat en vivo</option>
                <option value="WHATSAPP">WhatsApp</option>
              </Select>
              <Select
                value={filtroEstadoChat}
                onChange={(e) => setFiltroEstadoChat(e.target.value)}
                className="h-8 text-xs"
              >
                <option value="ALL">Estado: Todos</option>
                <option value="BOT">Asistente IA</option>
                <option value="WAITING_AGENT">Esperando asesor</option>
                <option value="OPEN">En atencion</option>
                <option value="RESOLVED">Resuelta</option>
                <option value="CLOSED">Cerrada</option>
              </Select>
            </div>
          </CardHeader>
          <CardContent className="space-y-2 max-h-[480px] overflow-y-auto">
            {conversacionesFiltradas.length === 0 ? (
              <p className="text-xs text-muted-foreground">No hay conversaciones que coincidan con el filtro.</p>
            ) : (
              conversacionesFiltradas.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setSelectedId(c.id)}
                  className={`w-full text-left rounded-xl border p-3 transition text-xs space-y-1 ${
                    selectedId === c.id ? "border-primary bg-primary/10" : "border-border hover:bg-muted/40"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold truncate">
                      {c.guestName || c.guestPhone || c.sessionKey}
                    </span>
                    <Badge variant={c.channel === "WHATSAPP" ? "success" : "secondary"}>
                      {traducirCanalChat(c.channel)}
                    </Badge>
                  </div>
                  <div className="flex justify-between text-muted-foreground">
                    <span>{traducirEstadoChat(c.status)}</span>
                    <span>{c.assignedTo?.name || "Sin asignar"}</span>
                  </div>
                </button>
              ))
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-2 flex flex-col">
          <CardHeader className="border-b border-border flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-base">
                {activeConv ? activeConv.guestName || activeConv.sessionKey : "Selecciona una conversacion"}
              </CardTitle>
              {activeConv?.guestEmail && (
                <p className="text-xs text-muted-foreground">
                  {activeConv.guestEmail} • {activeConv.guestPhone}
                </p>
              )}
            </div>
            {activeConv && (
              <div className="flex gap-2">
                <Button size="sm" variant="outline" onClick={() => convAction("ASSIGN_TO_ME")}>
                  <UserCheck className="h-3.5 w-3.5" /> Asignarme
                </Button>
                <Button size="sm" variant="default" onClick={() => convAction("RESOLVE")}>
                  <CheckCircle2 className="h-3.5 w-3.5" /> Resolver
                </Button>
              </div>
            )}
          </CardHeader>
          <CardContent className="flex-1 flex flex-col justify-between p-4 space-y-4">
            <div className="space-y-2 max-h-[320px] overflow-y-auto">
              {activeConv?.messages.map((m) => (
                <div
                  key={m.id}
                  className={`rounded-xl p-3 text-xs ${
                    m.isInternalNote
                      ? "bg-amber-500/15 border border-amber-500/30 text-amber-900 dark:text-amber-200"
                      : m.senderType === "AGENT"
                      ? "bg-primary/15 border border-primary/25 ml-8"
                      : m.senderType === "BOT"
                      ? "bg-muted ml-4"
                      : "bg-card border border-border mr-8"
                  }`}
                >
                  <div className="flex justify-between text-[10px] font-bold opacity-75 mb-1">
                    <span>
                      {m.isInternalNote ? "📌 NOTA INTERNA" : traducirRemitenteChat(m.senderType)}
                    </span>
                    <span>{formatDateEC(m.createdAt)}</span>
                  </div>
                  <p className="whitespace-pre-line">{m.content}</p>
                </div>
              ))}
            </div>

            {activeConv && (
              <div className="space-y-2 border-t border-border pt-3">
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_REPLIES.map((qr, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setReplyText(qr)}
                      className="text-[11px] px-2.5 py-1 rounded-full border border-border hover:bg-muted truncate max-w-[230px]"
                    >
                      ⚡ {qr}
                    </button>
                  ))}
                </div>
                <form onSubmit={sendReply} className="flex gap-2 items-center">
                  <Button
                    type="button"
                    size="sm"
                    variant={isInternalNote ? "accent" : "outline"}
                    onClick={() => setIsInternalNote(!isInternalNote)}
                    title="Alternar nota interna"
                  >
                    <StickyNote className="h-4 w-4" />
                  </Button>
                  <Input
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder={
                      isInternalNote
                        ? "Escribir nota interna (solo visible para equipo)..."
                        : "Responder al huesped..."
                    }
                  />
                  <Button type="submit" size="icon">
                    <Send className="h-4 w-4" />
                  </Button>
                </form>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Leads */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Prospectos Capturados por el Asistente ({leads.length})</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-xs">
          {leads.map((l) => (
            <div key={l.id} className="flex justify-between border-b border-border/50 pb-2">
              <span>
                <strong>{l.name}</strong> — {l.email || "Sin correo"} • {l.phone || "Sin telefono"}
              </span>
              <span className="text-muted-foreground">{formatDateEC(l.createdAt)}</span>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
