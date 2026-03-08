"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { X, ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface ImageGalleryProps {
  images: string[];
  alt: string;
  className?: string;
}

function ImageGallery({ images, alt, className }: ImageGalleryProps) {
  const [mainIndex, setMainIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);
  const dragStartX = useRef<number | null>(null);

  // Show at most 2 thumbnails (indices 1 and 2, or wrap)
  const thumb1 = (mainIndex + 1) % images.length;
  const thumb2 = (mainIndex + 2) % images.length;

  const openLightbox = (index: number) => {
    setLightboxIndex(index);
    setLightboxOpen(true);
  };

  const closeLightbox = useCallback(() => setLightboxOpen(false), []);

  const prevLightbox = useCallback(() => {
    setLightboxIndex((i) => (i - 1 + images.length) % images.length);
  }, [images.length]);

  const nextLightbox = useCallback(() => {
    setLightboxIndex((i) => (i + 1) % images.length);
  }, [images.length]);

  useEffect(() => {
    if (!lightboxOpen) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeLightbox();
      if (e.key === "ArrowLeft") prevLightbox();
      if (e.key === "ArrowRight") nextLightbox();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [lightboxOpen, closeLightbox, prevLightbox, nextLightbox]);

  if (!images.length) return null;

  return (
    <>
      {/* Gallery grid */}
      <div className={cn("flex gap-2 h-[420px]", className)}>
        {/* Main image — 60% */}
        <div
          className="relative flex-[3] cursor-pointer overflow-hidden rounded-[2px]"
          onClick={() => openLightbox(mainIndex)}
        >
          <Image
            src={images[mainIndex]}
            alt={`${alt} — main`}
            fill
            className="object-cover transition-transform duration-500 hover:scale-105"
            sizes="(max-width: 768px) 100vw, 60vw"
            priority
          />
          {/* Mobile prev/next tap zones */}
          <button
            className="md:hidden absolute left-0 inset-y-0 w-1/3 z-10"
            onClick={(e) => {
              e.stopPropagation();
              setMainIndex((i) => (i - 1 + images.length) % images.length);
            }}
          />
          <button
            className="md:hidden absolute right-0 inset-y-0 w-1/3 z-10"
            onClick={(e) => {
              e.stopPropagation();
              setMainIndex((i) => (i + 1) % images.length);
            }}
          />
        </div>

        {/* Thumbnails — 40%, hidden on mobile */}
        {images.length > 1 && (
          <div className="hidden md:flex flex-[2] flex-col gap-2">
            {[thumb1, thumb2].map((idx) => (
              <div
                key={idx}
                className={cn(
                  "relative flex-1 cursor-pointer overflow-hidden rounded-[2px]",
                  "border border-transparent hover:border-emerald/30 transition-all"
                )}
                onClick={() => {
                  setMainIndex(idx);
                  openLightbox(idx);
                }}
              >
                <Image
                  src={images[idx]}
                  alt={`${alt} — ${idx + 1}`}
                  fill
                  className="object-cover transition-transform duration-500 hover:scale-105"
                  sizes="40vw"
                />
                {/* "View all" overlay on last thumb */}
                {idx === thumb2 && images.length > 3 && (
                  <div className="absolute inset-0 bg-near-black/60 flex items-center justify-center">
                    <span className="font-sans text-xs text-off-white/80 tracking-widest uppercase">
                      +{images.length - 3} more
                    </span>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Lightbox */}
      <AnimatePresence>
        {lightboxOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center"
            onPointerDown={(e) => { dragStartX.current = e.clientX; }}
            onPointerUp={(e) => {
              if (dragStartX.current === null) return;
              const delta = e.clientX - dragStartX.current;
              if (delta < -50) nextLightbox();
              else if (delta > 50) prevLightbox();
              dragStartX.current = null;
            }}
          >
            {/* Close */}
            <button
              className="absolute top-4 right-4 z-10 p-2 text-off-white/60 hover:text-off-white transition-colors"
              onClick={closeLightbox}
            >
              <X className="w-6 h-6" />
            </button>

            {/* Counter */}
            <div className="absolute top-4 left-1/2 -translate-x-1/2 font-sans text-xs text-off-white/50 tracking-widest">
              {lightboxIndex + 1} / {images.length}
            </div>

            {/* Prev */}
            <button
              className="absolute left-4 top-1/2 -translate-y-1/2 p-2 text-off-white/60 hover:text-off-white transition-colors"
              onClick={prevLightbox}
            >
              <ChevronLeft className="w-8 h-8" />
            </button>

            {/* Image */}
            <AnimatePresence mode="wait">
              <motion.div
                key={lightboxIndex}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25 }}
                className="relative w-full max-w-5xl h-[80vh] mx-16"
              >
                <Image
                  src={images[lightboxIndex]}
                  alt={`${alt} — ${lightboxIndex + 1}`}
                  fill
                  className="object-contain"
                  sizes="90vw"
                  priority
                />
              </motion.div>
            </AnimatePresence>

            {/* Next */}
            <button
              className="absolute right-4 top-1/2 -translate-y-1/2 p-2 text-off-white/60 hover:text-off-white transition-colors"
              onClick={nextLightbox}
            >
              <ChevronRight className="w-8 h-8" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

export { ImageGallery };
