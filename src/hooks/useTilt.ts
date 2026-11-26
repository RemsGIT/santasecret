"use client";

import { type RefObject, useEffect } from "react";

/**
 * Incline un élément selon la position du pointeur et expose des variables
 * CSS (--rx, --ry, --mx, --my, --hyp) sans déclencher de rendu React.
 */
export function useTilt<T extends HTMLElement>(
  ref: RefObject<T | null>,
  { max = 14, disabled = false }: { max?: number; disabled?: boolean } = {},
) {
  useEffect(() => {
    const el = ref.current;
    if (!el || disabled) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let frame = 0;
    let pending: PointerEvent | null = null;

    const apply = () => {
      frame = 0;
      const e = pending;
      if (!e) return;
      const r = el.getBoundingClientRect();
      const px = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
      const py = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
      const dx = px - 0.5;
      const dy = py - 0.5;
      el.style.setProperty("--mx", `${px * 100}%`);
      el.style.setProperty("--my", `${py * 100}%`);
      el.style.setProperty("--ry", `${dx * max * 2}deg`);
      el.style.setProperty("--rx", `${-dy * max * 2}deg`);
      el.style.setProperty(
        "--hyp",
        `${Math.min(1, Math.hypot(dx, dy) * 1.6 + 0.25)}`,
      );
    };

    const onMove = (e: PointerEvent) => {
      pending = e;
      el.dataset.active = "";
      if (!frame) frame = requestAnimationFrame(apply);
    };
    const onLeave = () => {
      pending = null;
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      delete el.dataset.active;
      for (const p of ["--mx", "--my", "--rx", "--ry", "--hyp"]) {
        el.style.removeProperty(p);
      }
    };

    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerleave", onLeave);
    el.addEventListener("pointercancel", onLeave);
    return () => {
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
      el.removeEventListener("pointercancel", onLeave);
      onLeave();
    };
  }, [ref, max, disabled]);
}
