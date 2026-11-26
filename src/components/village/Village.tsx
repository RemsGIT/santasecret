"use client";

import { useEffect, useRef } from "react";
import { subscribeMood } from "@/lib/ambiance";
import {
  DRIFTS,
  FOREST,
  HAMLET,
  MOUNTAINS,
  type Pine,
  SCENE_W,
} from "./scenery";

/**
 * Le décor de toutes les pages : un village en papier découpé à la tombée
 * de la nuit. Les plans se décalent un peu avec le pointeur (effet de
 * maquette) et la neige tombe doucement.
 */
export function Village() {
  const root = useRef<HTMLDivElement>(null);
  const snow = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const unsubscribe = subscribeMood((mood) => {
      if (root.current) root.current.dataset.mood = mood;
    });
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (reduced) return unsubscribe;
    const stopSnow = snow.current ? letItSnow(snow.current) : undefined;
    const stopParallax =
      root.current && window.matchMedia("(pointer: fine)").matches
        ? parallax(root.current)
        : undefined;
    return () => {
      unsubscribe();
      stopSnow?.();
      stopParallax?.();
    };
  }, []);

  return (
    <div ref={root} className="village" data-mood="calm" aria-hidden="true">
      <div className="village__moon" data-depth="3" />

      <div className="village__layer village__mountains" data-depth="7">
        <svg
          viewBox={`0 0 ${SCENE_W} 600`}
          preserveAspectRatio="xMidYMax slice"
          aria-hidden="true"
        >
          <path d={MOUNTAINS.back.body} fill="#8a90b6" />
          <g fill="#e3e1ee">
            {MOUNTAINS.back.caps.map((p) => (
              <polygon key={p} points={p} />
            ))}
          </g>
          <path d={MOUNTAINS.front.body} fill="#6b7299" />
          <g fill="#cfd2e4">
            {MOUNTAINS.front.caps.map((p) => (
              <polygon key={p} points={p} />
            ))}
          </g>
        </svg>
      </div>

      <div className="village__layer village__hamlet" data-depth="13">
        <svg
          viewBox={`0 0 ${SCENE_W} 500`}
          preserveAspectRatio="xMidYMax slice"
          aria-hidden="true"
        >
          <g fill="#3d4672">
            {HAMLET.pines.map((p) => (
              <polygon key={p} points={p} />
            ))}
          </g>
          <Church />
          {HAMLET.cottages.map((c) => (
            <g key={c.wall}>
              <polygon points={c.wall} fill="#414b7a" />
              <polygon points={c.roof} fill="#353e68" />
              <polygon points={c.snow} fill="#dfe2ee" />
              {c.windows.map((w) => (
                <rect
                  key={`${w.x}-${w.y}`}
                  className="hamlet-win"
                  data-off={w.off ? "" : undefined}
                  x={w.x}
                  y={w.y}
                  width="5"
                  height="6"
                />
              ))}
            </g>
          ))}
          <path d={HAMLET.hill} fill="#55608f" />
        </svg>
      </div>

      <div className="village__layer village__forest" data-depth="22">
        <svg
          viewBox={`0 0 ${SCENE_W} 420`}
          preserveAspectRatio="xMidYMax slice"
          aria-hidden="true"
        >
          {FOREST.pines.map((p) => (
            <PineShape key={p.trunk} pine={p} colors={FOREST_COLORS} />
          ))}
          <path d={FOREST.rim} fill="#e6e9f2" />
          <path d={FOREST.ground} fill="#c7cede" />
        </svg>
      </div>

      <div className="village__layer village__drifts" data-depth="34">
        <svg
          viewBox={`0 0 ${SCENE_W} 260`}
          preserveAspectRatio="xMidYMax slice"
          overflow="visible"
          aria-hidden="true"
        >
          <path d={DRIFTS.back} fill="#dde2ec" />
          {DRIFTS.pines.map((p) => (
            <PineShape key={p.trunk} pine={p} colors={NEAR_COLORS} />
          ))}
          <path d={DRIFTS.front} fill="#f4f1eb" />
        </svg>
      </div>

      <canvas ref={snow} className="village__snow" />
      <div className="village__dim" />
      <div className="village__glow" />
    </div>
  );
}

const FOREST_COLORS = {
  tiers: ["#24423f", "#2c4c48", "#24423f"],
  snow: "#e8ebf3",
  trunk: "#3a2c28",
};
const NEAR_COLORS = {
  tiers: ["#1c3530", "#22403a", "#1c3530"],
  snow: "#f4f1eb",
  trunk: "#3a2a22",
};

function PineShape({
  pine,
  colors,
}: {
  pine: Pine;
  colors: { tiers: string[]; snow: string; trunk: string };
}) {
  return (
    <g>
      <polygon points={pine.trunk} fill={colors.trunk} />
      {pine.tiers.map((t, i) => (
        <polygon key={t} points={t} fill={colors.tiers[i % 3]} />
      ))}
      <g fill={colors.snow}>
        {pine.snow.map((s) => (
          <polygon key={s} points={s} />
        ))}
      </g>
    </g>
  );
}

function Church() {
  const c = HAMLET.church;
  return (
    <g>
      <polygon points={c.nave} fill="#414b7a" />
      <polygon points={c.naveRoof} fill="#353e68" />
      <polygon points={c.tower} fill="#47517f" />
      <polygon points={c.spire} fill="#353e68" />
      <polygon points={c.snow} fill="#dfe2ee" />
      <path d={c.cross} stroke="#353e68" strokeWidth="3" fill="none" />
      <circle cx={c.clock.x} cy={c.clock.y} r="7" fill="#f3e7c8" />
      {c.windows.map((w) => (
        <rect
          key={`${w.x}-${w.y}`}
          className="hamlet-win"
          x={w.x}
          y={w.y}
          width="6"
          height="10"
          rx="3"
        />
      ))}
    </g>
  );
}

/* ───────────────────────── neige ───────────────────────── */

type Flake = {
  x: number;
  y: number;
  r: number;
  vy: number;
  sway: number;
  phase: number;
  alpha: number;
};

function letItSnow(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return undefined;
  let w = 0;
  let h = 0;
  let dpr = 1;
  const flakes: Flake[] = [];

  const make = (anywhere: boolean): Flake => {
    const r = 0.9 + Math.random() ** 2 * 2.7;
    return {
      x: Math.random() * w,
      y: anywhere ? Math.random() * h : -6,
      r,
      vy: 14 + r * 11 + Math.random() * 6,
      sway: 6 + r * 5,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.5 + (r / 3.6) * 0.45,
    };
  };

  const resize = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    const target = Math.round(Math.min(110, Math.max(34, (w * h) / 15000)));
    while (flakes.length < target) flakes.push(make(true));
    flakes.length = target;
  };
  resize();

  let frame = 0;
  let last = performance.now();
  const tick = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "#fdfbf6";
    for (const flake of flakes) {
      flake.y += flake.vy * dt;
      flake.phase += dt * 0.9;
      if (flake.y > h + 6) Object.assign(flake, make(false));
      ctx.globalAlpha = flake.alpha;
      ctx.beginPath();
      ctx.arc(
        flake.x + Math.sin(flake.phase) * flake.sway,
        flake.y,
        flake.r,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }
    frame = requestAnimationFrame(tick);
  };

  const onVisibility = () => {
    cancelAnimationFrame(frame);
    if (!document.hidden) {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }
  };
  frame = requestAnimationFrame(tick);
  window.addEventListener("resize", resize);
  document.addEventListener("visibilitychange", onVisibility);
  return () => {
    cancelAnimationFrame(frame);
    window.removeEventListener("resize", resize);
    document.removeEventListener("visibilitychange", onVisibility);
  };
}

/* ───────────────────────── maquette (parallaxe) ───────────────────────── */

function parallax(root: HTMLElement) {
  const layers = Array.from(
    root.querySelectorAll<HTMLElement>("[data-depth]"),
  ).map((el) => ({ el, depth: Number(el.dataset.depth) }));
  let x = 0;
  let y = 0;
  let tx = 0;
  let ty = 0;
  let frame = 0;

  const step = () => {
    x += (tx - x) * 0.06;
    y += (ty - y) * 0.06;
    for (const { el, depth } of layers) {
      el.style.transform = `translate3d(${(-x * depth).toFixed(2)}px, ${(-y * depth * 0.3).toFixed(2)}px, 0)`;
    }
    frame =
      Math.abs(tx - x) + Math.abs(ty - y) > 0.002
        ? requestAnimationFrame(step)
        : 0;
  };
  const onMove = (e: PointerEvent) => {
    tx = (e.clientX / window.innerWidth - 0.5) * 2;
    ty = (e.clientY / window.innerHeight - 0.5) * 2;
    if (!frame) frame = requestAnimationFrame(step);
  };
  window.addEventListener("pointermove", onMove, { passive: true });
  return () => {
    window.removeEventListener("pointermove", onMove);
    cancelAnimationFrame(frame);
  };
}
