"use client";

import { animate } from "motion/react";
import { useEffect, useRef } from "react";
import { sfx } from "@/lib/sfx";
import { useVeil, veilCovered, veilRevealed } from "@/lib/veil";
import { Wreath } from "../village/Wreath";

const EASE = [0.65, 0, 0.35, 1] as const;

/**
 * Transition entre les pages (voir lib/veil.ts) : les deux battants d'une
 * porte de chalet se referment, la couronne se reforme au milieu, puis
 * la porte s'ouvre sur la page suivante.
 */
export function Veil() {
  const status = useVeil();
  const left = useRef<HTMLDivElement>(null);
  const right = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const l = left.current;
    const r = right.current;
    if (!l || !r) return;
    if (status === "covering") {
      const options = { duration: 0.6, ease: EASE };
      const a = animate(l, { x: ["-101%", "0%"] }, options);
      const b = animate(r, { x: ["101%", "0%"] }, options);
      Promise.all([a, b]).then(() => {
        sfx.door();
        veilCovered();
      });
      return () => {
        a.stop();
        b.stop();
      };
    }
    if (status === "revealing") {
      const options = { duration: 0.8, ease: EASE, delay: 0.12 };
      const a = animate(l, { x: ["0%", "-101%"] }, options);
      const b = animate(r, { x: ["0%", "101%"] }, options);
      Promise.all([a, b]).then(veilRevealed);
      return () => {
        a.stop();
        b.stop();
      };
    }
  }, [status]);

  if (status === "idle") return null;

  const closed = status !== "covering";
  return (
    <div className="doors" aria-hidden="true">
      <div
        ref={left}
        className="door door--left"
        style={{ transform: closed ? undefined : "translateX(-101%)" }}
      >
        <div className="door__panel" />
        <div className="door__handle" />
        <Wreath className="door__wreath" />
      </div>
      <div
        ref={right}
        className="door door--right"
        style={{ transform: closed ? undefined : "translateX(101%)" }}
      >
        <div className="door__panel" />
        <div className="door__handle" />
        <Wreath className="door__wreath" />
      </div>
    </div>
  );
}
