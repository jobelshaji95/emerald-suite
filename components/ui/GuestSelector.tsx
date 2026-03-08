"use client";

import { Minus, Plus } from "lucide-react";
import { cn } from "@/lib/utils";

interface GuestSelectorProps {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max: number;
  className?: string;
}

function GuestSelector({
  value,
  onChange,
  min = 1,
  max,
  className,
}: GuestSelectorProps) {
  const decrement = () => { if (value > min) onChange(value - 1); };
  const increment = () => { if (value < max) onChange(value + 1); };

  return (
    <div className={cn("flex items-center gap-3", className)}>
      <button
        type="button"
        onClick={decrement}
        disabled={value <= min}
        aria-label="Remove guest"
        className={cn(
          "w-8 h-8 flex items-center justify-center rounded-[2px]",
          "border border-white/10 text-off-white/60 transition-all duration-150",
          "hover:border-emerald/40 hover:text-off-white",
          "disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:border-white/10 disabled:hover:text-off-white/60"
        )}
      >
        <Minus className="w-3 h-3" />
      </button>

      <div className="min-w-[5rem] text-center">
        <span className="font-sans text-sm text-off-white tabular-nums">
          {value} {value === 1 ? "guest" : "guests"}
        </span>
      </div>

      <button
        type="button"
        onClick={increment}
        disabled={value >= max}
        aria-label="Add guest"
        className={cn(
          "w-8 h-8 flex items-center justify-center rounded-[2px]",
          "border border-white/10 text-off-white/60 transition-all duration-150",
          "hover:border-emerald/40 hover:text-off-white",
          "disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:border-white/10 disabled:hover:text-off-white/60"
        )}
      >
        <Plus className="w-3 h-3" />
      </button>
    </div>
  );
}

export { GuestSelector };
