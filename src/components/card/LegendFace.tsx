import { type CSSProperties, useId } from "react";
import { GAME } from "@/config/game";
import { seededRng } from "@/lib/random";
import type { Card } from "@/lib/schema";
import { HOUSE_LOOKS, HouseArt, HouseMark, lookFor } from "../village/House";
import { Wreath } from "../village/Wreath";
import { CardPhoto, numbering, SnowCap } from "./parts";

/**
 * Recto des habitants (les participants), façon « illustration rare » des
 * cartes Pokémon : l'illustration couvre toute la carte, le texte passe
 * sur un dégradé en bas. La scène est en plusieurs plans (ciel, montagnes,
 * hameau, la maison de la personne, son personnage, la neige) qui se
 * décalent avec l'inclinaison de la carte, comme un diorama. Une photo,
 * si elle existe, remplace la scène en plein cadre.
 */
export function LegendFace({
  card,
  total,
  sizes,
  eager = false,
}: {
  card: Card;
  total: number;
  sizes?: string;
  eager?: boolean;
}) {
  const look = card.participantId
    ? lookFor(card.participantId)
    : HOUSE_LOOKS[0];
  const skyId = `legend-sky-${useId().replace(/[^\w-]/g, "")}`;

  return (
    <div className="tcg__card">
      <div className="tcg__foil" />
      <div className="legend">
        {card.image ? (
          <CardPhoto
            src={card.image}
            focus={card.imageFocus}
            sizes={sizes}
            eager={eager}
            className="legend__photo"
          />
        ) : (
          <>
            <Layer depth={0.015}>
              <Sky id={skyId} />
            </Layer>
            <Layer depth={0.03}>
              <Mountains />
            </Layer>
            <Layer depth={0.045}>
              <Hamlet />
            </Layer>
            <div className="legend__glow" />
            {look && (
              <div className="legend__house" style={depth(0.2)}>
                <HouseArt look={look} lit="all" wreath smoke base={false} />
              </div>
            )}
            <Layer depth={0.065}>
              <Ground />
            </Layer>
          </>
        )}

        <div className="cardf__holo" />

        {!card.image && (
          <span className="legend__hero" style={depth(0.25)} aria-hidden="true">
            {card.emoji ?? "🎁"}
          </span>
        )}

        <header className="legend__head">
          <h3
            className="legend__name"
            data-long={card.name.length > 12 ? "" : undefined}
          >
            {card.name}
          </h3>
          <HouseMark className="legend__emblem" />
        </header>

        <div className="legend__panel">
          {card.power && (
            <div>
              <div className="legend__ability">{card.power.name}</div>
              <p className="legend__ability-text">{card.power.text}</p>
            </div>
          )}
          {card.stats && card.stats.length > 0 && (
            <ul className="legend__stats">
              {card.stats.map((s) => (
                <li key={s.label}>
                  <span>{s.label}</span>
                  <i />
                  <b>{s.value}</b>
                </li>
              ))}
            </ul>
          )}
          {card.flavor && <p className="legend__flavor">{card.flavor}</p>}
          <footer className="legend__foot">
            <span>{numbering(card, total)}</span>
            <span>Secret Santa · {GAME.edition}</span>
          </footer>
        </div>
      </div>
      <SnowCap />
      <Wreath className="cardf__wreath" />
      <div className="tcg__sparkle" />
      <div className="tcg__light" />
    </div>
  );
}

/** Décalage d'un plan selon la position du reflet (et donc l'inclinaison). */
function depth(d: number) {
  return { "--d": d } as CSSProperties;
}

function Layer({
  depth: d,
  children,
}: {
  depth: number;
  children: React.ReactNode;
}) {
  return (
    <svg
      viewBox="0 0 100 140"
      preserveAspectRatio="xMidYMid slice"
      className="legend__layer"
      style={depth(d)}
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

/* ───────────────────────── les plans de la scène ───────────────────────── */

const STARS = (() => {
  const rng = seededRng(1231);
  return Array.from({ length: 34 }, () => ({
    x: rng() * 100,
    y: 4 + rng() * 52,
    r: 0.18 + rng() * 0.42,
    o: 0.4 + rng() * 0.5,
  }));
})();

function Sky({ id }: { id: string }) {
  return (
    <>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1b2240" />
          <stop offset="0.38" stopColor="#323c68" />
          <stop offset="0.56" stopColor="#6a6593" />
          <stop offset="0.66" stopColor="#b48ea0" />
          <stop offset="0.74" stopColor="#e7b4a1" />
        </linearGradient>
      </defs>
      <rect x="-10" y="-10" width="120" height="160" fill={`url(#${id})`} />
      <g fill="#fdfbf6">
        {STARS.map((s) => (
          <circle
            key={`${s.x}-${s.y}`}
            cx={s.x}
            cy={s.y}
            r={s.r}
            opacity={s.o}
          />
        ))}
      </g>
      <circle cx="74" cy="30" r="13" fill="#f6ead0" opacity="0.08" />
      <circle cx="74" cy="30" r="7.5" fill="#f6ead0" />
    </>
  );
}

function Mountains() {
  return (
    <>
      <polygon
        points="-10,70 4,54 16,62 30,46 44,58 58,48 72,60 86,50 100,58 110,54 110,88 -10,88"
        fill="#7e85ad"
      />
      <g fill="#e3e1ee">
        <polygon points="30,46 35,52 32.5,51.4 30,53.5 27.3,51.2 25.6,52" />
        <polygon points="58,48 62.5,53 60.2,52.5 58,54.4 55.6,52.2 54,53" />
        <polygon points="86,50 90,54.5 88,54 86,55.8 83.8,53.8 82.4,54.5" />
        <polygon points="4,54 8,59 6,58.4 4,60 1.8,58 0.2,58.8" />
      </g>
    </>
  );
}

const HAMLET = (() => {
  const rng = seededRng(77);
  const list: { x: number; w: number; h: number; r: number; lit: boolean }[] =
    [];
  let x = -6;
  while (x < 106) {
    const w = 5 + rng() * 5;
    list.push({ x, w, h: 4 + rng() * 5, r: 2.5 + rng() * 3, lit: rng() > 0.3 });
    x += w + 0.8 + rng() * 2;
  }
  return list;
})();

function Hamlet() {
  return (
    <>
      <path
        d="M-10 84 C20 78 50 82 70 79 S100 78 110 80 V100 H-10Z"
        fill="#4c5684"
      />
      {HAMLET.map((h) => {
        const base = 76;
        const top = base - h.h;
        return (
          <g key={h.x}>
            <rect x={h.x} y={top} width={h.w} height={h.h + 1} fill="#343d67" />
            <polygon
              points={`${h.x - 0.6},${top + 0.3} ${h.x + h.w / 2},${top - h.r} ${h.x + h.w + 0.6},${top + 0.3}`}
              fill="#2b3357"
            />
            <path
              d={`M${h.x - 0.8} ${top + 0.3} L${h.x + h.w / 2} ${top - h.r - 0.5} L${h.x + h.w + 0.8} ${top + 0.3}`}
              fill="none"
              stroke="#e8ebf3"
              strokeWidth="0.7"
              strokeLinejoin="round"
            />
            {h.lit && (
              <rect
                x={h.x + h.w / 2 - 0.8}
                y={top + h.h * 0.3}
                width="1.6"
                height="1.9"
                fill="#ffc85a"
              />
            )}
          </g>
        );
      })}
    </>
  );
}

function Ground() {
  return (
    <>
      <path
        d="M-10 80 C14 74 34 79 52 77 S86 74 110 78 V150 H-10Z"
        fill="#dfe3ec"
      />
      <path
        d="M-10 85 C20 79 44 84 62 82 S92 80 110 83 V150 H-10Z"
        fill="#f5f2ec"
      />
    </>
  );
}
