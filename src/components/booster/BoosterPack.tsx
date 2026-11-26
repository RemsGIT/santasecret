"use client";

import {
  animate,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useTransform,
} from "motion/react";
import {
  type PointerEvent,
  type Ref,
  useImperativeHandle,
  useRef,
} from "react";
import { GAME } from "@/config/game";
import { useTilt } from "@/hooks/useTilt";
import { de } from "@/lib/french";
import { burst, PALETTES } from "@/lib/fx";
import { seededRng } from "@/lib/random";
import { BOOSTER_SIZE } from "@/lib/schema";
import { sfx } from "@/lib/sfx";
import { HouseArt, type HouseLook } from "../village/House";
import { pine } from "../village/scenery";

/** Hauteur des pointillés (bas de la soudure du haut), en % de la hauteur. */
export const TEAR_Y = 10;

const fmt = (n: number) => `${n.toFixed(2)}%`;

/* Bord déchiré irrégulier (calculé une fois, identique pour la bande et le corps). */
const jagged = (() => {
  const rng = seededRng(2512);
  return Array.from({ length: 34 }, (_, i) => {
    const x = (i * 100) / 33;
    const y = TEAR_Y + (i === 0 || i === 33 ? 0 : (rng() - 0.5) * 1.1);
    return `${fmt(x)} ${fmt(y)}`;
  });
})();

/* Bords dentelés des soudures, en haut et en bas du booster. */
const TEETH = 32;
const TOOTH = 0.9;
const zigzag = (edge: "top" | "bottom") =>
  Array.from({ length: TEETH * 2 + 1 }, (_, i) => {
    const x = fmt((i * 100) / (TEETH * 2));
    const inward = i % 2 === 1;
    if (edge === "top") return `${x} ${inward ? fmt(TOOTH) : "0%"}`;
    return `${x} ${inward ? fmt(100 - TOOTH) : "100%"}`;
  });

/* Le sachet bombé se pince un peu sous les soudures. */
const PINCH: [number, number][] = [
  [0.8, 11],
  [2.1, 13.5],
  [2.6, 17],
  [2.6, 83],
  [2.1, 87],
  [0.8, 90],
  [0, 92],
];
const rightSide = PINCH.map(([x, y]) => `${fmt(100 - x)} ${fmt(y)}`);
const leftSide = [...PINCH].reverse().map(([x, y]) => `${fmt(x)} ${fmt(y)}`);

const STRIP_CLIP = `polygon(${zigzag("top").join(", ")}, ${[...jagged].reverse().join(", ")})`;
const BODY_CLIP = `polygon(${jagged.join(", ")}, ${rightSide.join(", ")}, ${zigzag("bottom").reverse().join(", ")}, ${leftSide.join(", ")})`;

/* Plis de la pellicule près des soudures (en % du sachet). */
const CREASES = [
  "M5 10.5 L9 19",
  "M13 10.5 L15.5 16",
  "M29 10.5 L30 14",
  "M71 10.5 L70 14",
  "M87 10.5 L84.5 16",
  "M95 10.5 L91 19",
  "M5 91.5 L9 83",
  "M15 91.5 L17 86",
  "M50 91.5 L50 88.5",
  "M85 91.5 L83 86",
  "M95 91.5 L91 83",
];

const PACK_PINES = (() => {
  const rng = seededRng(64);
  return [
    pine(26, 404, 128, rng),
    pine(70, 410, 84, rng),
    pine(230, 412, 80, rng),
    pine(276, 402, 132, rng),
  ];
})();

const SNOWFLAKES = (() => {
  const rng = seededRng(1225);
  return Array.from({ length: 26 }, () => ({
    x: rng() * 300,
    y: 60 + rng() * 260,
    r: 0.8 + rng() * 1.6,
    o: 0.45 + rng() * 0.45,
  }));
})();

/** L'illustration imprimée du booster (identique sur la bande et le corps). */
function BoosterArt({
  giverName,
  look,
}: {
  giverName: string;
  look: HouseLook;
}) {
  return (
    <div className="bst">
      <div className="bst__scene" aria-hidden="true">
        <svg
          viewBox="0 0 300 500"
          preserveAspectRatio="xMidYMid slice"
          className="bst__bg"
          aria-hidden="true"
        >
          <g fill="#fdfbf6">
            {SNOWFLAKES.map((f) => (
              <circle
                key={`${f.x}-${f.y}`}
                cx={f.x}
                cy={f.y}
                r={f.r}
                opacity={f.o}
              />
            ))}
          </g>
          <polygon
            points="-10,330 40,272 92,312 150,250 214,306 262,268 310,300 310,360 -10,360"
            fill="#8a90b6"
          />
          <g fill="#e3e1ee">
            <polygon points="150,250 170,272 160,270 149,279 138,269 131,272" />
            <polygon points="262,268 278,285 269,283 261,290 252,282 246,284" />
            <polygon points="40,272 56,290 47,288 39,295 30,287 24,289" />
          </g>
          <path
            d="M-10 352 C60 330 120 346 170 338 S260 330 310 342 V420 H-10Z"
            fill="#55608f"
          />
          {PACK_PINES.map((p) => (
            <g key={p.trunk}>
              <polygon points={p.trunk} fill="#3a2c28" />
              {p.tiers.map((t, i) => (
                <polygon
                  key={t}
                  points={t}
                  fill={i % 2 ? "#2c4c48" : "#24423f"}
                />
              ))}
              <g fill="#e8ebf3">
                {p.snow.map((sn) => (
                  <polygon key={sn} points={sn} />
                ))}
              </g>
            </g>
          ))}
          <path
            d="M-10 370 C70 352 140 372 200 362 S280 356 310 366 V510 H-10Z"
            fill="#f6f2ea"
          />
        </svg>
        <div className="bst__glow" />
        <HouseArt
          look={look}
          lit="all"
          wreath
          smoke
          base={false}
          className="bst__house"
        />
      </div>

      <div className="bst__crimp" data-edge="top">
        <span>▸▸ Déchire ici ▸▸</span>
      </div>

      <div className="bst__logo">
        <small>Cartes à collectionner</small>
        <b>{GAME.title}</b>
        <em>{GAME.titleAccent}</em>
      </div>

      <div className="bst__badge">
        <b>{BOOSTER_SIZE}</b>
        cartes
      </div>

      <div className="bst__label">
        <small>Pour</small>
        <b>{giverName}</b>
      </div>

      <div className="bst__crimp" data-edge="bottom">
        <span>{GAME.edition} · Édition du village</span>
      </div>

      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className="bst__creases"
        aria-hidden="true"
      >
        <g fill="none" strokeLinecap="round" vectorEffect="non-scaling-stroke">
          {CREASES.map((d) => (
            <g key={d}>
              <path
                d={d}
                stroke="rgb(0 0 0 / 0.35)"
                strokeWidth="2"
                vectorEffect="non-scaling-stroke"
                transform="translate(0.5 0)"
              />
              <path
                d={d}
                stroke="rgb(255 255 255 / 0.45)"
                strokeWidth="1.2"
                vectorEffect="non-scaling-stroke"
              />
            </g>
          ))}
        </g>
      </svg>
      <div className="bst__sheen" />
      <div className="bst__foil" />
    </div>
  );
}

/**
 * Le booster. On l'ouvre en tirant la languette le long des pointillés,
 * sous la soudure du haut (ou avec la touche Entrée).
 */
export type BoosterPackHandle = { open: () => void };

export function BoosterPack({
  giverName,
  look,
  onTorn,
  ref,
}: {
  giverName: string;
  /** La maison du participant, imprimée sur son booster. */
  look: HouseLook;
  onTorn: () => void;
  ref?: Ref<BoosterPackHandle>;
}) {
  const packRef = useRef<HTMLDivElement>(null);
  const progress = useMotionValue(0);
  const torn = useRef(false);
  const lastFx = useRef(0);
  useTilt(packRef, { max: 10 });

  const stripRotate = useTransform(progress, [0, 1], [0, -6]);
  const stripY = useTransform(progress, [0, 1], [0, -6]);
  const shake = useMotionValue(0);

  useMotionValueEvent(progress, "change", (v) => {
    const el = packRef.current;
    el?.style.setProperty("--tear-progress", String(v));
    el?.toggleAttribute("data-pulling", v > 0);
    if (v - lastFx.current > 0.035) {
      lastFx.current = v;
      sfx.tearGrain(0.5 + v);
      const r = el?.getBoundingClientRect();
      if (r) {
        burst({
          x: r.left + r.width * v,
          y: r.top + (r.height * TEAR_Y) / 100,
          count: 3,
          colors: PALETTES.pack,
          speed: [60, 180],
          spread: Math.PI * 0.8,
          size: [1.5, 2.5],
          life: [0.6, 1],
        });
      }
      shake.set((Math.random() - 0.5) * 2);
    }
  });

  const complete = () => {
    if (torn.current) return;
    torn.current = true;
    packRef.current?.setAttribute("data-torn", "");
    shake.set(0);
    onTorn();
  };

  const auto = () => {
    if (torn.current) return;
    animate(progress, 1, {
      duration: 0.9 * (1 - progress.get()) + 0.1,
      ease: [0.45, 0, 0.2, 1],
      onComplete: complete,
    });
  };
  useImperativeHandle(ref, () => ({ open: auto }));

  const track = (e: PointerEvent<HTMLDivElement>) => {
    const r = packRef.current?.getBoundingClientRect();
    if (!r || torn.current) return;
    const p = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    if (p > progress.get()) progress.set(p);
    if (p >= 0.97) complete();
  };

  return (
    <motion.div className="pack-float absolute inset-0" style={{ x: shake }}>
      {/* biome-ignore lint/a11y/useSemanticElements: le booster contient lui-même des zones interactives */}
      <div
        ref={packRef}
        className="pack"
        style={{ "--tear-y": `${TEAR_Y}%` } as React.CSSProperties}
        tabIndex={0}
        role="button"
        aria-label={`Ouvrir le booster ${de(giverName)}`}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            auto();
          }
        }}
      >
        <div className="pack__shadow" />
        <div className="pack__layer pack__body" style={{ clipPath: BODY_CLIP }}>
          <BoosterArt giverName={giverName} look={look} />
        </div>
        <div className="pack__layer pack__strip">
          <motion.div
            className="pack__layer"
            style={{
              clipPath: STRIP_CLIP,
              rotate: stripRotate,
              y: stripY,
              transformOrigin: `100% ${TEAR_Y}%`,
            }}
          >
            <BoosterArt giverName={giverName} look={look} />
          </motion.div>
        </div>
        <div className="pack__tear" />
        <div className="pack__slit" />
        <div className="pack__handle" aria-hidden="true">
          Tire
        </div>
        <div
          className="pack__hit"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            track(e);
          }}
          onPointerMove={(e) => {
            if (e.currentTarget.hasPointerCapture(e.pointerId)) track(e);
          }}
          onPointerUp={() => {
            if (progress.get() >= 0.9) auto();
          }}
        />
      </div>
    </motion.div>
  );
}
