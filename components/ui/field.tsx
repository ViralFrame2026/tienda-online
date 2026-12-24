"use client";
import { useId, type InputHTMLAttributes, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";

type Common = { label: string; hint?: string; error?: string };
export const controlClass =
  "w-full rounded-ui border border-field bg-paper px-3 text-base text-ink placeholder:text-field aria-[invalid=true]:border-danger disabled:bg-mist disabled:text-graphite";

function Wrap({ id, label, hint, error, required, children }: Common & { id: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div className="grid content-start gap-1.5">
      <label htmlFor={id} className="text-sm font-semibold">
        {label}
        {required && <span className="font-normal text-graphite"> (obligatorio)</span>}
      </label>
      {children}
      {hint && !error && <p id={`${id}-hint`} className="text-sm text-graphite">{hint}</p>}
      {error && <p id={`${id}-err`} role="alert" className="text-sm font-medium text-danger">{error}</p>}
    </div>
  );
}
const aria = (id: string, p: Common) => ({ "aria-invalid": Boolean(p.error), "aria-describedby": p.error ? `${id}-err` : p.hint ? `${id}-hint` : undefined });

export function Input({ label, hint, error, className = "", id: given, ...rest }: InputHTMLAttributes<HTMLInputElement> & Common) {
  const auto = useId(); const id = given ?? auto;
  return <Wrap {...{ id, label, hint, error }} required={rest.required}><input id={id} className={`${controlClass} min-h-11 ${className}`} {...aria(id, { label, hint, error })} {...rest} /></Wrap>;
}
export function Textarea({ label, hint, error, className = "", id: given, rows = 4, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement> & Common) {
  const auto = useId(); const id = given ?? auto;
  return <Wrap {...{ id, label, hint, error }} required={rest.required}><textarea id={id} rows={rows} className={`${controlClass} py-2.5 ${className}`} {...aria(id, { label, hint, error })} {...rest} /></Wrap>;
}
export function Select({ label, hint, error, className = "", id: given, children, ...rest }: SelectHTMLAttributes<HTMLSelectElement> & Common) {
  const auto = useId(); const id = given ?? auto;
  return <Wrap {...{ id, label, hint, error }} required={rest.required}><select id={id} className={`${controlClass} min-h-11 ${className}`} {...aria(id, { label, hint, error })} {...rest}>{children}</select></Wrap>;
}
export function Checkbox({ label, hint, className = "", ...rest }: InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string }) {
  return (
    <label className={`flex min-h-11 cursor-pointer items-start gap-3 py-2 ${className}`}>
      <input type="checkbox" className="mt-0.5 size-5 shrink-0 accent-[var(--ink)]" {...rest} />
      <span><span className="block text-sm font-semibold">{label}</span>{hint && <span className="block text-sm text-graphite">{hint}</span>}</span>
    </label>
  );
}
