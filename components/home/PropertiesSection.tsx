"use client";

import { useRef } from "react";
import { motion, useInView } from "framer-motion";
import type { PropertyWithRooms } from "@/lib/data/homepage";
import { PropertyCard } from "./PropertyCard";

interface PropertiesSectionProps {
  properties: PropertyWithRooms[];
}

export function PropertiesSection({ properties }: PropertiesSectionProps) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-80px 0px" });

  const [first, second, third] = properties;

  return (
    <section className="py-20 px-6 bg-near-black">
      <div className="max-w-7xl mx-auto">
        {/* Section header */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={inView ? { opacity: 1, y: 0 } : { opacity: 0, y: 24 }}
          transition={{ type: "tween", ease: [0.22, 1, 0.36, 1] as [number, number, number, number], duration: 0.6 }}
          className="mb-12"
        >
          <p className="font-sans text-[10px] uppercase tracking-[0.35em] text-emerald-light mb-3">
            Our Properties
          </p>
          <h2 className="font-display text-4xl md:text-5xl italic text-off-white">
            Three Neighbourhoods,
            <br />
            One Standard of Excellence
          </h2>
        </motion.div>

        {/* Grid */}
        <div ref={ref} className="grid grid-cols-1 md:grid-cols-12 gap-4">
          {/* Card 1 — tall, left side */}
          {first && (
            <motion.div
              className="md:col-span-7 h-[480px] md:h-[600px]"
              initial={{ opacity: 0, y: 40 }}
              animate={inView ? { opacity: 1, y: 0 } : { opacity: 0, y: 40 }}
              transition={{ type: "tween", ease: [0.22, 1, 0.36, 1] as [number, number, number, number], duration: 0.7, delay: 0.1 }}
            >
              <PropertyCard property={first} className="h-full" />
            </motion.div>
          )}

          {/* Cards 2+3 — stacked right side */}
          <div className="md:col-span-5 flex flex-col gap-4">
            {second && (
              <motion.div
                className="flex-1 h-[280px] md:h-auto"
                initial={{ opacity: 0, y: 40 }}
                animate={inView ? { opacity: 1, y: 0 } : { opacity: 0, y: 40 }}
                transition={{ type: "tween", ease: [0.22, 1, 0.36, 1] as [number, number, number, number], duration: 0.7, delay: 0.2 }}
              >
                <PropertyCard property={second} className="h-full" />
              </motion.div>
            )}
            {third && (
              <motion.div
                className="flex-1 h-[280px] md:h-auto"
                initial={{ opacity: 0, y: 40 }}
                animate={inView ? { opacity: 1, y: 0 } : { opacity: 0, y: 40 }}
                transition={{ type: "tween", ease: [0.22, 1, 0.36, 1] as [number, number, number, number], duration: 0.7, delay: 0.3 }}
              >
                <PropertyCard property={third} className="h-full" />
              </motion.div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
