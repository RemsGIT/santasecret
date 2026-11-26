import { useId } from "react";
import type { Scene } from "@/lib/kinds";
import { seededRng } from "@/lib/random";
import { type Pine, pine } from "../village/scenery";

/**
 * Le décor derrière l'illustration, choisi pour chaque carte, comme une
 * petite maquette en papier découpé : à la maison (papier peint, lambris,
 * tapis), la clairière dans la forêt, une fenêtre givrée, ou l'étagère de
 * la boulangerie (pain d'épices glacé). Les photos recouvrent ce décor.
 */
export function ArtScene({ scene }: { scene: Scene }) {
  const id = useId().replace(/[^\w-]/g, "");
  const Backdrop = SCENES[scene];
  return (
    <svg
      viewBox="0 0 200 130"
      preserveAspectRatio="xMidYMid slice"
      className="cardf__scene"
      aria-hidden="true"
    >
      <Backdrop id={id} />
    </svg>
  );
}

const SCENES: Record<Scene, (props: { id: string }) => React.ReactNode> = {
  maison: Home,
  foret: Forest,
  givre: Frost,
  boulangerie: Bakery,
};

/* ───────────────────────── À la maison ───────────────────────── */

const BUNTING = Array.from({ length: 11 }, (_, i) => {
  const x = 6 + i * 19;
  const t = (x - 100) / 100;
  const y = 7 + 9 * (1 - t * t);
  return { x, y, color: ["#c23b2e", "#2d6a4f", "#f1e2c3"][i % 3] };
});

function Home({ id }: { id: string }) {
  return (
    <>
      <defs>
        <pattern
          id={`wall-${id}`}
          width="14"
          height="14"
          patternUnits="userSpaceOnUse"
        >
          <rect width="14" height="14" fill="#f1e6cf" />
          <rect width="7" height="14" fill="#e9dbbf" />
          <circle cx="10.5" cy="4" r="1.1" fill="#c99a6a" />
          <circle cx="10.5" cy="11" r="1.1" fill="#b85a46" opacity="0.7" />
        </pattern>
      </defs>
      <rect width="200" height="130" fill={`url(#wall-${id})`} />
      {/* Guirlande de fanions */}
      <path
        d="M0 6 Q100 26 200 6"
        fill="none"
        stroke="#6b4128"
        strokeWidth="0.8"
      />
      {BUNTING.map((b) => (
        <path
          key={b.x}
          d={`M${b.x - 5} ${b.y} L${b.x + 5} ${b.y} L${b.x} ${b.y + 10} Z`}
          fill={b.color}
        />
      ))}
      {/* Lambris et parquet */}
      <rect y="78" width="200" height="30" fill="#c19a6b" />
      <rect y="76" width="200" height="4" fill="#9c7650" />
      {[18, 58, 98, 138, 178].map((x) => (
        <rect
          key={x}
          x={x - 14}
          y="84"
          width="28"
          height="18"
          rx="1.5"
          fill="none"
          stroke="rgb(90 60 30 / 0.28)"
          strokeWidth="1.2"
        />
      ))}
      <rect y="106" width="200" height="24" fill="#8a6440" />
      <path
        d="M0 113 H200 M0 121 H200 M40 106 V113 M120 106 V113 M80 113 V121 M160 113 V121 M30 121 V130 M140 121 V130"
        stroke="rgb(50 30 15 / 0.3)"
        strokeWidth="0.8"
      />
      {/* Tapis */}
      <ellipse cx="100" cy="114" rx="66" ry="11" fill="#b8322a" />
      <ellipse
        cx="100"
        cy="114"
        rx="58"
        ry="8"
        fill="none"
        stroke="#f1e2c3"
        strokeWidth="1"
        strokeDasharray="3 2"
      />
    </>
  );
}

/* ───────────────────────── La clairière ───────────────────────── */

const FOREST_PINES = (() => {
  const rng = seededRng(808);
  const far: Pine[] = [];
  for (let x = -6; x < 210; x += 13 + rng() * 10) {
    if (x > 62 && x < 138) continue;
    far.push(pine(x, 92, 30 + rng() * 16, rng));
  }
  return {
    far,
    near: [
      pine(10, 112, 92, rng),
      pine(38, 108, 62, rng),
      pine(166, 108, 60, rng),
      pine(192, 112, 96, rng),
    ],
  };
})();

function Forest({ id }: { id: string }) {
  return (
    <>
      <defs>
        <linearGradient id={`sky-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#c9dccf" />
          <stop offset="1" stopColor="#eef2e6" />
        </linearGradient>
      </defs>
      <rect width="200" height="130" fill={`url(#sky-${id})`} />
      <circle cx="152" cy="30" r="14" fill="#fbf6e6" opacity="0.9" />
      <PineGroup
        pines={FOREST_PINES.far}
        tiers={["#9fbfab", "#acc8b6"]}
        snow="#f4f6f1"
      />
      <path d="M0 96 C50 88 140 92 200 94 V130 H0Z" fill="#e4eae6" />
      <PineGroup
        pines={FOREST_PINES.near}
        tiers={["#24533e", "#2d6a4f"]}
        snow="#f6f2ea"
      />
      <path
        d="M0 108 C40 100 80 106 110 103 S170 100 200 106 V130 H0Z"
        fill="#f6f2ea"
      />
      <ellipse cx="100" cy="112" rx="34" ry="4" fill="rgb(60 80 70 / 0.14)" />
    </>
  );
}

/* ───────────────────────── La fenêtre givrée ───────────────────────── */

/** Petites fougères de givre qui partent d'un coin. */
const FROST = (() => {
  const rng = seededRng(42);
  const branches: string[] = [];
  const corners: [number, number, number][] = [
    [0, 0, 45],
    [200, 0, 135],
    [0, 130, -45],
    [200, 130, -135],
  ];
  for (const [cx, cy, base] of corners) {
    for (let k = 0; k < 7; k++) {
      const a = ((base + (rng() - 0.5) * 70) * Math.PI) / 180;
      const len = 22 + rng() * 26;
      const ex = cx + Math.cos(a) * len;
      const ey = cy + Math.sin(a) * len;
      let d = `M${cx} ${cy} L${ex.toFixed(1)} ${ey.toFixed(1)}`;
      for (let t = 0.3; t < 1; t += 0.22) {
        const px = cx + Math.cos(a) * len * t;
        const py = cy + Math.sin(a) * len * t;
        const side = 6 * (1 - t) + 2;
        for (const s of [-1, 1]) {
          const b = a + s * 0.75;
          d += ` M${px.toFixed(1)} ${py.toFixed(1)} l${(Math.cos(b) * side).toFixed(1)} ${(Math.sin(b) * side).toFixed(1)}`;
        }
      }
      branches.push(d);
    }
  }
  return branches;
})();

const FLAKES = (() => {
  const rng = seededRng(7);
  return Array.from({ length: 18 }, () => ({
    x: 20 + rng() * 160,
    y: 8 + rng() * 90,
    r: 0.7 + rng() * 1.4,
  }));
})();

function Frost({ id }: { id: string }) {
  return (
    <>
      <defs>
        <radialGradient id={`ice-${id}`} cx="50%" cy="45%" r="70%">
          <stop offset="0" stopColor="#8fb6d8" />
          <stop offset="0.6" stopColor="#4f7fae" />
          <stop offset="1" stopColor="#2a4d78" />
        </radialGradient>
      </defs>
      <rect width="200" height="130" fill={`url(#ice-${id})`} />
      <g fill="#f6f8fb">
        {FLAKES.map((f) => (
          <circle
            key={`${f.x}-${f.y}`}
            cx={f.x}
            cy={f.y}
            r={f.r}
            opacity="0.75"
          />
        ))}
      </g>
      <g
        fill="none"
        stroke="#eef4fa"
        strokeWidth="0.9"
        strokeLinecap="round"
        opacity="0.75"
      >
        {FROST.map((d) => (
          <path key={d} d={d} />
        ))}
      </g>
      {/* Rebord de la fenêtre, enneigé */}
      <rect y="106" width="200" height="24" fill="#e9edf4" />
      <path
        d="M0 108 C30 102 70 106 100 104 S170 102 200 107 V112 H0Z"
        fill="#fdfbf6"
      />
      <rect y="118" width="200" height="12" fill="#c9d3e2" />
    </>
  );
}

/* ───────────────────────── La boulangerie ───────────────────────── */

const ICING_DOTS = Array.from({ length: 10 }, (_, i) => 10 + i * 20);

function Bakery({ id }: { id: string }) {
  return (
    <>
      <defs>
        <pattern
          id={`tiles-${id}`}
          width="20"
          height="20"
          patternUnits="userSpaceOnUse"
        >
          <rect width="20" height="20" fill="#d9a36a" />
          <rect width="10" height="10" fill="#cf9660" />
          <rect x="10" y="10" width="10" height="10" fill="#cf9660" />
        </pattern>
        <radialGradient id={`warm-${id}`}>
          <stop offset="0" stopColor="#fff1d0" stopOpacity="0.75" />
          <stop offset="1" stopColor="#fff1d0" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="200" height="130" fill={`url(#tiles-${id})`} />
      <circle cx="100" cy="58" r="62" fill={`url(#warm-${id})`} />
      {/* Festons de glaçage */}
      <path
        d={`M0 0 H200 V6 ${Array.from({ length: 10 }, (_, i) => `A10 7 0 0 1 ${200 - (i + 1) * 20} 6`).join(" ")} Z`}
        fill="#fdf6ea"
      />
      <g fill="#c23b2e">
        {ICING_DOTS.map((x) => (
          <circle key={x} cx={x} cy="15" r="1.6" />
        ))}
      </g>
      {/* Étagère et sucres d'orge */}
      <rect y="100" width="200" height="30" fill="#8a4f22" />
      <rect y="100" width="200" height="5" fill="#a8652f" />
      <path
        d={`M0 105 ${Array.from({ length: 20 }, (_, i) => `Q${i * 10 + 5} ${i % 2 ? 110 : 113} ${i * 10 + 10} 105`).join(" ")} V100 H0Z`}
        fill="#fdf6ea"
      />
      {[16, 30, 170, 184].map((x, i) => (
        <g key={x}>
          <circle cx={x} cy="95" r="5" fill={i % 2 ? "#2d6a4f" : "#c23b2e"} />
          <circle cx={x - 1.5} cy="93.5" r="1.4" fill="#fff" opacity="0.6" />
        </g>
      ))}
      <ellipse cx="100" cy="102" rx="40" ry="4" fill="rgb(60 25 5 / 0.25)" />
    </>
  );
}

function PineGroup({
  pines,
  tiers,
  snow,
}: {
  pines: Pine[];
  tiers: [string, string];
  snow: string;
}) {
  return (
    <g>
      {pines.map((p) => (
        <g key={p.trunk}>
          <polygon points={p.trunk} fill="#5a4034" />
          {p.tiers.map((t, i) => (
            <polygon key={t} points={t} fill={tiers[i % 2]} />
          ))}
          <g fill={snow}>
            {p.snow.map((s) => (
              <polygon key={s} points={s} />
            ))}
          </g>
        </g>
      ))}
    </g>
  );
}
