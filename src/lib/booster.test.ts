import { describe, expect, it } from "vitest";
import { PARTICIPANTS } from "@/config/participants";
import data from "../../content/cards.json";
import { autoLegendId, buildBooster, CARDS_PER_BOOSTER } from "./booster";
import { CATALOG } from "./catalog";
import { deckHealth } from "./deck-health";
import { seededRng } from "./random";
import {
  BOOSTER_SIZE,
  type Card,
  cardSchema,
  catalogFileSchema,
} from "./schema";

const receiver = PARTICIPANTS[1] ?? PARTICIPANTS[0];

const joke = (id: string): Card => ({
  id,
  number: 1,
  name: id,
  kind: "card",
  category: "Test",
  flavor: "…",
});

/** Deck de test : indépendant du contenu de content/cards.json. */
const jokes = (n: number) =>
  Array.from({ length: n }, (_, i) => joke(`j${i + 1}`));
const PEOPLE: Card[] = PARTICIPANTS.map((p) => ({
  id: `habitant-${p.id}`,
  number: 1,
  name: p.name,
  kind: "person",
  flavor: "…",
  participantId: p.id,
}));
const DECK = [...jokes(12), ...PEOPLE];

/** Simule une soirée complète et renvoie le nombre de sorties par carte. */
function evening(catalog: Card[], seed: number) {
  const rng = seededRng(seed);
  const counts = new Map<string, number>();
  for (const p of PARTICIPANTS) {
    const ids = buildBooster({ catalog, receiver: p, drawn: counts, rng });
    for (const id of ids.slice(0, CARDS_PER_BOOSTER)) {
      counts.set(id, (counts.get(id) ?? 0) + 1);
    }
  }
  return catalog
    .filter((c) => c.kind === "card")
    .map((c) => counts.get(c.id) ?? 0);
}

describe("buildBooster", () => {
  it("donne 5 cartes blagues différentes, puis la carte du receveur", () => {
    const rng = seededRng(99);
    for (let i = 0; i < 2_000; i++) {
      if (!receiver) throw new Error("aucun participant");
      const ids = buildBooster({ catalog: DECK, receiver, rng });
      expect(ids).toHaveLength(BOOSTER_SIZE);
      expect(new Set(ids).size).toBe(BOOSTER_SIZE);

      const cards = ids.map((id) => DECK.find((c) => c.id === id) as Card);
      expect(cards.every(Boolean)).toBe(true);
      for (const c of cards.slice(0, CARDS_PER_BOOSTER)) {
        expect(c.kind).toBe("card");
      }
      expect(cards[5]?.kind).toBe("person");
      expect(cards[5]?.participantId).toBe(receiver.id);
    }
  });

  it("pioche d'abord les cartes les moins sorties de la soirée", () => {
    const catalog = ["a", "b", "c", "d", "e", "f", "g"].map(joke);
    const drawn = new Map([
      ["a", 2],
      ["b", 2],
      ["c", 1],
    ]);
    const ids = buildBooster({
      catalog,
      receiver: { id: "zed", name: "Zed" },
      drawn,
      rng: seededRng(3),
    }).slice(0, CARDS_PER_BOOSTER);
    // d, e, f, g n'étaient jamais sorties ; puis c (sortie une fois).
    expect([...ids].sort()).toEqual(["c", "d", "e", "f", "g"]);
  });

  it("répartit les cartes sur la soirée : aucune ne sort deux fois de plus qu'une autre", () => {
    for (let seed = 1; seed <= 200; seed++) {
      const values = evening(DECK, seed);
      expect(Math.max(...values) - Math.min(...values)).toBeLessThanOrEqual(1);
    }
  });

  it("aucune répétition dès 5 cartes blagues par participant", () => {
    const catalog = [
      ...jokes(CARDS_PER_BOOSTER * PARTICIPANTS.length),
      ...PEOPLE,
    ];
    for (let seed = 1; seed <= 200; seed++) {
      expect(evening(catalog, seed).every((n) => n === 1)).toBe(true);
    }
  });

  it("accepte des doublons si le deck est trop petit, et crée une carte générique", () => {
    const ids = buildBooster({
      catalog: [joke("c1")],
      receiver: { id: "zed", name: "Zed" },
      rng: seededRng(1),
    });
    expect(ids.slice(0, 5)).toEqual(["c1", "c1", "c1", "c1", "c1"]);
    expect(ids[5]).toBe(autoLegendId("zed"));
  });
});

describe("cardSchema", () => {
  it("exige une catégorie pour une carte blague, pas pour un habitant", () => {
    const { category: _, ...noCategory } = joke("x");
    expect(cardSchema.safeParse(noCategory).success).toBe(false);
    expect(cardSchema.safeParse(PEOPLE[0]).success).toBe(true);
  });

  it("accepte une carte sans blague", () => {
    const { flavor: _, ...noFlavor } = joke("x");
    expect(cardSchema.safeParse(noFlavor).success).toBe(true);
  });
});

describe("deckHealth", () => {
  const complete = (c: Card): Card => ({
    ...c,
    power: { name: "P", text: "T" },
    stats: [{ label: "S", value: 50 }],
  });
  const textIssues = (deck: Card[]) =>
    deckHealth(deck, PARTICIPANTS).filter((i) =>
      /pouvoir|stats/.test(i.message),
    );

  it("ne signale rien quand chaque carte a pouvoir et stats", () => {
    expect(textIssues(DECK.map(complete))).toEqual([]);
  });

  it("signale une carte sans pouvoir ou sans stats", () => {
    const [a, b, c, ...rest] = DECK.map(complete);
    if (!a || !b || !c) throw new Error("deck trop petit");
    const deck = [
      { ...a, power: undefined },
      { ...b, stats: [] },
      { ...c, power: undefined, stats: undefined },
      ...rest,
    ];
    expect(textIssues(deck)).toEqual([
      {
        level: "warning",
        message: `« ${a.name} » n'a pas de pouvoir.`,
        cardId: a.id,
      },
      {
        level: "warning",
        message: `« ${b.name} » n'a pas de stats.`,
        cardId: b.id,
      },
      {
        level: "warning",
        message: `« ${c.name} » n'a ni pouvoir ni stats.`,
        cardId: c.id,
      },
    ]);
  });
});

describe("cardSchema · cadrage", () => {
  it("accepte un zoom dans les bornes, refuse au-delà", () => {
    const withZoom = (zoom: number) =>
      cardSchema.safeParse({
        ...joke("x"),
        image: "/a.webp",
        imageFocus: { x: 50, y: 50, zoom },
      }).success;
    expect(withZoom(0.6)).toBe(true);
    expect(withZoom(2.5)).toBe(true);
    expect(withZoom(0.1)).toBe(false);
    expect(withZoom(10)).toBe(false);
  });

  it("accepte le format et la couleur des bords enregistrés avec le zoom", () => {
    const framing = (fill: string) =>
      cardSchema.safeParse({
        ...joke("x"),
        image: "/a.webp",
        imageFocus: { x: 50, y: 50, zoom: 0.7, ratio: 0.667, fill },
      }).success;
    expect(framing("#e8dcc4")).toBe(true);
    expect(framing("beige")).toBe(false);
  });
});

describe("content/cards.json", () => {
  it("est valide", () => {
    const parsed = catalogFileSchema.safeParse(data);
    expect(parsed.success).toBe(true);
  });

  it("n'a aucune erreur bloquante", () => {
    const errors = deckHealth(CATALOG, PARTICIPANTS).filter(
      (i) => i.level === "error",
    );
    expect(errors).toEqual([]);
  });
});
