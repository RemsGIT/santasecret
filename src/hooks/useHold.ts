"use client";

import {
  type AnimationPlaybackControls,
  animate,
  useMotionValue,
} from "motion/react";
import { type KeyboardEvent, type PointerEvent, useRef } from "react";

/**
 * Appui long (souris, tactile, Espace / Entrée). `progress` va de 0 à 1 ;
 * relâcher avant la fin fait redescendre la jauge.
 */
export function useHold({
  duration,
  onComplete,
  onStart,
  onCancel,
  disabled = false,
}: {
  duration: number;
  onComplete: () => void;
  onStart?: () => void;
  onCancel?: () => void;
  disabled?: boolean;
}) {
  const progress = useMotionValue(0);
  const controls = useRef<AnimationPlaybackControls | null>(null);
  const holding = useRef(false);
  const completed = useRef(false);

  const start = () => {
    if (disabled || completed.current || holding.current) return;
    holding.current = true;
    controls.current?.stop();
    onStart?.();
    controls.current = animate(progress, 1, {
      duration: (duration / 1000) * (1 - progress.get()),
      ease: "linear",
      onComplete: () => {
        holding.current = false;
        completed.current = true;
        onComplete();
      },
    });
  };

  const cancel = () => {
    if (!holding.current || completed.current) return;
    holding.current = false;
    controls.current?.stop();
    onCancel?.();
    controls.current = animate(progress, 0, {
      duration: 0.35,
      ease: [0.16, 1, 0.3, 1],
    });
  };

  const reset = () => {
    controls.current?.stop();
    holding.current = false;
    completed.current = false;
    progress.set(0);
  };

  const isKey = (e: KeyboardEvent) => e.key === " " || e.key === "Enter";

  return {
    progress,
    reset,
    handlers: {
      onPointerDown: (e: PointerEvent<HTMLElement>) => {
        if (e.button !== 0) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        start();
      },
      onPointerUp: cancel,
      onPointerCancel: cancel,
      onLostPointerCapture: cancel,
      onKeyDown: (e: KeyboardEvent<HTMLElement>) => {
        if (!isKey(e)) return;
        e.preventDefault();
        if (!e.repeat) start();
      },
      onKeyUp: (e: KeyboardEvent<HTMLElement>) => {
        if (!isKey(e)) return;
        e.preventDefault();
        cancel();
      },
      onContextMenu: (e: { preventDefault: () => void }) => e.preventDefault(),
    },
  };
}
