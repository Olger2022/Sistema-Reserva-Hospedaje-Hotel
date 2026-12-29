"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { FileText, Star, Plus, MessageSquare, Search } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Select, Textarea } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { coincideBusqueda } from "@/lib/utils";
import { traducirEstadoResena } from "@/lib/estados-es";

export default function AdminContentPage() {
  const [reviews, setReviews] = useState<Array<{ id: string; authorName: string; rating: number; comment: string; status: string; adminReply: string | null }>>([]);
  const [posts, setPosts] = useState<Array<{ id: string; title: string; category: string; slug: string }>>([]);
  const [faqs, setFaqs] = useState<Array<{ id: string; question: string; answer: string }>>([]);
  const [templates, setTemplates] = useState<Array<{ id: string; code: string; name: string; channel: string; body: string }>>([]);

  const [blogForm, setBlogForm] = useState({ title: "", category: "Turismo Amazonico", content: "" });
  const [faqForm, setFaqForm] = useState({ question: "", answer: "" });
  const [replyText, setReplyText] = useState<Record<string, string>>({});
  const [busquedaCont, setBusquedaCont] = useState("");
  const [filtroEstadoResena, setFiltroEstadoResena] = useState("ALL");

  const resenasFiltradas = useMemo(
    () =>
      reviews.filter((rev) => {
        if (filtroEstadoResena !== "ALL" && rev.status !== filtroEstadoResena) return false;
        return coincideBusqueda([rev.authorName, rev.comment, traducirEstadoResena(rev.status)], busquedaCont);
      }),
    [reviews, busquedaCont, filtroEstadoResena]
  );

  const postsFiltrados = useMemo(
    () => posts.filter((p) => coincideBusqueda([p.title, p.category], busquedaCont)),
    [posts, busquedaCont]
  );

  const faqsFiltradas = useMemo(
    () => faqs.filter((f) => coincideBusqueda([f.question, f.answer], busquedaCont)),
    [faqs, busquedaCont]
  );

  const applyContentData = useCallback((data: {
    reviews?: typeof reviews;
    posts?: typeof posts;
    faqs?: typeof faqs;
    templates?: typeof templates;
  }) => {
    setReviews(data.reviews || []);
    setPosts(data.posts || []);
    setFaqs(data.faqs || []);
    setTemplates(data.templates || []);
  }, []);

  async function load() {
    const res = await fetch("/api/admin/content");
    if (res.ok) {
      applyContentData(await res.json());
    }
  }

  useEffect(() => {
    let active = true;
    fetch("/api/admin/content")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && active) applyContentData(data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [applyContentData]);

  async function moderateReview(id: string, status: string) {
    await fetch("/api/admin/content", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "REVIEW", id, status, adminReply: replyText[id] }),
    });
    load();
  }

  async function createBlog(e: React.FormEvent) {
    e.preventDefault();
    await fetch("/api/admin/content", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "BLOG", ...blogForm }),
    });
    setBlogForm({ title: "", category: "Turismo Amazonico", content: "" });
    load();
  }

  async function createFaq(e: React.FormEvent) {
    e.preventDefault();
    await fetch("/api/admin/content", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "FAQ", ...faqForm }),
    });
    setFaqForm({ question: "", answer: "" });
    load();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold flex items-center gap-2">
            <FileText className="h-6 w-6 text-primary" /> Contenido, Reseñas, Blog y Plantillas
          </h1>
          <p className="text-sm text-muted-foreground">
            Modera opiniones de huespedes, publica articulos de Logroño, edita FAQs y plantillas de comunicacion.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <div className="relative w-full sm:w-56">
            <Search className="h-4 w-4 absolute left-3 top-3 text-muted-foreground" />
            <Input
              placeholder="Buscar reseña, blog o FAQ..."
              value={busquedaCont}
              onChange={(e) => setBusquedaCont(e.target.value)}
              className="pl-9"
            />
          </div>
          <Select
            value={filtroEstadoResena}
            onChange={(e) => setFiltroEstadoResena(e.target.value)}
            className="w-full sm:w-44"
          >
            <option value="ALL">Reseñas: Todas</option>
            <option value="PENDING">Pendientes</option>
            <option value="APPROVED">Aprobadas</option>
            <option value="REJECTED">Ocultas</option>
          </Select>
        </div>
      </div>

      {/* Reviews */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Star className="h-4 w-4 text-amber-500" /> Moderacion de Reseñas ({resenasFiltradas.length} de {reviews.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {resenasFiltradas.map((rev) => (
            <div key={rev.id} className="rounded-xl border border-border p-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="font-bold">{rev.authorName} ({rev.rating}★)</span>
                <Badge variant={rev.status === "APPROVED" ? "success" : "warning"}>
                  {traducirEstadoResena(rev.status)}
                </Badge>
              </div>
              <p className="text-muted-foreground">{rev.comment}</p>
              <div className="flex gap-2">
                <Input
                  placeholder="Respuesta oficial del hotel..."
                  value={replyText[rev.id] ?? rev.adminReply ?? ""}
                  onChange={(e) => setReplyText({ ...replyText, [rev.id]: e.target.value })}
                />
                <Button size="sm" onClick={() => moderateReview(rev.id, "APPROVED")}>Aprobar / Responder</Button>
                <Button size="sm" variant="destructive" onClick={() => moderateReview(rev.id, "REJECTED")}>Ocultar</Button>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Blog */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Blog & Noticias ({posts.length})</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={createBlog} className="space-y-2">
              <Input
                required
                placeholder="Titulo del articulo"
                value={blogForm.title}
                onChange={(e) => setBlogForm({ ...blogForm, title: e.target.value })}
              />
              <Textarea
                required
                placeholder="Contenido del articulo..."
                value={blogForm.content}
                onChange={(e) => setBlogForm({ ...blogForm, content: e.target.value })}
              />
              <Button type="submit" size="sm">
                <Plus className="h-4 w-4" /> Publicar Articulo
              </Button>
            </form>
            <div className="space-y-1 text-xs">
              {postsFiltrados.map((p) => (
                <div key={p.id} className="border-b border-border/50 py-1.5 flex justify-between">
                  <span className="font-semibold">{p.title}</span>
                  <Badge variant="secondary">{p.category}</Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* FAQs */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Preguntas Frecuentes ({faqs.length})</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={createFaq} className="space-y-2">
              <Input
                required
                placeholder="Pregunta frecuente"
                value={faqForm.question}
                onChange={(e) => setFaqForm({ ...faqForm, question: e.target.value })}
              />
              <Textarea
                required
                placeholder="Respuesta oficial (usada tambien por el Chatbot IA)"
                value={faqForm.answer}
                onChange={(e) => setFaqForm({ ...faqForm, answer: e.target.value })}
              />
              <Button type="submit" size="sm">
                <Plus className="h-4 w-4" /> Agregar FAQ
              </Button>
            </form>
            <div className="space-y-2 text-xs">
              {faqsFiltradas.map((f) => (
                <div key={f.id} className="border-b border-border/50 pb-1.5">
                  <p className="font-bold">{f.question}</p>
                  <p className="text-muted-foreground">{f.answer}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Templates */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <MessageSquare className="h-4 w-4 text-primary" /> Plantillas de WhatsApp y Correo
          </CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          {templates.map((t) => (
            <div key={t.id} className="rounded-xl border border-border p-3 space-y-1">
              <div className="flex justify-between">
                <span className="font-bold">{t.name}</span>
                <Badge>{t.channel}</Badge>
              </div>
              <p className="text-muted-foreground">{t.body}</p>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
