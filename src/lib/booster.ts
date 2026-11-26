import type { Participant } from "./participants";
import { cryptoRng, pickOne, type Rng } from "./random";
import { BOOSTER_SIZE, type Card } from "./schema";

/** Les 5 premières cartes du booster sont des cartes blagues. */
export const CARDS_PER_BOOSTER = BOOSTER_SIZE - 1;

const AUTO_LEGEND_PREFIX = "auto-legend-";

export function autoLegendId(participantId: string) {
  return `${AUTO_LEGEND_PREFIX}${participantId}`;
}

/** Carte d'habitant générée quand un participant n'a pas encore la sienne. */
export function autoLegendCard(participant: Participant): Card {
  return {
    id: autoLegendId(participant.id),
    number: 999,
    name: participant.name,
    kind: "person",
    emoji: "🎁",
    power: {
      name: "Aura de mystère",
      text: "Cette personne est si discrète que personne n'a encore écrit sa carte.",
    },
    flavor:
      "Une carte vierge… pour une personne qui mérite le plus beau cadeau.",
    participantId: participant.id,
  };
}

export function legendCardFor(
  participant: Participant,
  catalog: readonly Card[],
): Card {
  return (
    catalog.find(
      (c) => c.kind === "person" && c.participantId === participant.id,
    ) ?? autoLegendCard(participant)
  );
}

/**
 * Compose un booster : 5 cartes blagues différentes, puis la carte de
 * l'habitant à qui l'on offre son cadeau. Pas de rareté ni de chance : on
 * pioche en priorité les cartes les moins sorties de la soirée (`drawn`),
 * pour que chacun découvre des blagues différentes.
 */
export function buildBooster({
  catalog,
  receiver,
  drawn = new Map(),
  rng = cryptoRng,
}: {
  catalog: readonly Card[];
  receiver: Participant;
  /** Nombre de fois où chaque carte est déjà sortie dans les autres boosters. */
  drawn?: ReadonlyMap<string, number>;
  rng?: Rng;
}): string[] {
  const pool = catalog.filter((c) => c.kind === "card");
  if (pool.length === 0) {
    throw new Error(
      "Le deck ne contient aucune carte : ajoute des cartes dans /editor.",
    );
  }
  const counts = new Map(drawn);
  const ids: string[] = [];
  for (let i = 0; i < CARDS_PER_BOOSTER; i++) {
    const fresh = pool.filter((c) => !ids.includes(c.id));
    // Deck trop petit : on accepte un doublon dans le booster.
    const candidates = fresh.length > 0 ? fresh : pool;
    const least = Math.min(...candidates.map((c) => counts.get(c.id) ?? 0));
    const card = pickOne(
      candidates.filter((c) => (counts.get(c.id) ?? 0) === least),
      rng,
    );
    ids.push(card.id);
    counts.set(card.id, (counts.get(card.id) ?? 0) + 1);
  }
  ids.push(legendCardFor(receiver, catalog).id);
  return ids;
}
