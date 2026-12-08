"use client";

import React, { useState, useEffect } from "react";
import { ChevronLeft, ChevronRight, X, Maximize2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export interface GalleryItem {
  id: string;
  url: string;
  alt: string;
  roomName: string;
}

export function GalleryLightbox({ images }: { images: GalleryItem[] }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  useEffect(() => {
    if (!lightboxOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightboxOpen(false);
      if (e.key === "ArrowRight") setActiveIndex((i) => (i + 1) % images.length);
      if (e.key === "ArrowLeft") setActiveIndex((i) => (i - 1 + images.length) % images.length);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightboxOpen, images.length]);

  if (images.length === 0) return null;

  const current = images[activeIndex];

  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="mb-8 flex items-end justify-between gap-4">
        <div>
          <h2 className="text-3xl font-extrabold tracking-tight">
            Galería Fotográfica
          </h2>
          <p className="text-muted-foreground mt-1">
            Nuestros espacios cálidos en madera amazónica y entornos naturales.
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="icon"
            aria-label="Imagen anterior"
            onClick={() => setActiveIndex((i) => (i - 1 + images.length) % images.length)}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button
            variant="outline"
            size="icon"
            aria-label="Siguiente imagen"
            onClick={() => setActiveIndex((i) => (i + 1) % images.length)}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Main Carousel Image */}
      <div className="relative overflow-hidden rounded-3xl border border-border bg-card shadow-md aspect-[16/8]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={current.url}
          alt={current.alt}
          className="h-full w-full object-cover transition duration-500 cursor-pointer"
          onClick={() => setLightboxOpen(true)}
        />
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent p-6 flex items-end justify-between text-white">
          <div>
            <p className="text-xs uppercase tracking-wider text-amber-300 font-semibold">
              {current.roomName}
            </p>
            <p className="text-base font-medium">{current.alt}</p>
          </div>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => setLightboxOpen(true)}
          >
            <Maximize2 className="h-4 w-4" /> Ampliar
          </Button>
        </div>
      </div>

      {/* Thumbnails */}
      <div className="mt-4 grid grid-cols-3 sm:grid-cols-6 gap-3">
        {images.slice(0, 6).map((img, idx) => (
          <button
            key={img.id}
            type="button"
            onClick={() => setActiveIndex(idx)}
            aria-label={`Ver ${img.alt}`}
            className={`overflow-hidden rounded-xl border-2 aspect-video transition ${
              idx === activeIndex
                ? "border-primary ring-2 ring-primary/30"
                : "border-transparent opacity-70 hover:opacity-100"
            }`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={img.url} alt={img.alt} className="h-full w-full object-cover" />
          </button>
        ))}
      </div>

      {/* Lightbox Modal */}
      {lightboxOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Visor de fotografía"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4"
        >
          <button
            type="button"
            aria-label="Cerrar visor"
            onClick={() => setLightboxOpen(false)}
            className="absolute top-4 right-4 rounded-full bg-white/10 p-2 text-white hover:bg-white/20"
          >
            <X className="h-6 w-6" />
          </button>

          <button
            type="button"
            aria-label="Anterior"
            onClick={() => setActiveIndex((i) => (i - 1 + images.length) % images.length)}
            className="absolute left-4 rounded-full bg-white/10 p-3 text-white hover:bg-white/20"
          >
            <ChevronLeft className="h-6 w-6" />
          </button>

          <div className="max-w-5xl max-h-[85vh] flex flex-col items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={current.url}
              alt={current.alt}
              className="max-h-[75vh] w-auto rounded-2xl object-contain"
            />
            <p className="text-sm text-white/90">
              {current.roomName} — {current.alt} ({activeIndex + 1}/{images.length})
            </p>
          </div>

          <button
            type="button"
            aria-label="Siguiente"
            onClick={() => setActiveIndex((i) => (i + 1) % images.length)}
            className="absolute right-4 rounded-full bg-white/10 p-3 text-white hover:bg-white/20"
          >
            <ChevronRight className="h-6 w-6" />
          </button>
        </div>
      )}
    </section>
  );
}
