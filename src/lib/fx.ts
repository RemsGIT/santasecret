/**
 * Confettis de papier découpé (ronds et lamelles) et flocons, dessinés sur
 * un unique canvas monté dans le layout (<FxCanvas />).
 * Formes pleines et opaques (aucun flou, aucun halo) : très peu coûteux.
 */

type Shape = "dot" | "strip";

type Particle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  shape: Shape;
  rot: number;
  vr: number;
  /** Phase et vitesse du « battement » (le papier tourne sur lui-même). */
  flip: number;
  vflip: number;
  sway: number;
  gravity: number;
  drag: number;
};

let canvas: HTMLCanvasElement | null = null;
let context: CanvasRenderingContext2D | null = null;
const particles: Particle[] = [];
let frame = 0;
let last = 0;
let dpr = 1;

const MAX_PARTICLES = 280;

export const PALETTES = {
  snow: ["#fdfbf6", "#f1eee8", "#e3e7ef"],
  pack: ["#8a241d", "#f6f2ea", "#2b3556", "#ffc85a"],
  festive: ["#c23b2e", "#2d6a4f", "#ffc85a", "#fdfbf6", "#a9c6d9"],
  person: ["#c23b2e", "#2d6a4f", "#ffc85a", "#fdfbf6", "#f5e6cf"],
} as const;

function reducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function attachFxCanvas(el: HTMLCanvasElement | null) {
  canvas = el;
  context = el?.getContext("2d") ?? null;
  if (el) resize();
}

export function resize() {
  if (!canvas) return;
  dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
}

function tick(now: number) {
  const c = context;
  if (!c || !canvas) {
    frame = 0;
    return;
  }
  const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
  last = now;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.clearRect(0, 0, canvas.width, canvas.height);

  let alive = 0;
  for (const p of particles) {
    p.life += dt;
    if (p.life >= p.maxLife) continue;
    particles[alive++] = p;
    p.vx *= 1 - p.drag * dt;
    p.vy = p.vy * (1 - p.drag * dt) + p.gravity * dt;
    p.x += (p.vx + Math.sin(p.life * 3 + p.flip) * p.sway) * dt;
    p.y += p.vy * dt;
    p.rot += p.vr * dt;
    p.flip += p.vflip * dt;

    const t = p.life / p.maxLife;
    c.globalAlpha = t > 0.8 ? (1 - t) / 0.2 : 1;
    // Le papier tourne sur lui-même : on l'écrase sur un axe.
    const squash = Math.max(0.12, Math.abs(Math.cos(p.flip)));
    const cos = Math.cos(p.rot) * dpr;
    const sin = Math.sin(p.rot) * dpr;
    c.setTransform(cos, sin, -sin * squash, cos * squash, p.x * dpr, p.y * dpr);
    c.fillStyle = p.color;
    if (p.shape === "dot") {
      c.beginPath();
      c.arc(0, 0, p.size, 0, Math.PI * 2);
      c.fill();
    } else {
      c.fillRect(-p.size * 0.35, -p.size * 2.4, p.size * 0.7, p.size * 4.8);
    }
  }
  particles.length = alive;

  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalAlpha = 1;
  frame = alive > 0 ? requestAnimationFrame(tick) : 0;
  if (!frame) c.clearRect(0, 0, canvas.width, canvas.height);
}

function start() {
  if (!frame) {
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }
}

const rand = (min: number, max: number) => min + Math.random() * (max - min);
const pick = <T>(arr: readonly T[]) =>
  arr[Math.floor(Math.random() * arr.length)] as T;

export type BurstOptions = {
  x: number;
  y: number;
  count?: number;
  colors?: readonly string[];
  speed?: [number, number];
  /** Angle central (radians) et ouverture (radians). Par défaut : vers le haut. */
  angle?: number;
  spread?: number;
  gravity?: number;
  size?: [number, number];
  life?: [number, number];
  shapes?: readonly Shape[];
};

/** Gerbe de confettis lancée depuis un point. */
export function burst({
  x,
  y,
  count = 40,
  colors = PALETTES.festive,
  speed = [180, 620],
  angle = -Math.PI / 2,
  spread = Math.PI * 1.1,
  gravity = 520,
  size = [2.5, 4.5],
  life = [1.6, 2.6],
  shapes = ["dot", "dot", "strip"],
}: BurstOptions) {
  if (typeof window === "undefined" || !context || reducedMotion()) return;
  const n = Math.min(count, MAX_PARTICLES - particles.length);
  for (let i = 0; i < n; i++) {
    const a = angle + (Math.random() - 0.5) * spread;
    const s = rand(speed[0], speed[1]);
    particles.push({
      x,
      y,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s,
      life: 0,
      maxLife: rand(life[0], life[1]),
      size: rand(size[0], size[1]),
      color: pick(colors),
      shape: pick(shapes),
      rot: Math.random() * Math.PI,
      vr: rand(-5, 5),
      flip: Math.random() * Math.PI,
      vflip: rand(5, 12),
      sway: rand(10, 40),
      gravity,
      drag: 2.4,
    });
  }
  start();
}

/** Pluie de confettis qui tombe du haut de l'écran. */
export function rain({
  duration = 3,
  colors = PALETTES.festive,
  density = 18,
}: {
  duration?: number;
  colors?: readonly string[];
  density?: number;
} = {}) {
  if (typeof window === "undefined" || !context || reducedMotion()) return;
  const startAt = performance.now();
  const spawn = () => {
    if (performance.now() - startAt > duration * 1000) return;
    for (let i = 0; i < density / 6; i++) {
      if (particles.length >= MAX_PARTICLES) break;
      particles.push({
        x: Math.random() * window.innerWidth,
        y: -12,
        vx: rand(-15, 15),
        vy: rand(60, 130),
        life: 0,
        maxLife: rand(4, 6.5),
        size: rand(2.5, 4.5),
        color: pick(colors),
        shape: Math.random() < 0.55 ? "strip" : "dot",
        rot: Math.random() * Math.PI,
        vr: rand(-2, 2),
        flip: Math.random() * Math.PI,
        vflip: rand(4, 9),
        sway: rand(20, 50),
        gravity: 18,
        drag: 0.25,
      });
    }
    start();
    setTimeout(spawn, 160);
  };
  spawn();
}

/** Centre d'un élément à l'écran. */
export function centerOf(el: Element | null | undefined) {
  if (!el) return { x: window.innerWidth / 2, y: window.innerHeight / 2 };
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}
