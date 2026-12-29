"use client";

import React, { useEffect, useState } from "react";
import { Settings, Save, Loader2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";

interface SettingItem {
  id: string;
  key: string;
  value: string;
  group: string;
  label: string | null;
}

export default function AdminSettingsPage() {
  const [settings, setSettings] = useState<SettingItem[]>([]);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/admin/settings")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) setSettings(d.settings || []);
      });
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    const res = await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        updates: settings.map((s) => ({ key: s.key, value: s.value })),
      }),
    });
    if (res.ok) setMsg("Configuracion global de Hospedaje Caballerito guardada.");
    setSaving(false);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold flex items-center gap-2">
          <Settings className="h-6 w-6 text-primary" /> Configuracion Integral del Hotel
        </h1>
        <p className="text-sm text-muted-foreground">
          Edita datos del hotel, WhatsApp oficial, IVA (15%), anticipo, horarios, IA y parametros SRI sin tocar codigo.
        </p>
      </div>

      {msg && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-700 dark:text-emerald-300">
          {msg}
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Parametros en Base de Datos (Tabla Setting)</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {settings.map((s, idx) => (
              <div key={s.key} className="space-y-1">
                <Label className="text-xs">
                  {s.label || s.key}{" "}
                  <span className="text-[10px] text-muted-foreground font-mono">({s.group})</span>
                </Label>
                <Input
                  value={s.value}
                  onChange={(e) => {
                    const next = [...settings];
                    next[idx] = { ...s, value: e.target.value };
                    setSettings(next);
                  }}
                />
              </div>
            ))}
          </CardContent>
        </Card>

        <Button type="submit" size="lg" disabled={saving}>
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          Guardar Toda la Configuracion
        </Button>
      </form>
    </div>
  );
}
