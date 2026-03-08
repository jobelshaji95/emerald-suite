"use client";

import { useRef } from "react";
import Link from "next/link";
import { motion, useInView } from "framer-motion";
import { ArrowRight } from "lucide-react";

export function CtaBanner() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-80px 0px" });

  return (
    <section className="relative py-24 px-6 overflow-hidden border-y border-emerald/10">
      {/* Subtle emerald bg glow */}
      <div className="absolute inset-0 bg-emerald-dark/[0.12]" />
      {/* Radial highlight */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_60%_at_50%_50%,rgba(64,145,108,0.10),transparent)]" />

      {/* Grain texture via SVG filter */}
      <svg className="absolute inset-0 w-full h-full opacity-[0.03] pointer-events-none" xmlns="http://www.w3.org/2000/svg">
        <filter id="noise">
          <feTurbulence type="fractalNoise" baseFrequency="0.65" numOctaves="3" stitchTiles="stitch" />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="100%" height="100%" filter="url(#noise)" />
      </svg>

      <div ref={ref} className="relative z-10 max-w-3xl mx-auto text-center">
        <motion.div
          initial={{ opacity: 0, y: 32 }}
          animate={inView ? { opacity: 1, y: 0 } : { opacity: 0, y: 32 }}
          transition={{ type: "tween", ease: [0.22, 1, 0.36, 1] as [number, number, number, number], duration: 0.8 }}
        >
          <p className="font-sans text-[10px] uppercase tracking-[0.4em] text-emerald-light mb-5">
            Book Direct · Best Rate Guaranteed
          </p>
          <h2 className="font-display text-4xl md:text-6xl italic text-off-white leading-[1.05] mb-6">
            Ready to Experience
            <br />
            Bangalore Differently?
          </h2>
          <p className="font-sans text-sm text-off-white/50 max-w-sm mx-auto mb-10 leading-relaxed">
            Every stay is crafted to perfection. Book directly for exclusive
            rates, early check-in, and dedicated concierge support.
          </p>
          <Link
            href="/properties"
            className="inline-flex items-center gap-2 rounded-[2px] font-sans text-sm px-7 py-3 bg-emerald text-near-black font-medium hover:bg-emerald-light transition-colors"
          >
            Browse Properties
            <ArrowRight className="w-4 h-4" />
          </Link>
        </motion.div>
      </div>
    </section>
  );
}
