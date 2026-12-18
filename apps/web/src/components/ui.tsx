import clsx from "clsx";
import { motion } from "motion/react";
import NumberFlow from "@number-flow/react";
import { Check, Copy, Loader2 } from "lucide-react";
import { useState, type ButtonHTMLAttributes, type ReactNode } from "react";

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className={clsx("rounded-3xl border border-line bg-card p-6 shadow-[0_1px_0_rgba(0,0,0,0.02)]", className)}
    >
      {children}
    </motion.section>
  );
}

export function Eyebrow({ children }: { children: ReactNode }) {
  return <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted">{children}</p>;
}

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "ghost" | "soft";
  busy?: boolean;
};

export function Button({ variant = "primary", busy, className, children, disabled, ...rest }: BtnProps) {
  return (
    <button
      {...rest}
      disabled={disabled || busy}
      className={clsx(
        "inline-flex h-11 items-center justify-center gap-2 rounded-full px-5 text-sm font-medium transition",
        "active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50",
        variant === "primary" && "bg-ink text-paper hover:bg-black",
        variant === "soft" && "bg-[#f1efec] text-ink hover:bg-[#e9e6e2]",
        variant === "ghost" && "text-ink hover:bg-[#f1efec]",
        className,
      )}
    >
      {busy && <Loader2 className="size-4 animate-spin" />}
      {children}
    </button>
  );
}

export function Money({
  value,
  code,
  className,
  size = "lg",
}: {
  value: number;
  code: string;
  className?: string;
  size?: "lg" | "md" | "sm";
}) {
  return (
    <span
      className={clsx(
        "inline-flex items-baseline gap-2 tabular-nums tracking-tight",
        size === "lg" && "text-6xl font-medium",
        size === "md" && "text-3xl font-medium",
        size === "sm" && "text-base",
        className,
      )}
    >
      <NumberFlow value={value} format={{ minimumFractionDigits: 2, maximumFractionDigits: 2 }} />
      <span className="font-serif text-[0.5em] italic text-muted">{code}</span>
    </span>
  );
}

export function CopyChip({ value, label }: { value: string; label?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      onClick={() => {
        navigator.clipboard.writeText(value);
        setDone(true);
        setTimeout(() => setDone(false), 1400);
      }}
      className="inline-flex items-center gap-2 rounded-full border border-line bg-paper px-3 py-1.5 font-mono text-xs text-muted transition hover:text-ink"
      title={value}
    >
      {label ?? `${value.slice(0, 6)}…${value.slice(-6)}`}
      {done ? <Check className="size-3.5 text-good" /> : <Copy className="size-3.5" />}
    </button>
  );
}

export function Field({
  label,
  hint,
  ...rest
}: React.InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm text-muted">{label}</span>
      <input
        {...rest}
        className="h-11 w-full rounded-2xl border border-line bg-paper px-4 text-sm outline-none transition placeholder:text-[#b5b0aa] focus:border-ink"
      />
      {hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
    </label>
  );
}

export function Notice({ tone = "info", children }: { tone?: "info" | "good" | "bad"; children: ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -4 }}
      animate={{ opacity: 1, y: 0 }}
      className={clsx(
        "rounded-2xl px-4 py-3 text-sm",
        tone === "info" && "bg-[#f1efec] text-muted",
        tone === "good" && "bg-[#e8f5ee] text-[#16653a]",
        tone === "bad" && "bg-[#fbeaea] text-[#9b2c2c]",
      )}
    >
      {children}
    </motion.div>
  );
}

export function Soon({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-line px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-muted">
      {children}
    </span>
  );
}
