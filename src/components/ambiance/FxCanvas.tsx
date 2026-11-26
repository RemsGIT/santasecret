"use client";

import { useEffect, useRef } from "react";
import { attachFxCanvas, resize } from "@/lib/fx";

/** Canvas plein écran des particules (voir lib/fx.ts). */
export function FxCanvas() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    attachFxCanvas(ref.current);
    window.addEventListener("resize", resize);
    return () => {
      window.removeEventListener("resize", resize);
      attachFxCanvas(null);
    };
  }, []);
  return (
    <canvas
      ref={ref}
      className="pointer-events-none fixed inset-0 z-[80] h-full w-full"
    />
  );
}
