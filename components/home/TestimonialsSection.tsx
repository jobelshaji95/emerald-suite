"use client";

import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence, useInView } from "framer-motion";
import { Star, Quote } from "lucide-react";

interface Testimonial {
  name: string;
  location: string;
  rating: number;
  text: string;
}

const TESTIMONIALS: Testimonial[] = [
  {
    name: "Priya Sharma",
    location: "Mumbai",
    rating: 5,
    text: "Stayed at Emerald Koramangala for a week — absolute perfection. The attention to detail is unlike anything I've encountered in Bangalore.",
  },
  {
    name: "Rahul Mehta",
    location: "Delhi",
    rating: 5,
    text: "The Indiranagar property has become my home away from home for work trips. Pristine, quiet, and exactly what I need to recharge.",
  },
  {
    name: "Ananya Krishnan",
    location: "Chennai",
    rating: 5,
    text: "Booked the Whitefield penthouse for our anniversary — it exceeded every expectation. Extraordinary value at this level of quality.",
  },
];

export function TestimonialsSection() {
  const [activeIndex, setActiveIndex] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-80px 0px" });

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveIndex((i) => (i + 1) % TESTIMONIALS.length);
    }, 3500);
    return () => clearInterval(timer);
  }, []);

  const testimonial = TESTIMONIALS[activeIndex];

  return (
    <section className="py-20 px-6 bg-near-black">
      <div ref={ref} className="max-w-3xl mx-auto text-center">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={inView ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
          transition={{ type: "tween", ease: [0.22, 1, 0.36, 1] as [number, number, number, number], duration: 0.6 }}
        >
          <p className="font-sans text-[10px] uppercase tracking-[0.35em] text-emerald-light mb-3">
            Guest Voices
          </p>
          <h2 className="font-display text-4xl italic text-off-white mb-12">
            What Our Guests Say
          </h2>
        </motion.div>

        {/* Quote */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={inView ? { opacity: 1 } : { opacity: 0 }}
          transition={{ delay: 0.2 }}
        >
          {/* Quote icon */}
          <Quote className="w-8 h-8 text-emerald/30 mx-auto mb-6" />

          {/* Animated testimonial */}
          <div className="min-h-[120px] flex items-center justify-center mb-8">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeIndex}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ type: "tween", ease: [0.22, 1, 0.36, 1] as [number, number, number, number], duration: 0.4 }}
              >
                {/* Stars */}
                <div className="flex items-center justify-center gap-1 mb-5">
                  {Array.from({ length: testimonial.rating }).map((_, i) => (
                    <Star
                      key={i}
                      className="w-3.5 h-3.5 text-gold fill-gold"
                    />
                  ))}
                </div>

                {/* Text */}
                <p className="font-display text-xl md:text-2xl italic text-off-white/90 leading-relaxed max-w-2xl mx-auto mb-6">
                  &ldquo;{testimonial.text}&rdquo;
                </p>

                {/* Attribution */}
                <div>
                  <p className="font-sans text-sm text-off-white font-medium">
                    {testimonial.name}
                  </p>
                  <p className="font-sans text-xs text-off-white/40 mt-0.5">
                    {testimonial.location}
                  </p>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Dots */}
          <div className="flex items-center justify-center gap-2">
            {TESTIMONIALS.map((_, i) => (
              <button
                key={i}
                onClick={() => setActiveIndex(i)}
                aria-label={`Go to testimonial ${i + 1}`}
                className={`rounded-full transition-all duration-300 ${
                  i === activeIndex
                    ? "w-4 h-1 bg-emerald"
                    : "w-1 h-1 bg-white/20 hover:bg-white/40"
                }`}
              />
            ))}
          </div>
        </motion.div>
      </div>
    </section>
  );
}
