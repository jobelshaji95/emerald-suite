import { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export interface SkeletonProps extends HTMLAttributes<HTMLDivElement> {
  variant?: "text" | "card" | "image";
}

const variantClasses: Record<NonNullable<SkeletonProps["variant"]>, string> = {
  text: "h-4 rounded-[2px]",
  card: "h-48 rounded-[2px]",
  image: "aspect-video rounded-[2px]",
};

function Skeleton({ variant = "text", className, ...props }: SkeletonProps) {
  return (
    <div
      className={cn(
        "bg-white/5 animate-shimmer",
        variantClasses[variant],
        className
      )}
      {...props}
    />
  );
}

// Convenience composites
function SkeletonText({
  lines = 3,
  className,
}: {
  lines?: number;
  className?: string;
}) {
  return (
    <div className={cn("space-y-2", className)}>
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton
          key={i}
          variant="text"
          style={{ width: i === lines - 1 ? "60%" : "100%" }}
        />
      ))}
    </div>
  );
}

function SkeletonCard({ className }: { className?: string }) {
  return (
    <div className={cn("space-y-3", className)}>
      <Skeleton variant="image" />
      <SkeletonText lines={2} />
    </div>
  );
}

export { Skeleton, SkeletonText, SkeletonCard };
