"use client";

import Image from "next/image";
import Link from "next/link";
import { motion, type Variants } from "framer-motion";
import { SearchBar } from "./SearchBar";

const HERO_IMAGE =
  "https://images.unsplash.com/photo-1566073771259-6a8506099945?w=1920&auto=format&fit=crop";

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

const container: Variants = {
  hidden: {},
  show: {
    transition: {
      staggerChildren: 0.12,
      delayChildren: 0.3,
    },
  },
};

const item: Variants = {
  hidden: { opacity: 0, y: 22 },
  show: {
    opacity: 1,
    y: 0,
    transition: {
      type: "tween",
      ease: EASE,
      duration: 0.72,
    },
  },
};

export function HeroSection() {
  return (
    <section className="relative min-h-screen flex flex-col">
      {/* Background */}
      <div className="absolute inset-0">
        <Image
          src={HERO_IMAGE}
          alt="Emerald Suites luxury hotel room"
          fill
          priority
          sizes="100vw"
          className="object-cover object-center"
        />
        {/* Gradient overlay — top-heavy + bottom fade to near-black */}
        <div className="absolute inset-0 bg-gradient-to-b from-black/65 via-black/35 to-near-black" />
      </div>

      {/* Content — vertically centered with slight upward offset */}
      <div className="relative z-10 flex flex-col items-center justify-center flex-1 px-6 pb-32 pt-24">
        <motion.div
          variants={container}
          initial="hidden"
          animate="show"
          className="flex flex-col items-center text-center max-w-3xl"
        >
          {/* Eyebrow */}
          <motion.p
            variants={item}
            className="font-sans text-[10px] uppercase tracking-[0.45em] text-gold mb-6"
          >
            Bangalore&apos;s Finest Suites
          </motion.p>

          {/* Headline */}
          <motion.h1
            variants={item}
            className="font-display text-5xl md:text-7xl italic text-off-white leading-[1.05] mb-6"
          >
            Where Every Stay
            <br />
            Tells a Story
          </motion.h1>

          {/* Subtext */}
          <motion.p
            variants={item}
            className="font-sans text-sm md:text-base text-off-white/55 max-w-sm leading-relaxed mb-10"
          >
            Three intimate properties across Bangalore&apos;s most coveted
            neighbourhoods — each a world of its own.
          </motion.p>

          {/* CTA */}
          <motion.div variants={item}>
            <Link
              href="/properties"
              className="inline-flex items-center justify-center rounded-[2px] font-sans text-sm px-6 py-2.5 border border-emerald text-emerald-light hover:bg-emerald/10 transition-all"
            >
              Explore Properties
            </Link>
          </motion.div>
        </motion.div>
      </div>

      {/* Search bar — pinned above the fold bottom edge */}
      <div className="relative z-10 w-full px-6 pb-12">
        <SearchBar />
      </div>
    </section>
  );
}
