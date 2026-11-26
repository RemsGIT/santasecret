import { GAME } from "@/config/game";
import { getParticipant } from "@/config/participants";
import { de } from "@/lib/french";
import { sceneOf } from "@/lib/kinds";
import { seededRng } from "@/lib/random";
import type { Card } from "@/lib/schema";
import { HouseArt, type HouseLook, lookFor } from "../village/House";
import { pine } from "../village/scenery";
import { ArtScene } from "./ArtScene";
import { LegendFace } from "./LegendFace";
import { CardPhoto, numbering } from "./parts";

/** Recto d'une carte à collectionner du Village. */
export function CardFace({
  card,
  total,
  sizes = "(max-width: 768px) 80vw, 420px",
  eager = false,
}: {
  card: Card;
  total: number;
  sizes?: string;
  /** Charge l'image immédiatement (cartes visibles ou imminentes). */
  eager?: boolean;
}) {
  // Les habitants (les participants) ont leur propre design « full art ».
  if (card.kind === "person") {
    return <LegendFace card={card} total={total} sizes={sizes} eager={eager} />;
  }

  return (
    <div className="tcg__card">
      <div className="cardf">
        <header className="cardf__head">
          <h3
            className="cardf__name"
            data-long={card.name.length > 17 ? "" : undefined}
          >
            {card.name}
          </h3>
        </header>

        <div className="cardf__art">
          {card.image ? (
            <CardPhoto
              src={card.image}
              focus={card.imageFocus}
              sizes={sizes}
              eager={eager}
            />
          ) : (
            <ArtScene scene={sceneOf(card)} />
          )}
          {!card.image && (
            <span className="cardf__emoji" aria-hidden="true">
              {card.emoji ?? "🎁"}
            </span>
          )}
        </div>

        <div className="cardf__type">
          <span>{card.category}</span>
          <span>{numbering(card, total)}</span>
        </div>

        <div className="cardf__text">
          {card.power && (
            <div>
              <div className="cardf__ability-name">{card.power.name}</div>
              <p className="cardf__ability-text">{card.power.text}</p>
            </div>
          )}

          {card.stats && card.stats.length > 0 && (
            <ul className="cardf__stats">
              {card.stats.map((s) => (
                <li key={s.label} className="cardf__stat">
                  <span>{s.label}</span>
                  <i />
                  <b>
                    {s.value}
                    <small>/100</small>
                  </b>
                </li>
              ))}
            </ul>
          )}

          {card.flavor && <p className="cardf__flavor">{card.flavor}</p>}
        </div>
      </div>

      <footer className="cardf__foot">
        <span>Secret Santa</span>
        <span>{GAME.edition}</span>
      </footer>
      <div className="tcg__light" />
    </div>
  );
}

/* ───────────────────────── Verso ───────────────────────── */

const BACK_HOUSE: HouseLook = {
  width: 128,
  floors: 2,
  gable: "pointed",
  pattern: "x",
  facade: "#f1e2c3",
  beams: "#8a3326",
  roof: "#a5452e",
  shutters: "#2d6a4f",
  door: "#2d6a4f",
  chimney: 0.3,
};

const BACK_PINES = (() => {
  const rng = seededRng(31);
  return [
    pine(60, 660, 230, rng),
    pine(150, 680, 150, rng),
    pine(430, 684, 140, rng),
    pine(515, 662, 240, rng),
  ];
})();

/** Verso commun à toutes les cartes. */
export function CardBack({
  standalone = false,
  lights = 0,
  owner,
}: {
  standalone?: boolean;
  /** Fenêtres allumées sur la maison (annonce d'une carte rare). */
  lights?: number;
  /** Participant qui ouvre le booster : sa maison et son nom. */
  owner?: string;
}) {
  const person = owner ? getParticipant(owner) : undefined;
  return (
    <div
      className="tcg__back"
      data-front={standalone ? "" : undefined}
      data-lights={lights || undefined}
    >
      <div className="tcg__back-scene">
        <svg
          viewBox="0 0 570 820"
          preserveAspectRatio="xMidYMid slice"
          className="tcg__back-bg"
          aria-hidden="true"
        >
          <circle cx="455" cy="128" r="58" fill="#f6ead0" opacity="0.06" />
          <circle cx="455" cy="128" r="32" fill="#f6ead0" />
          <polygon
            points="0,560 70,470 140,520 215,425 300,505 372,448 452,516 520,462 570,500 570,640 0,640"
            fill="#8a90b6"
          />
          <g fill="#e3e1ee">
            <polygon points="215,425 240,454 228,450 214,462 200,449 192,452" />
            <polygon points="372,448 394,470 383,468 371,478 360,467 352,470" />
            <polygon points="520,462 538,480 528,478 519,486 509,477 502,479" />
            <polygon points="70,470 90,494 80,491 69,500 59,490 50,492" />
          </g>
          <path
            d="M0 600 C120 560 240 590 330 572 S500 560 570 580 V700 H0Z"
            fill="#55608f"
          />
          {BACK_PINES.map((p) => (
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
                {p.snow.map((s) => (
                  <polygon key={s} points={s} />
                ))}
              </g>
            </g>
          ))}
          <path
            d="M0 676 C110 652 220 674 300 664 S470 650 570 668 V820 H0Z"
            fill="#f6f2ea"
          />
        </svg>
        <div className="tcg__back-glow" />
        <HouseArt
          look={person ? lookFor(person.id) : BACK_HOUSE}
          className="tcg__back-house"
          lit={lights >= 3 ? "all" : lights}
          wreath
          smoke={lights >= 3}
          base={false}
        />
      </div>
      <span className="tcg__back-top">
        {person ? `Pochette ${de(person.name)}` : GAME.edition}
      </span>
      <div className="tcg__back-ribbon">
        {GAME.title} {GAME.titleAccent}
      </div>
    </div>
  );
}
