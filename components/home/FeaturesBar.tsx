"use client";

import { useRef } from "react";
import { motion, useInView } from "framer-motion";
import { ShieldCheck, CalendarCheck, Clock, Sparkles } from "lucide-react";

const FEATURES = [
  {
    Icon: ShieldCheck,
    title: "Verified Properties",
    description: "Every suite personally inspected and certified",
  },
  {
    Icon: CalendarCheck,
    title: "Flexible Bookings",
    description: "Free cancellation up to 48h before check-in",
  },
  {
    Icon: Clock,
    title: "24/7 Support",
    description: "Round-the-clock concierge service",
  },
  {
    Icon: Sparkles,
    title: "Curated Stays",
    description: "Only Bangalore's finest properties",
  },
];

export function FeaturesBar() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-80px 0px" });

  return (
    <section className="py-16 px-6 border-y border-white/[0.06] bg-[#0d0d0d]">
      <div ref={ref} className="max-w-5xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-8">
        {FEATURES.map(({ Icon, title, description }, i) => (
          <motion.div
            key={title}
            initial={{ opacity: 0, y: 20 }}
            animate={inView ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
            transition={{
              type: "tween",
              ease: [0.22, 1, 0.36, 1] as [number, number, number, number],
              duration: 0.6,
              delay: i * 0.1,
            }}
            className="flex flex-col items-start gap-3"
          >
            <div className="w-8 h-8 border border-emerald/30 rounded-[2px] flex items-center justify-center shrink-0">
              <Icon className="w-3.5 h-3.5 text-emerald-light" />
            </div>
            <div>
              <p className="font-sans text-sm text-off-white font-medium">{title}</p>
              <p className="font-sans text-xs text-off-white/40 mt-0.5 leading-relaxed">
                {description}
              </p>
            </div>
          </motion.div>
        ))}
      </div>
    </section>
  );
}
