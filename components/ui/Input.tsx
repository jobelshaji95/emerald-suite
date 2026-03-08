import { forwardRef, InputHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  icon?: ReactNode;
}

const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, icon, className, id, ...props }, ref) => {
    const inputId = id ?? label?.toLowerCase().replace(/\s+/g, "-");

    return (
      <div className="flex flex-col gap-1.5">
        {label && (
          <label
            htmlFor={inputId}
            className="font-sans text-xs text-off-white/60 tracking-wide"
          >
            {label}
          </label>
        )}
        <div className="relative">
          {icon && (
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-off-white/30 pointer-events-none flex items-center">
              {icon}
            </span>
          )}
          <input
            ref={ref}
            id={inputId}
            className={cn(
              "w-full bg-[#0f0f0f] border rounded-[2px]",
              "px-3 py-2.5 text-sm font-sans text-off-white",
              "placeholder:text-off-white/25",
              "transition-colors duration-150",
              "focus:outline-none focus:ring-1",
              error
                ? "border-red-700/60 focus:border-red-500/60 focus:ring-red-500/20"
                : "border-white/10 focus:border-emerald/60 focus:ring-emerald/20",
              icon && "pl-9",
              className
            )}
            {...props}
          />
        </div>
        {error && (
          <p className="font-sans text-xs text-red-400">{error}</p>
        )}
      </div>
    );
  }
);

Input.displayName = "Input";

export { Input };
