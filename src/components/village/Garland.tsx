/** Guirlande d'ampoules tendue au-dessus de la grande rue. */

const COLORS = ["#e0493b", "#3fa36b", "#ffc85a", "#5b8fd6"];
const SWAGS: [number, number, number][] = [
  // départ, arrivée, creux
  [-40, 600, 62],
  [600, 1240, 62],
];
const PER_SWAG = 12;

const BULBS = SWAGS.flatMap(([from, to, sag], s) =>
  Array.from({ length: PER_SWAG }, (_, i) => {
    const t = (i + 0.5) / PER_SWAG;
    const cx = (from + to) / 2;
    const cy = 6 + 2 * sag;
    // Courbe de Bézier quadratique entre les deux points d'attache.
    const x = (1 - t) ** 2 * from + 2 * (1 - t) * t * cx + t ** 2 * to;
    const y = (1 - t) ** 2 * 6 + 2 * (1 - t) * t * cy + t ** 2 * 6;
    const k = s * PER_SWAG + i;
    return { x, y, color: k % COLORS.length, delay: -((k * 0.83) % 3.4) };
  }),
);

export function Garland() {
  return (
    <div className="garland" aria-hidden="true">
      <svg
        viewBox="0 0 1200 120"
        preserveAspectRatio="xMidYMin slice"
        aria-hidden="true"
      >
        <defs>
          {COLORS.map((c, i) => (
            <radialGradient key={c} id={`garland-${i}`}>
              <stop offset="0" stopColor={c} stopOpacity="0.9" />
              <stop offset="1" stopColor={c} stopOpacity="0" />
            </radialGradient>
          ))}
        </defs>
        {SWAGS.map(([from, to, sag]) => (
          <path
            key={from}
            d={`M${from} 6 Q${(from + to) / 2} ${6 + 2 * sag} ${to} 6`}
            fill="none"
            stroke="#1b1a1f"
            strokeWidth="2"
          />
        ))}
        {BULBS.map((b) => (
          <g
            key={`${b.x}-${b.y}`}
            transform={`translate(${b.x.toFixed(1)} ${b.y.toFixed(1)})`}
          >
            <circle
              className="garland__halo"
              cy="11"
              r="18"
              fill={`url(#garland-${b.color})`}
              style={{ animationDelay: `${b.delay.toFixed(2)}s` }}
            />
            <rect
              x="-2.8"
              y="-1"
              width="5.6"
              height="6"
              rx="1"
              fill="#2a2622"
            />
            <ellipse cy="11.5" rx="4.8" ry="7.2" fill={COLORS[b.color]} />
            <ellipse
              cx="-1.6"
              cy="8.5"
              rx="1.2"
              ry="2.4"
              fill="#fff"
              opacity="0.55"
            />
          </g>
        ))}
      </svg>
    </div>
  );
}
