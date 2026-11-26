"use client";

import { motion, useTransform } from "motion/react";
import type { ReactNode } from "react";
import { useHold } from "@/hooks/useHold";

const BASE = {
  primary: "btn-primary",
  danger:
    "inline-flex items-center justify-center gap-2 rounded-[9px] border-2 border-ink-red px-5 pt-3 pb-2.5 text-[1.02rem] font-bold tracking-[0.1em] text-ink-red uppercase leading-none",
  ghost: "btn-ghost",
} as const;

const FILL = {
  primary: "bg-white/25",
  danger: "bg-ink-red/20",
  ghost: "bg-snow/12",
} as const;

/** Bouton à maintenir : évite les validations accidentelles. */
export function HoldButton({
  duration,
  onComplete,
  children,
  hint = "Maintiens",
  tone = "primary",
  className = "",
  onStart,
}: {
  duration: number;
  onComplete: () => void;
  children: ReactNode;
  hint?: string;
  tone?: keyof typeof BASE;
  className?: string;
  onStart?: () => void;
}) {
  const { progress, handlers } = useHold({ duration, onComplete, onStart });
  const hintOpacity = useTransform(progress, [0, 0.05], [0.7, 0]);

  return (
    <button
      type="button"
      {...handlers}
      className={`${BASE[tone]} relative touch-none overflow-hidden select-none ${className}`}
    >
      {/* Le bouton se remplit à mesure qu'on maintient */}
      <motion.span
        aria-hidden="true"
        className={`absolute inset-0 origin-left ${FILL[tone]}`}
        style={{ scaleX: progress }}
      />
      <span className="relative flex items-center gap-2">
        {children}
        <motion.span
          className="text-[0.72em] font-semibold tracking-wide normal-case"
          style={{ opacity: hintOpacity }}
        >
          · {hint}
        </motion.span>
      </span>
    </button>
  );
}
