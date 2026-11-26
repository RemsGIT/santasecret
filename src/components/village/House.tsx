import { type CSSProperties, useId } from "react";
import { PARTICIPANTS } from "@/config/participants";

/**
 * Maisons à colombages en papier découpé. Chaque participant a la sienne
 * dans la grande rue ; ses fenêtres s'allument quand il a découvert à qui
 * il offre son cadeau.
 */
export type HouseLook = {
  /** Largeur en unités du dessin (la hauteur en découle). */
  width: number;
  floors: 2 | 3;
  gable: "pointed" | "stepped" | "hipped";
  pattern: "x" | "chevron" | "posts";
  facade: string;
  beams: string;
  roof: string;
  shutters?: string;
  door: string;
  /** Position de la cheminée, de 0 (gauche) à 1 (droite). */
  chimney: number;
  doorRight?: boolean;
};

export const HOUSE_LOOKS: HouseLook[] = [
  {
    width: 128,
    floors: 2,
    gable: "pointed",
    pattern: "x",
    facade: "#eba59b",
    beams: "#5b3a26",
    roof: "#a5452e",
    shutters: "#3f7a5a",
    door: "#2d6a4f",
    chimney: 0.3,
  },
  {
    width: 108,
    floors: 3,
    gable: "stepped",
    pattern: "posts",
    facade: "#ecc271",
    beams: "#5b3a26",
    roof: "#8e3b28",
    shutters: "#2f5487",
    door: "#8a2f25",
    chimney: 0.72,
    doorRight: true,
  },
  {
    width: 148,
    floors: 2,
    gable: "hipped",
    pattern: "chevron",
    facade: "#a9c6d9",
    beams: "#4a3426",
    roof: "#5e4d63",
    door: "#2f5487",
    chimney: 0.76,
  },
  {
    width: 116,
    floors: 3,
    gable: "pointed",
    pattern: "chevron",
    facade: "#bdd09f",
    beams: "#5b3a26",
    roof: "#a5452e",
    shutters: "#7a4a2c",
    door: "#c23b2e",
    chimney: 0.68,
  },
  {
    width: 132,
    floors: 2,
    gable: "stepped",
    pattern: "x",
    facade: "#f1e2c3",
    beams: "#8a3326",
    roof: "#5f4a5a",
    shutters: "#2d6a4f",
    door: "#2d6a4f",
    chimney: 0.28,
  },
  {
    width: 112,
    floors: 2,
    gable: "pointed",
    pattern: "posts",
    facade: "#cdb6d6",
    beams: "#4e2e1b",
    roof: "#a5452e",
    shutters: "#2f5487",
    door: "#7a4a2c",
    chimney: 0.7,
    doorRight: true,
  },
  {
    width: 140,
    floors: 3,
    gable: "hipped",
    pattern: "x",
    facade: "#e9b58a",
    beams: "#5b3a26",
    roof: "#8e3b28",
    door: "#2d6a4f",
    chimney: 0.24,
  },
  {
    width: 124,
    floors: 2,
    gable: "pointed",
    pattern: "chevron",
    facade: "#d6e2e6",
    beams: "#4a3426",
    roof: "#a5452e",
    shutters: "#c23b2e",
    door: "#8a2f25",
    chimney: 0.72,
  },
];

/** La maison d'un participant (la même partout : rue, booster, dos de carte). */
export function lookFor(participantId: string): HouseLook {
  const i = Math.max(
    0,
    PARTICIPANTS.findIndex((p) => p.id === participantId),
  );
  return HOUSE_LOOKS[i % HOUSE_LOOKS.length] as HouseLook;
}

const GROUND_FLOOR = 44;
const UPPER_FLOOR = 34;
const BASE = 54;
const TOP = 24;

const SNOW = "#f6f2ea";
const FRAME = "#f8f0e2";
const GLASS = "#34405f";
const LAMP = "#ffc85a";

export function houseLayout(look: HouseLook) {
  const W = look.width;
  const x0 = 10;
  const x1 = W - 10;
  const fw = x1 - x0;
  const roofH = Math.round(fw * (look.gable === "hipped" ? 0.42 : 0.66));
  const top = TOP;
  const eave = top + roofH;
  const ground = eave + GROUND_FLOOR + UPPER_FLOOR * (look.floors - 1);
  const H = ground + BASE;
  const bays = fw >= 118 ? 3 : 2;
  return { W, H, x0, x1, fw, roofH, top, eave, ground, bays, bayW: fw / bays };
}

type Layout = ReturnType<typeof houseLayout>;
type Win = { x: number; y: number; w: number; h: number; ground?: boolean };

const STEPS = 4;

function stepped(L: Layout) {
  const stepW = L.fw / 2 / (STEPS + 0.5);
  const stepH = (L.roofH - 6) / STEPS;
  const left: [number, number][] = [];
  const right: [number, number][] = [];
  for (let i = 0; i < STEPS; i++) {
    left.push([L.x0 + i * stepW, L.eave - i * stepH]);
    left.push([L.x0 + i * stepW, L.eave - (i + 1) * stepH]);
    right.unshift([L.x1 - i * stepW, L.eave - i * stepH]);
    right.unshift([L.x1 - i * stepW, L.eave - (i + 1) * stepH]);
  }
  const copings = Array.from({ length: STEPS }, (_, i) => {
    const y = L.eave - (i + 1) * stepH;
    const last = i === STEPS - 1;
    return {
      left: { x: L.x0 + i * stepW, y, w: last ? L.fw - 2 * i * stepW : stepW },
      right: last ? null : { x: L.x1 - (i + 1) * stepW, y, w: stepW },
    };
  });
  const topAt = (x: number) => {
    const d = Math.min(x - L.x0, L.x1 - x);
    const i = Math.max(0, Math.min(STEPS - 1, Math.floor(d / stepW)));
    return L.eave - (i + 1) * stepH;
  };
  const widthAt = (y: number) => {
    const i = Math.min(STEPS - 1, Math.floor((L.eave - y) / stepH));
    return { from: L.x0 + i * stepW, to: L.x1 - i * stepW };
  };
  const wall = [...left, ...right].map((p) => p.join(",")).join(" ");
  return { wall, copings, topAt, widthAt };
}

function roofAt(L: Layout, look: HouseLook, x: number) {
  if (look.gable === "hipped") {
    const r0 = L.x0 + L.fw * 0.2;
    const r1 = L.x1 - L.fw * 0.2;
    if (x >= r0 && x <= r1) return L.top + 6;
    const from = x < r0 ? L.x0 - 9 : L.x1 + 9;
    const to = x < r0 ? r0 : r1;
    const t = (x - from) / (to - from);
    return L.eave + 3 - t * (L.eave + 3 - L.top - 6);
  }
  if (look.gable === "stepped") return stepped(L).topAt(x);
  const half = L.W / 2 - (L.x0 - 8);
  return L.top + (Math.abs(x - L.W / 2) / half) * (L.eave + 5 - L.top);
}

/** Le dessin de la maison seul (aussi utilisé hors de l'accueil). */
export function HouseArt({
  look,
  lit = 0,
  wreath = false,
  smoke = false,
  base = true,
  className = "",
}: {
  look: HouseLook;
  /** Nombre de fenêtres allumées, ou toute la maison. */
  lit?: number | "all";
  wreath?: boolean;
  smoke?: boolean;
  /** Avec la congère devant la maison (accueil), ou juste un liseré de neige. */
  base?: boolean;
  className?: string;
}) {
  const id = useId().replace(/[^\w-]/g, "");
  const glowId = `glow-${id}`;
  const shadowId = `shadow-${id}`;
  const L = houseLayout(look);
  const { W, H, x0, x1, fw, top, eave, ground, bays, bayW, roofH } = L;
  const withShutters = Boolean(look.shutters) && bays === 2;
  const upperFloors = look.floors - 1;
  const groundTop = ground - GROUND_FLOOR;

  /* Fenêtres, dans l'ordre où elles s'allument */
  const windows: Win[] = [];
  for (let f = upperFloors - 1; f >= 0; f--) {
    for (let b = 0; b < bays; b++) {
      windows.push({
        x: x0 + bayW * (b + 0.5) - 7,
        y: eave + f * UPPER_FLOOR + 8,
        w: 14,
        h: 17,
      });
    }
  }
  const attic: Win =
    look.gable === "hipped"
      ? { x: W / 2 - 6, y: top + roofH * 0.32 + 5, w: 12, h: 13 }
      : { x: W / 2 - 6, y: eave - roofH * 0.26 - 18, w: 12, h: 14 };
  windows.push(attic);
  const doorBay = bays === 3 ? 1 : look.doorRight ? 1 : 0;
  for (let b = 0; b < bays; b++) {
    if (b === doorBay) continue;
    windows.push({
      x: x0 + bayW * (b + 0.5) - 7.5,
      y: groundTop + 9,
      w: 15,
      h: 18,
      ground: true,
    });
  }
  const isLit = (i: number) => lit === "all" || i < lit;

  /* Cheminée */
  const cx = W * look.chimney;
  const cTop = roofAt(L, look, cx) - 17;

  /* Porte */
  const dw = 19;
  const dh = 30;
  const dx = x0 + bayW * (doorBay + 0.5) - dw / 2;
  const doorPath = `M${dx} ${ground} V${ground - dh + dw / 2} A${dw / 2} ${dw / 2} 0 0 1 ${dx + dw} ${ground - dh + dw / 2} V${ground} Z`;

  const steps = look.gable === "stepped" ? stepped(L) : null;
  const collarY = eave - roofH * 0.26;
  const bottom = base ? H : ground + 9;

  return (
    <svg
      viewBox={`0 0 ${W} ${bottom}`}
      className={className}
      overflow="visible"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={glowId}>
          <stop offset="0" stopColor={LAMP} stopOpacity="0.6" />
          <stop offset="1" stopColor={LAMP} stopOpacity="0" />
        </radialGradient>
        <filter
          id={shadowId}
          x="-20%"
          y="-20%"
          width="140%"
          height="140%"
          colorInterpolationFilters="sRGB"
        >
          <feDropShadow
            dx="0"
            dy="3"
            stdDeviation="3"
            floodColor="#0e1224"
            floodOpacity="0.35"
          />
        </filter>
      </defs>

      {/* La maison projette son ombre ; la neige devant, non. */}
      <g filter={`url(#${shadowId})`}>
        {/* Cheminée, derrière le toit */}
        <rect
          x={cx - 5.5}
          y={cTop}
          width="11"
          height={eave - cTop}
          fill="#7d5a4a"
        />
        <rect x={cx - 7} y={cTop - 2} width="14" height="4" fill="#5c4136" />
        <rect
          x={cx - 7.5}
          y={cTop - 5.5}
          width="15"
          height="4.5"
          rx="2.25"
          fill={SNOW}
        />

        {/* Toit à croupe (vu de face) */}
        {look.gable === "hipped" && (
          <g>
            <polygon
              points={`${x0 - 9},${eave + 3} ${x0 + fw * 0.2},${top + 6} ${x1 - fw * 0.2},${top + 6} ${x1 + 9},${eave + 3}`}
              fill={look.roof}
            />
            {Array.from(
              { length: Math.floor((eave - top - 12) / 7) },
              (_, i) => {
                const y = top + 14 + i * 7;
                const t = (y - top - 6) / (eave + 3 - top - 6);
                const from = x0 + fw * 0.2 - t * (fw * 0.2 + 9);
                return (
                  <path
                    key={y}
                    d={`M${from} ${y} H${W - from}`}
                    stroke="rgb(0 0 0 / 0.16)"
                    strokeWidth="1"
                  />
                );
              },
            )}
            {/* Lucarne */}
            <rect
              x={W / 2 - 13}
              y={top + roofH * 0.32}
              width="26"
              height={eave - top - roofH * 0.32 + 1}
              fill={look.facade}
            />
            <polygon
              points={`${W / 2 - 17},${top + roofH * 0.32 + 2} ${W / 2},${top + roofH * 0.32 - 12} ${W / 2 + 17},${top + roofH * 0.32 + 2}`}
              fill={look.roof}
            />
            <path
              d={`M${W / 2 - 18} ${top + roofH * 0.32 + 1} L${W / 2} ${top + roofH * 0.32 - 14} L${W / 2 + 18} ${top + roofH * 0.32 + 1}`}
              stroke={SNOW}
              strokeWidth="4"
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        )}

        {/* Pignon */}
        {look.gable === "pointed" && (
          <polygon
            points={`${x0},${eave} ${W / 2},${top + 6} ${x1},${eave}`}
            fill={look.facade}
          />
        )}
        {steps && <polygon points={steps.wall} fill={look.facade} />}

        {/* Façade, rez-de-chaussée crépi et soubassement en pierre */}
        <rect
          x={x0}
          y={eave}
          width={fw}
          height={ground - eave + 12}
          fill={look.facade}
        />
        <rect
          x={x0}
          y={groundTop}
          width={fw}
          height={GROUND_FLOOR + 12}
          fill="rgb(60 40 30 / 0.07)"
        />
        <rect x={x0} y={ground - 7} width={fw} height="19" fill="#b7ab9d" />
        <path
          d={`M${x0} ${ground - 3.5} H${x1}`}
          stroke="rgb(60 40 30 / 0.25)"
          strokeWidth="0.8"
          strokeDasharray="7 3"
        />

        {/* Lumière des fenêtres sur le mur */}
        {windows.map((w, i) => (
          <circle
            key={`glow-${w.x}-${w.y}`}
            className="house__glow"
            cx={w.x + w.w / 2}
            cy={w.y + w.h / 2}
            r={w.h * 1.3}
            fill={`url(#${glowId})`}
            opacity={isLit(i) ? 1 : 0}
          />
        ))}

        {/* Colombages */}
        <g
          stroke={look.beams}
          strokeWidth="3.2"
          strokeLinecap="square"
          fill="none"
        >
          <Beams L={L} look={look} withShutters={withShutters} />
          {look.gable === "pointed" && (
            <path
              d={`M${W / 2 - (fw / 2) * 0.74} ${collarY} H${W / 2 + (fw / 2) * 0.74} M${W / 2 - 9} ${collarY} L${x0 + fw * 0.12} ${eave} M${W / 2 + 9} ${collarY} L${x1 - fw * 0.12} ${eave}`}
            />
          )}
          {steps && (
            <path
              d={`M${steps.widthAt(collarY).from} ${collarY} H${steps.widthAt(collarY).to} M${W / 2} ${collarY} V${eave}`}
            />
          )}
        </g>

        {/* Fenêtres */}
        {windows.map((w, i) => (
          <Window
            key={`${w.x}-${w.y}`}
            win={w}
            lit={isLit(i)}
            shutters={
              !w.ground && w !== attic && withShutters
                ? look.shutters
                : undefined
            }
            box={w !== attic}
          />
        ))}

        {/* Porte */}
        <path d={doorPath} fill="none" stroke="#efe5d5" strokeWidth="3.4" />
        <path d={doorPath} fill={look.door} />
        <path
          d={`M${dx + 2.5} ${ground - dh + dw / 2} A${dw / 2 - 2.5} ${dw / 2 - 2.5} 0 0 1 ${dx + dw - 2.5} ${ground - dh + dw / 2} Z`}
          className="house__glass"
          fill={lit === "all" ? LAMP : GLASS}
        />
        <path
          d={`M${dx + dw / 2} ${ground - dh + dw / 2 + 3} V${ground - 2}`}
          stroke="rgb(0 0 0 / 0.22)"
          strokeWidth="1"
        />
        <circle cx={dx + dw - 4.5} cy={ground - 11} r="1.3" fill="#f0d080" />
        {wreath && <DoorWreath x={dx + dw / 2} y={ground - dh + dw / 2 + 7} />}

        {/* Toit du pignon pointu, puis la neige */}
        {look.gable === "pointed" && (
          <g fill="none" strokeLinejoin="miter">
            <path
              d={`M${x0 - 8} ${eave + 5} L${W / 2} ${top} L${x1 + 8} ${eave + 5}`}
              stroke={look.roof}
              strokeWidth="10"
            />
            <path
              d={`M${x0 - 9} ${eave + 1} L${W / 2} ${top - 4.5} L${x1 + 9} ${eave + 1}`}
              stroke={SNOW}
              strokeWidth="5.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        )}
        {steps?.copings.map(({ left, right }) => (
          <g key={left.y}>
            {[left, right].map(
              (c) =>
                c && (
                  <g key={c.x}>
                    <rect
                      x={c.x - 1.5}
                      y={c.y - 3}
                      width={c.w + 3}
                      height="3.5"
                      fill="#e9dfcf"
                    />
                    <rect
                      x={c.x - 2}
                      y={c.y - 6.5}
                      width={c.w + 4}
                      height="4.2"
                      rx="2.1"
                      fill={SNOW}
                    />
                  </g>
                ),
            )}
          </g>
        ))}
        {look.gable === "hipped" && (
          <g>
            <path
              d={`M${x0 - 9} ${eave + 3} L${x0 + fw * 0.2} ${top + 6} M${x1 + 9} ${eave + 3} L${x1 - fw * 0.2} ${top + 6}`}
              stroke={SNOW}
              strokeWidth="4"
              strokeLinecap="round"
            />
            <rect
              x={x0 + fw * 0.2 - 6}
              y={top + 1}
              width={fw * 0.6 + 12}
              height="9"
              rx="4.5"
              fill={SNOW}
            />
            <path
              d={`M${x0 - 10} ${eave + 3} H${x1 + 10}`}
              stroke={SNOW}
              strokeWidth="3.2"
              strokeLinecap="round"
            />
          </g>
        )}
      </g>

      {smoke && (
        <g className="smoke">
          <circle cx={cx} cy={cTop - 6} r="3.4" />
          <circle cx={cx} cy={cTop - 6} r="3.4" />
          <circle cx={cx} cy={cTop - 6} r="3.4" />
        </g>
      )}

      {/* Neige devant la maison */}
      <path
        d={`M0 ${bottom} L0 ${Math.min(bottom, ground + 11)} C${W * 0.18} ${ground - 1}, ${W * 0.34} ${ground + 4}, ${W * 0.5} ${ground + 1.5} C${W * 0.66} ${ground - 1}, ${W * 0.84} ${ground + 5}, ${W} ${ground + 9} L${W} ${bottom} Z`}
        fill={SNOW}
      />
      <rect
        x={x0 + 3}
        y={ground + 2}
        width={fw - 6}
        height="3"
        rx="1.5"
        fill="#dce1eb"
      />
    </svg>
  );
}

function Beams({
  L,
  look,
  withShutters,
}: {
  L: Layout;
  look: HouseLook;
  withShutters: boolean;
}) {
  const { x0, x1, eave, bays, bayW } = L;
  const upper = look.floors - 1;
  const bottom = eave + upper * UPPER_FLOOR;
  const margin = withShutters ? 7.5 : 2.5;
  const free = (bayW - 14) / 2 - margin - 1.5;
  const d: string[] = [];

  for (let f = 0; f <= upper; f++)
    d.push(`M${x0} ${eave + f * UPPER_FLOOR} H${x1}`);
  const posts = [x0 + 1.6, x1 - 1.6];
  for (let b = 1; b < bays; b++) posts.push(x0 + b * bayW);
  for (const x of posts) d.push(`M${x} ${eave} V${bottom}`);

  for (let f = 0; f < upper; f++) {
    const y0 = eave + f * UPPER_FLOOR;
    const y1 = y0 + UPPER_FLOOR;
    if (look.pattern === "posts") {
      for (let b = 0; b < bays; b++) {
        const wx = x0 + bayW * (b + 0.5) - 7;
        d.push(
          `M${wx - margin} ${y0} V${y1} M${wx + 14 + margin} ${y0} V${y1}`,
        );
        d.push(`M${wx - margin} ${y0 + 28} H${wx + 14 + margin}`);
      }
      continue;
    }
    for (let b = 1; b < bays; b++) {
      const bx = x0 + b * bayW;
      if (look.pattern === "x") {
        d.push(
          `M${bx - free} ${y0} L${bx + free} ${y1} M${bx + free} ${y0} L${bx - free} ${y1}`,
        );
      } else {
        d.push(`M${bx - free} ${y1} L${bx} ${y0 + 3} L${bx + free} ${y1}`);
      }
    }
    d.push(`M${x0 + 1.6} ${y1} L${x0 + 1.6 + free} ${y0}`);
    d.push(`M${x1 - 1.6} ${y1} L${x1 - 1.6 - free} ${y0}`);
  }
  return <path d={d.join(" ")} />;
}

function Window({
  win: { x, y, w, h, ground },
  lit,
  shutters,
  box,
}: {
  win: Win;
  lit: boolean;
  shutters?: string;
  box: boolean;
}) {
  return (
    <g>
      {shutters && (
        <g fill={shutters}>
          <rect x={x - 6.5} y={y} width="5.5" height={h} rx="0.8" />
          <rect x={x + w + 1} y={y} width="5.5" height={h} rx="0.8" />
          <g fill="rgb(0 0 0 / 0.32)">
            <path d={heart(x - 3.75, y + h / 2)} />
            <path d={heart(x + w + 3.75, y + h / 2)} />
          </g>
        </g>
      )}
      <rect
        className="house__glass"
        data-ground={ground ? "" : undefined}
        x={x}
        y={y}
        width={w}
        height={h}
        rx="1.2"
        fill={lit ? LAMP : GLASS}
      />
      <rect
        className="house__glow"
        x={x + 2}
        y={y + 2}
        width={w - 4}
        height={h - 4}
        fill="#ffe8ad"
        opacity={lit ? 0.75 : 0}
      />
      <path
        d={`M${x + w / 2} ${y} V${y + h} M${x} ${y + h * 0.45} H${x + w}`}
        stroke={FRAME}
        strokeWidth="1.1"
      />
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx="1.2"
        fill="none"
        stroke={FRAME}
        strokeWidth="1.6"
      />
      {box && (
        <g>
          <rect
            x={x - 2}
            y={y + h + 1}
            width={w + 4}
            height="4"
            fill="#6b4128"
          />
          <rect
            x={x - 2.6}
            y={y + h - 0.4}
            width={w + 5.2}
            height="2.8"
            rx="1.4"
            fill={SNOW}
          />
        </g>
      )}
    </g>
  );
}

/** Petit cœur découpé dans les volets (centré sur x, y). */
function heart(x: number, y: number) {
  return `M${x} ${y + 2.2} C${x - 2.6} ${y + 0.4}, ${x - 2.6} ${y - 2.4}, ${x - 0.9} ${y - 2.2} C${x - 0.3} ${y - 2.1}, ${x} ${y - 1.5}, ${x} ${y - 1.1} C${x} ${y - 1.5}, ${x + 0.3} ${y - 2.1}, ${x + 0.9} ${y - 2.2} C${x + 2.6} ${y - 2.4}, ${x + 2.6} ${y + 0.4}, ${x} ${y + 2.2} Z`;
}

function DoorWreath({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <circle
        cx={x}
        cy={y}
        r="4.6"
        fill="none"
        stroke="#2f6a45"
        strokeWidth="3"
      />
      <circle
        cx={x}
        cy={y}
        r="4.6"
        fill="none"
        stroke="#3f8a5c"
        strokeWidth="1.2"
        strokeDasharray="1.5 2"
      />
      <circle cx={x - 2.8} cy={y - 3} r="0.9" fill="#d9493b" />
      <circle cx={x + 3.2} cy={y - 1.8} r="0.9" fill="#d9493b" />
      <path
        d={`M${x} ${y + 4} l-2.6 -1.4 v2.8 Z M${x} ${y + 4} l2.6 -1.4 v2.8 Z`}
        fill="#c23b2e"
      />
    </g>
  );
}

/** Une maison de la grande rue, avec la planche à son nom. */
export function House({
  look,
  name,
  status,
  statusLabel,
  tilt,
  denied,
  onPick,
}: {
  look: HouseLook;
  name: string;
  status: "pending" | "opening" | "opened";
  statusLabel: string;
  tilt: number;
  denied: boolean;
  onPick: () => void;
}) {
  const L = houseLayout(look);
  const plankY = L.ground + 8;
  const statusY = plankY + look.width * 0.17 + 5;
  const style = {
    "--w": look.width,
    "--tilt": `${tilt}deg`,
    "--plank-y": `${(plankY / L.H) * 100}%`,
    "--status-y": `${(statusY / L.H) * 100}%`,
  } as CSSProperties;

  return (
    <button
      type="button"
      className={`house ${denied ? "animate-shake" : ""}`}
      data-status={status}
      style={style}
      onClick={onPick}
      aria-label={`${name} · ${statusLabel}`}
    >
      <HouseArt
        look={look}
        className="house__art"
        lit={status === "opened" ? "all" : status === "opening" ? 1 : 0}
        wreath={status === "opened"}
        smoke={status === "opened"}
      />
      <span
        className="house__plank"
        data-long={name.length > 7 ? "" : undefined}
        data-xlong={name.length > 10 ? "" : undefined}
      >
        {name}
      </span>
      <span className="house__status">{statusLabel}</span>
    </button>
  );
}

/** Pictogramme de maison (pochette, petits encarts). */
export function HouseMark({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <rect x="25" y="8" width="4.5" height="8" fill="currentColor" />
      <path d="M10 18.5 V33 H30 V18.5 L20 10 Z" fill="currentColor" />
      <path
        d="M6 19.5 L20 7.5 L34 19.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="3.4"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <rect x="16.5" y="20.5" width="7" height="7.5" rx="1" fill={LAMP} />
    </svg>
  );
}
