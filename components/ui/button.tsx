import type { ButtonHTMLAttributes } from "react";

const VARIANTS = {
  primary: "bg-ink text-on-ink hover:bg-graphite",
  accent: "bg-accent text-on-accent hover:brightness-90",
  outline: "border border-ink bg-transparent text-ink hover:bg-ink hover:text-on-ink",
  ghost: "text-ink hover:bg-mist",
  "ghost-danger": "text-danger hover:bg-mist",
  danger: "border border-danger text-danger hover:bg-danger hover:text-white",
} as const;
const SIZES = { sm: "min-h-9 px-3 text-sm", md: "min-h-11 px-5 text-sm", lg: "min-h-13 px-7 text-base" } as const;
type Style = { variant?: keyof typeof VARIANTS; size?: keyof typeof SIZES; className?: string };

/** Clases de botón para usar también en <Link>/<a>. */
export const buttonClass = ({ variant = "primary", size = "md", className = "" }: Style = {}) =>
  `inline-flex items-center justify-center gap-2 rounded-ui font-semibold transition-colors duration-150 disabled:opacity-45 disabled:pointer-events-none ${VARIANTS[variant]} ${SIZES[size]} ${className}`;

export function Button({ variant, size, className, pending, children, disabled, type = "button", ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & Style & { pending?: boolean }) {
  return (
    <button type={type} className={buttonClass({ variant, size, className })} disabled={disabled || pending} aria-busy={pending || undefined} {...rest}>
      {pending && <span aria-hidden className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" />}
      {children}
    </button>
  );
}
