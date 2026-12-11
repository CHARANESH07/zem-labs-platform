import { forwardRef } from "react";
import { clsx } from "clsx";
import { Loader2 } from "lucide-react";

type Variant = "primary" | "secondary" | "ghost" | "danger" | "success" | "outline";
type Size = "sm" | "md" | "lg";

const base =
  "inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-all focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#0066FF] disabled:opacity-60 disabled:cursor-not-allowed active:scale-[0.98]";

const variants: Record<Variant, string> = {
  primary: "text-white bg-gradient-to-r from-[#0066FF] to-[#00A8FF] hover:brightness-110 shadow-sm",
  secondary: "text-white bg-[#1A1F3A] hover:bg-[#232a4d] shadow-sm",
  ghost: "text-[#0066FF] hover:bg-blue-50",
  outline: "text-[#1F2937] border border-gray-300 bg-white hover:bg-gray-50",
  danger: "text-white bg-[#EF4444] hover:brightness-110 shadow-sm",
  success: "text-white bg-[#10B981] hover:brightness-110 shadow-sm",
};

const sizes: Record<Size, string> = {
  sm: "text-xs px-3 py-2",
  md: "text-sm px-4 py-2.5",
  lg: "text-sm px-5 py-3.5",
};

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = "primary", size = "md", loading, className, children, disabled, ...rest },
  ref
) {
  return (
    <button
      ref={ref}
      className={clsx(base, variants[variant], sizes[size], className)}
      disabled={disabled || loading}
      {...rest}
    >
      {loading && <Loader2 className="w-4 h-4 animate-spin" />}
      {children}
    </button>
  );
});
