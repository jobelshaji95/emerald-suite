import { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

type RoomTypeVariant = "STANDARD" | "DELUXE" | "SUITE" | "PENTHOUSE";
type BookingStatusVariant = "CONFIRMED" | "PENDING" | "CANCELLED" | "COMPLETED";
export type BadgeVariant = RoomTypeVariant | BookingStatusVariant;

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant: BadgeVariant;
}

const variantClasses: Record<BadgeVariant, string> = {
  // Room types
  STANDARD:
    "bg-emerald-dark/20 text-emerald-light border-emerald-dark/40",
  DELUXE:
    "bg-emerald/20 text-emerald-light border-emerald/40",
  SUITE:
    "bg-emerald-light/20 text-emerald-light border-emerald-light/40",
  PENTHOUSE:
    "bg-gold/20 text-gold border-gold/40",
  // Booking statuses
  CONFIRMED:
    "bg-emerald/15 text-emerald-light border-emerald/30",
  PENDING:
    "bg-gold/15 text-gold border-gold/30",
  CANCELLED:
    "bg-red-900/20 text-red-400 border-red-800/40",
  COMPLETED:
    "bg-white/5 text-off-white/50 border-white/10",
};

const variantLabels: Record<BadgeVariant, string> = {
  STANDARD: "Standard",
  DELUXE: "Deluxe",
  SUITE: "Suite",
  PENTHOUSE: "Penthouse",
  CONFIRMED: "Confirmed",
  PENDING: "Pending",
  CANCELLED: "Cancelled",
  COMPLETED: "Completed",
};

function Badge({ variant, className, children, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center px-2 py-0.5",
        "text-[10px] uppercase tracking-[0.15em] font-sans font-medium",
        "rounded-[2px] border",
        variantClasses[variant],
        className
      )}
      {...props}
    >
      {children ?? variantLabels[variant]}
    </span>
  );
}

export { Badge };
