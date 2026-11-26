import { CARDS_PER_BOOSTER } from "./booster";
import { countByKind } from "./catalog";
import type { Participant } from "./participants";
import type { Card } from "./schema";

export type DeckIssue = {
  level: "error" | "warning";
  message: string;
  /** Carte concernée, pour pouvoir l'ouvrir depuis l'atelier. */
  cardId?: string;
};

/** Ce qui manque au texte d'une carte (pouvoir, stats), ou null. */
function missingText(card: Card): string | null {
  const power = Boolean(card.power);
  const stats = Boolean(card.stats?.length);
  if (!power && !stats) return "n'a ni pouvoir ni stats";
  if (!power) return "n'a pas de pouvoir";
  if (!stats) return "n'a pas de stats";
  return null;
}

/** Vérifie que le deck permet de composer des boosters complets. */
export function deckHealth(
  cards: readonly Card[],
  participants: readonly Participant[],
): DeckIssue[] {
  const issues: DeckIssue[] = [];
  const counts = countByKind(cards);

  if (counts.card < 1) {
    issues.push({
      level: "error",
      message: "Il faut au moins 1 carte blague.",
    });
  } else if (counts.card < CARDS_PER_BOOSTER) {
    issues.push({
      level: "warning",
      message: `Moins de ${CARDS_PER_BOOSTER} cartes : certains boosters auront des doublons.`,
    });
  }

  for (const p of participants) {
    const own = cards.filter(
      (c) => c.kind === "person" && c.participantId === p.id,
    );
    if (own.length === 0) {
      issues.push({
        level: "warning",
        message: `${p.name} n'a pas de carte d'habitant : une carte générique sera utilisée.`,
      });
    } else if (own.length > 1) {
      issues.push({
        level: "warning",
        message: `${p.name} a ${own.length} cartes d'habitant : seule la première sera utilisée.`,
      });
    }
  }

  const ids = new Set<string>();
  for (const c of cards) {
    if (ids.has(c.id)) {
      issues.push({ level: "error", message: `Id en double : ${c.id}` });
    }
    ids.add(c.id);
    const missing = missingText(c);
    if (missing) {
      issues.push({
        level: "warning",
        message: `« ${c.name} » ${missing}.`,
        cardId: c.id,
      });
    }
    if (c.kind === "person" && !c.participantId) {
      issues.push({
        level: "warning",
        message: `« ${c.name} » est une carte d'habitant liée à personne.`,
        cardId: c.id,
      });
    }
    if (
      c.participantId &&
      !participants.some((p) => p.id === c.participantId)
    ) {
      issues.push({
        level: "warning",
        message: `« ${c.name} » est liée à « ${c.participantId} », absent de la liste.`,
        cardId: c.id,
      });
    }
  }
  return issues;
}
