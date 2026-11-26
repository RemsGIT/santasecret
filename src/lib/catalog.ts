import { PARTICIPANTS } from "@/config/participants";
import data from "../../content/cards.json";
import { autoLegendCard, autoLegendId } from "./booster";
import type { Kind } from "./kinds";
import type { Card, CatalogFile } from "./schema";

/** Le deck, trié par numéro de collection. Validé côté serveur (voir catalog-check.ts). */
export const CATALOG: readonly Card[] = [
  ...(data as unknown as CatalogFile).cards,
].sort((a, b) => a.number - b.number);

export const CARD_TOTAL = CATALOG.length;

const byId = new Map<string, Card>(CATALOG.map((c) => [c.id, c]));
for (const p of PARTICIPANTS) {
  const auto = autoLegendCard(p);
  if (!CATALOG.some((c) => c.participantId === p.id)) byId.set(auto.id, auto);
}

export function getCard(id: string): Card | undefined {
  return byId.get(id);
}

export function legendIdFor(participantId: string): string {
  return (
    CATALOG.find(
      (c) => c.kind === "person" && c.participantId === participantId,
    )?.id ?? autoLegendId(participantId)
  );
}

export function countByKind(cards: readonly Card[]) {
  const counts: Record<Kind, number> = { card: 0, person: 0 };
  for (const c of cards) counts[c.kind]++;
  return counts;
}
