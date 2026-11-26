import type { ReactNode } from "react";

export const INPUT =
  "w-full rounded-[3px] border-[1.5px] border-ink/20 bg-paper-light/70 px-3 py-2 text-sm text-ink placeholder:text-ink-faint/70 outline-none transition focus:border-ink-blue focus:bg-paper-light";

export function Field({
  label,
  hint,
  children,
  counter,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
  counter?: { value: number; max: number };
}) {
  return (
    // biome-ignore lint/a11y/noLabelWithoutControl: le champ est passé en enfant du label
    <label className="flex flex-col gap-1.5">
      <span className="flex items-baseline justify-between gap-2">
        <span className="kicker text-[0.72rem] text-ink-soft">{label}</span>
        {counter && (
          <span
            className={`text-[0.65rem] tabular-nums ${
              counter.value > counter.max
                ? "font-bold text-ink-red"
                : "text-ink-faint"
            }`}
          >
            {counter.value}/{counter.max}
          </span>
        )}
      </span>
      {children}
      {hint && <span className="text-[0.72rem] text-ink-faint">{hint}</span>}
    </label>
  );
}

export function Panel({
  title,
  children,
  className = "",
  aside,
}: {
  title?: string;
  children: ReactNode;
  className?: string;
  aside?: ReactNode;
}) {
  return (
    <section className={`sheet p-5 ${className}`}>
      {title && (
        <header className="mb-4 flex items-center justify-between gap-2">
          <h2 className="kicker text-ink">{title}</h2>
          {aside}
        </header>
      )}
      {children}
    </section>
  );
}
