import { HTMLAttributes, forwardRef } from "react";
import { cn } from "@/lib/utils";

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  variant?: "default" | "hover" | "glass";
}

const variantClasses: Record<NonNullable<CardProps["variant"]>, string> = {
  default: "bg-[#111111] border border-white/[0.08] rounded-[2px]",
  hover:
    "bg-[#111111] border border-white/[0.08] rounded-[2px] cursor-pointer transition-all duration-200 hover:[box-shadow:0_0_0_1px_rgba(82,183,136,0.4)] hover:border-emerald/30",
  glass:
    "backdrop-blur-xl bg-white/[0.05] border border-white/10 rounded-[2px]",
};

const Card = forwardRef<HTMLDivElement, CardProps>(
  ({ variant = "default", className, children, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={cn(variantClasses[variant], className)}
        {...props}
      >
        {children}
      </div>
    );
  }
);

Card.displayName = "Card";

export { Card };
