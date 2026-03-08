"use client";

import Image from "next/image";
import Link from "next/link";
import { formatCurrency } from "@/lib/utils";
import type { PropertyWithRooms } from "@/lib/data/homepage";

interface PropertyCardProps {
  property: PropertyWithRooms;
  className?: string;
}

export function PropertyCard({ property, className }: PropertyCardProps) {
  const minPrice = Math.min(...property.rooms.map((r) => r.pricePerNight));

  return (
    <Link
      href={`/properties/${property.slug}`}
      className={`group relative block overflow-hidden rounded-[2px] ${className ?? ""}`}
    >
      {/* Image */}
      <div className="absolute inset-0">
        <Image
          src={property.heroImage}
          alt={property.name}
          fill
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 60vw, 50vw"
          className="object-cover object-center transition-transform duration-700 group-hover:scale-105"
        />
      </div>

      {/* Gradient overlay */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />

      {/* Hover ring */}
      <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 [box-shadow:inset_0_0_0_1px_rgba(82,183,136,0.35)]" />

      {/* Content */}
      <div className="absolute bottom-0 left-0 right-0 p-6">
        <p className="font-sans text-[10px] text-off-white/50 uppercase tracking-[0.25em] mb-1.5">
          {property.city}
        </p>
        <h3 className="font-display text-2xl italic text-off-white leading-tight">
          {property.name}
        </h3>
        <p className="font-sans text-sm text-off-white/55 mt-1.5 line-clamp-1">
          {property.tagline}
        </p>
        <p className="font-sans text-xs text-emerald-light mt-3 tracking-wide">
          from {formatCurrency(minPrice)}/night
        </p>
      </div>
    </Link>
  );
}
