"use client";

import { type MotionValue, motion, useTransform } from "motion/react";

/** Anneau de lumière qui se remplit autour d'une carte à maintenir. */
export function HoldRing({ progress }: { progress: MotionValue<number> }) {
  const opacity = useTransform(progress, [0, 0.02], [0.4, 1]);
  return (
    <motion.svg
      aria-hidden="true"
      viewBox="0 0 100 100"
      className="pointer-events-none absolute top-1/2 left-1/2 z-20 w-[150%] -translate-x-1/2 -translate-y-1/2"
      style={{ opacity }}
    >
      <circle
        cx="50"
        cy="50"
        r="47"
        fill="none"
        stroke="rgb(246 242 234 / 0.25)"
        strokeWidth="0.5"
        strokeDasharray="1.5 2"
      />
      <motion.circle
        cx="50"
        cy="50"
        r="47"
        fill="none"
        stroke="var(--color-lamp)"
        strokeWidth="1.3"
        strokeLinecap="round"
        style={{
          pathLength: progress,
          rotate: -90,
          transformOrigin: "50% 50%",
        }}
      />
    </motion.svg>
  );
}
