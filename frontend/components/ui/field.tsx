import clsx from "clsx";
import type { InputHTMLAttributes, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";

interface FieldProps {
  label: string;
  name: string;
  error?: string;
  hint?: string;
  children: React.ReactNode;
}

export function Field({ label, name, error, hint, children }: FieldProps) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={name} className="text-sm font-medium text-charcoal-soft">
        {label}
      </label>
      {children}
      {hint && !error && (
        <p id={`${name}-hint`} className="text-sm text-ink-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${name}-error`} role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

const controlClass =
  "min-h-12 w-full rounded-[2px] border border-line bg-white px-3 text-charcoal placeholder:text-ink-muted/70 transition-colors hover:border-gold focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/30";

export function TextInput({
  invalid,
  className,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }) {
  return (
    <input
      {...props}
      aria-invalid={invalid || undefined}
      aria-describedby={invalid && props.name ? `${props.name}-error` : undefined}
      className={clsx(controlClass, invalid && "border-danger", className)}
    />
  );
}

export function Select({
  invalid,
  className,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> & { invalid?: boolean }) {
  return (
    <select
      {...props}
      aria-invalid={invalid || undefined}
      aria-describedby={invalid && props.name ? `${props.name}-error` : undefined}
      className={clsx(controlClass, invalid && "border-danger", className)}
    />
  );
}

export function TextArea({
  invalid,
  className,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement> & { invalid?: boolean }) {
  return (
    <textarea
      {...props}
      aria-invalid={invalid || undefined}
      aria-describedby={invalid && props.name ? `${props.name}-error` : undefined}
      className={clsx(controlClass, "min-h-24 py-2", invalid && "border-danger", className)}
    />
  );
}
