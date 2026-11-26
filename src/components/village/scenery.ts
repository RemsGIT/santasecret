/**
 * Plans du décor, calculés une seule fois (aléatoire déterministe, donc
 * identiques côté serveur et côté client). Chaque plan est dessiné dans un
 * viewBox de 2400 unités de large, ancré en bas de l'écran : sur mobile on
 * n'en voit que le centre, d'où l'essentiel des détails au milieu.
 */
import { type Rng, seededRng } from "@/lib/random";

export const SCENE_W = 2400;

const f = (n: number) => n.toFixed(1);
const pts = (list: [number, number][]) =>
  list.map(([x, y]) => `${f(x)},${f(y)}`).join(" ");
const between = (rng: Rng, min: number, max: number) =>
  min + rng() * (max - min);

/* ───────────────────────── Montagnes ───────────────────────── */

type Range = { body: string; caps: string[] };

function range(
  seed: number,
  {
    peak,
    valley,
    step,
  }: {
    peak: [number, number];
    valley: [number, number];
    step: [number, number];
  },
  height: number,
): Range {
  const rng = seededRng(seed);
  const ridge: [number, number][] = [];
  let x = -80;
  let up = true;
  while (x < SCENE_W + 80) {
    ridge.push([x, up ? between(rng, ...peak) : between(rng, ...valley)]);
    x += between(rng, ...step) / 2;
    up = !up;
  }
  const body = `M-80,${height} L${pts(ridge)} L${SCENE_W + 80},${height} Z`;

  // Calotte de neige sur chaque sommet, bord inférieur en dents de scie.
  const caps: string[] = [];
  for (let i = 1; i < ridge.length - 1; i++) {
    const [px, py] = ridge[i] as [number, number];
    const [lx, ly] = ridge[i - 1] as [number, number];
    const [rx, ry] = ridge[i + 1] as [number, number];
    if (py > ly || py > ry) continue;
    const k = 0.28 + rng() * 0.08;
    const left: [number, number] = [px + (lx - px) * k, py + (ly - py) * k];
    const right: [number, number] = [px + (rx - px) * k, py + (ry - py) * k];
    const teeth: [number, number][] = [];
    const n = 4;
    for (let t = 1; t < n; t++) {
      const u = t / n;
      const tx = right[0] + (left[0] - right[0]) * u;
      const ty = right[1] + (left[1] - right[1]) * u;
      teeth.push([
        tx,
        ty + (t % 2 ? between(rng, 8, 18) : -between(rng, 0, 6)),
      ]);
    }
    caps.push(pts([[px, py], right, ...teeth, left]));
  }
  return { body, caps };
}

export const MOUNTAINS = {
  back: range(
    11,
    { peak: [70, 190], valley: [230, 300], step: [300, 460] },
    600,
  ),
  front: range(
    23,
    { peak: [200, 290], valley: [320, 380], step: [240, 380] },
    600,
  ),
};

/* ───────────────────────── Hameau sur la colline ───────────────────────── */

const crest = (x: number) =>
  300 + 34 * Math.sin(x / 380) + 20 * Math.sin(x / 170 + 1);

function smoothBand(
  fn: (x: number) => number,
  bottom: number,
  step = 30,
): string {
  const line: [number, number][] = [];
  for (let x = -80; x <= SCENE_W + 80; x += step) line.push([x, fn(x)]);
  return `M-80,${bottom} L${pts(line)} L${SCENE_W + 80},${bottom} Z`;
}

type Cottage = {
  wall: string;
  roof: string;
  snow: string;
  windows: { x: number; y: number; off: boolean }[];
};

function cottages(): Cottage[] {
  const rng = seededRng(42);
  const out: Cottage[] = [];
  const clusters: [number, number][] = [
    [760, 1120],
    [1250, 1700],
  ];
  for (const [from, to] of clusters) {
    let x = from;
    while (x < to) {
      const w = between(rng, 26, 46);
      const h = between(rng, 22, 38);
      const rh = between(rng, 14, 26);
      const base = crest(x + w / 2) + 10;
      const top = base - h;
      out.push({
        wall: `${f(x)},${f(base)} ${f(x)},${f(top)} ${f(x + w)},${f(top)} ${f(x + w)},${f(base)}`,
        roof: pts([
          [x - 4, top + 1],
          [x + w / 2, top - rh],
          [x + w + 4, top + 1],
        ]),
        snow: pts([
          [x - 4, top + 1],
          [x + w / 2, top - rh],
          [x + w + 4, top + 1],
          [x + w * 0.78, top - rh * 0.4],
          [x + w / 2, top - rh + 6],
          [x + w * 0.22, top - rh * 0.4],
        ]),
        windows: Array.from({ length: w > 36 ? 2 : 1 }, (_, i) => ({
          x: x + (w > 36 ? w * (0.28 + i * 0.44) : w / 2) - 2.5,
          y: top + h * 0.35,
          off: rng() < 0.45,
        })),
      });
      x += w + between(rng, 6, 30);
    }
  }
  return out;
}

export const HAMLET = {
  hill: smoothBand(crest, 500),
  cottages: cottages(),
  /** Église au centre : visible même sur mobile. */
  church: (() => {
    const cx = 1190;
    const base = crest(cx) + 12;
    return {
      nave: `${cx - 34},${f(base)} ${cx - 34},${f(base - 46)} ${cx + 44},${f(base - 46)} ${cx + 44},${f(base)}`,
      naveRoof: `${cx - 40},${f(base - 45)} ${cx + 5},${f(base - 74)} ${cx + 50},${f(base - 45)}`,
      tower: `${cx - 16},${f(base)} ${cx - 16},${f(base - 108)} ${cx + 16},${f(base - 108)} ${cx + 16},${f(base)}`,
      spire: `${cx - 21},${f(base - 106)} ${cx},${f(base - 186)} ${cx + 21},${f(base - 106)}`,
      cross: `M${cx},${f(base - 186)} V${f(base - 206)} M${cx - 7},${f(base - 198)} H${cx + 7}`,
      clock: { x: cx, y: base - 84 },
      windows: [
        { x: cx - 3, y: base - 62 },
        { x: cx + 20, y: base - 34 },
        { x: cx + 32, y: base - 34 },
      ],
      snow: `${cx - 21},${f(base - 106)} ${cx},${f(base - 186)} ${cx + 21},${f(base - 106)} ${cx + 10},${f(base - 132)} ${cx},${f(base - 120)} ${cx - 9},${f(base - 136)}`,
    };
  })(),
  pines: (() => {
    const rng = seededRng(77);
    const list: string[] = [];
    for (let x = -40; x < SCENE_W + 40; x += between(rng, 40, 120)) {
      if (x > 700 && x < 1760) continue;
      const h = between(rng, 26, 46);
      const base = crest(x) + 8;
      list.push(
        pts([
          [x - h * 0.28, base],
          [x, base - h],
          [x + h * 0.28, base],
        ]),
      );
    }
    return list;
  })(),
};

/* ───────────────────────── Forêt de sapins ───────────────────────── */

export type Pine = { tiers: string[]; snow: string[]; trunk: string };

/** Un sapin à étages, avec un peu de neige sur chaque étage. */
export function pine(cx: number, base: number, h: number, rng: Rng): Pine {
  const trunkH = h * 0.1;
  const tiers: string[] = [];
  const snow: string[] = [];
  const n = 3;
  const top = base - h;
  for (let i = 0; i < n; i++) {
    const ty = top + (i * (h - trunkH)) / (n + 0.6);
    const by = top + ((i + 1.6) * (h - trunkH)) / (n + 0.6);
    const bw = h * (0.34 + i * 0.16);
    const th = by - ty;
    tiers.push(
      pts([
        [cx, ty],
        [cx - bw / 2, by],
        [cx + bw / 2, by],
      ]),
    );
    const wob = () => between(rng, -0.04, 0.04);
    snow.push(
      pts([
        [cx, ty],
        [cx + bw * (0.2 + wob()), ty + th * 0.42],
        [cx + bw * (0.07 + wob()), ty + th * 0.34],
        [cx - bw * (0.04 + wob()), ty + th * 0.44],
        [cx - bw * (0.19 + wob()), ty + th * 0.38],
      ]),
    );
  }
  const tw = Math.max(4, h * 0.07);
  const trunk = `${f(cx - tw / 2)},${f(base)} ${f(cx - tw / 2)},${f(base - trunkH - 4)} ${f(cx + tw / 2)},${f(base - trunkH - 4)} ${f(cx + tw / 2)},${f(base)}`;
  return { tiers, snow, trunk };
}

const forestGround = (x: number) =>
  262 + 16 * Math.sin(x / 260 + 2) + 9 * Math.sin(x / 90);

export const FOREST = {
  ground: smoothBand(forestGround, 420),
  rim: smoothBand((x) => forestGround(x) - 5, 420),
  pines: (() => {
    const rng = seededRng(9);
    const list: Pine[] = [];
    for (let x = -30; x < SCENE_W + 30; x += between(rng, 26, 58)) {
      const center = Math.abs(x - SCENE_W / 2) / (SCENE_W / 2);
      if (center < 0.22 && rng() < 0.7) continue;
      const h = between(rng, 70, 130) * (0.72 + center * 0.7);
      list.push(pine(x, forestGround(x) + 6, h, rng));
    }
    return list;
  })(),
};

/* ───────────────────────── Congères du premier plan ───────────────────────── */

const drift = (x: number) =>
  78 + 20 * Math.sin(x / 300) + 11 * Math.sin(x / 120 + 2);

export const DRIFTS = {
  back: smoothBand((x) => drift(x + 140) - 20, 260),
  front: smoothBand(drift, 260),
  pines: (() => {
    const rng = seededRng(5);
    return [
      pine(70, drift(70) + 30, 300, rng),
      pine(190, drift(190) + 34, 220, rng),
      pine(2215, drift(2215) + 34, 240, rng),
      pine(2335, drift(2335) + 30, 310, rng),
    ];
  })(),
};
