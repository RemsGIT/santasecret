import { seededRng } from "@/lib/random";

/* Feuilles, baies et nœud calculés une fois. */
const LEAVES = (() => {
  const rng = seededRng(1224);
  return Array.from({ length: 26 }, (_, i) => {
    const a = (i / 26) * Math.PI * 2;
    const r = 34 + (rng() - 0.5) * 6;
    return {
      x: 50 + Math.cos(a) * r,
      y: 50 + Math.sin(a) * r,
      rotate: (a * 180) / Math.PI + 90 + (rng() - 0.5) * 40,
      dark: i % 2 === 0,
    };
  });
})();

const BERRIES = [20, 75, 140, 205, 250, 320].map((deg) => {
  const a = (deg * Math.PI) / 180;
  return { x: 50 + Math.cos(a) * 34, y: 50 + Math.sin(a) * 34 };
});

/** Couronne de l'Avent en papier découpé (portes, cartes des habitants). */
export function Wreath({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 108" className={className} aria-hidden="true">
      <circle
        cx="50"
        cy="50"
        r="34"
        fill="none"
        stroke="#1f4a36"
        strokeWidth="15"
      />
      {LEAVES.map((l) => (
        <ellipse
          key={`${l.x}-${l.y}`}
          cx={l.x}
          cy={l.y}
          rx="6.5"
          ry="12"
          fill={l.dark ? "#2b6447" : "#3c7d57"}
          transform={`rotate(${l.rotate.toFixed(1)} ${l.x.toFixed(1)} ${l.y.toFixed(1)})`}
        />
      ))}
      {BERRIES.map((b) => (
        <g key={`${b.x}-${b.y}`}>
          <circle cx={b.x - 2.5} cy={b.y} r="3.4" fill="#c23b2e" />
          <circle cx={b.x + 2.5} cy={b.y + 1.5} r="3.4" fill="#a92f24" />
          <circle cx={b.x - 3.4} cy={b.y - 1} r="1" fill="#ffd9cf" />
        </g>
      ))}
      {/* Nœud */}
      <path d="M50 86 L36 80 Q30 88 36 96 Z" fill="#c23b2e" />
      <path d="M50 86 L64 80 Q70 88 64 96 Z" fill="#c23b2e" />
      <path d="M48 88 L42 104 L47 101 L50 106 Z" fill="#a92f24" />
      <path d="M52 88 L58 104 L53 101 L50 106 Z" fill="#a92f24" />
      <rect x="45.5" y="82" width="9" height="9" rx="2.5" fill="#d9493b" />
    </svg>
  );
}
