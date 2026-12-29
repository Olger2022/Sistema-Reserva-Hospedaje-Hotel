"use client";

import React, { useState } from "react";
import { ChevronDown } from "lucide-react";

export interface ElementoPreguntaFrecuente {
  id: string;
  question: string;
  answer: string;
  category: string;
}

/**
 * Acordeon de preguntas frecuentes sobre reservas, pagos y estadia.
 */
export function SeccionPreguntasFrecuentes({ faqs }: { faqs: ElementoPreguntaFrecuente[] }) {
  const [idAbierto, setIdAbierto] = useState<string | null>(faqs[0]?.id ?? null);

  return (
    <section className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="text-center mb-10">
        <h2 className="text-3xl font-extrabold tracking-tight">
          Preguntas Frecuentes
        </h2>
        <p className="text-muted-foreground mt-2">
          Resolvemos tus dudas sobre reservas, pagos y estadia en Logroño.
        </p>
      </div>

      <div className="space-y-3">
        {faqs.map((faq) => {
          const abierto = idAbierto === faq.id;
          return (
            <div
              key={faq.id}
              className="rounded-2xl border border-border bg-card overflow-hidden"
            >
              <button
                type="button"
                aria-expanded={abierto}
                onClick={() => setIdAbierto(abierto ? null : faq.id)}
                className="w-full flex items-center justify-between gap-4 p-5 text-left font-semibold hover:bg-muted/50 transition"
              >
                <span>{faq.question}</span>
                <ChevronDown
                  className={`h-5 w-5 shrink-0 text-primary transition-transform ${
                    abierto ? "rotate-180" : ""
                  }`}
                />
              </button>
              {abierto && (
                <div className="px-5 pb-5 text-sm text-muted-foreground leading-relaxed border-t border-border/50 pt-3">
                  {faq.answer}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
