import { describe, expect, it } from "vitest";
import { PARTICIPANTS } from "@/config/participants";
import {
  DrawError,
  drawAssignments,
  findAssignment,
  isValidAssignment,
} from "./draw";
import type { Participant } from "./participants";
import { seededRng } from "./random";

describe("drawAssignments", () => {
  it("respecte toujours les exclusions, sans auto-tirage ni doublon", () => {
    const rng = seededRng(42);
    for (let i = 0; i < 10_000; i++) {
      const a = drawAssignments(PARTICIPANTS, rng);
      expect(isValidAssignment(PARTICIPANTS, a)).toBe(true);
    }
  });

  it("fonctionne avec un nombre impair de participants", () => {
    const odd: Participant[] = [
      { id: "a", name: "A" },
      { id: "b", name: "B" },
      { id: "c", name: "C" },
    ];
    const a = drawAssignments(odd, seededRng(1));
    expect(isValidAssignment(odd, a)).toBe(true);
    expect(new Set(Object.values(a)).size).toBe(3);
  });

  it("est uniforme parmi les répartitions valides", () => {
    const group: Participant[] = [
      { id: "a", name: "A", exclusions: ["b"] },
      { id: "b", name: "B", exclusions: ["a"] },
      { id: "c", name: "C" },
      { id: "d", name: "D" },
    ];
    const rng = seededRng(7);
    const counts = new Map<string, number>();
    const runs = 40_000;
    for (let i = 0; i < runs; i++) {
      const key = JSON.stringify(drawAssignments(group, rng));
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    // 4 répartitions valides : chacune doit sortir ~25 % du temps.
    expect(counts.size).toBe(4);
    for (const n of counts.values()) {
      expect(n / runs).toBeGreaterThan(0.23);
      expect(n / runs).toBeLessThan(0.27);
    }
  });

  it("explique un tirage impossible", () => {
    const impossible: Participant[] = [
      { id: "a", name: "Alice", exclusions: ["b", "c"] },
      { id: "b", name: "Bob" },
      { id: "c", name: "Chloé" },
    ];
    expect(() => drawAssignments(impossible)).toThrow(DrawError);
    expect(() => drawAssignments(impossible)).toThrow(
      "Alice n'a aucun destinataire possible.",
    );
  });

  it("détecte une impossibilité globale (personne ne peut offrir à X)", () => {
    const group: Participant[] = [
      { id: "a", name: "A", exclusions: ["c"] },
      { id: "b", name: "B", exclusions: ["c"] },
      { id: "c", name: "Chloé" },
    ];
    expect(() => drawAssignments(group)).toThrow(
      "Personne ne peut offrir de cadeau à Chloé.",
    );
  });

  it("rejette les ids inconnus ou en double", () => {
    expect(() =>
      drawAssignments([
        { id: "a", name: "A", exclusions: ["z"] },
        { id: "b", name: "B" },
      ]),
    ).toThrow(/n'existe pas/);
    expect(() =>
      drawAssignments([
        { id: "a", name: "A" },
        { id: "a", name: "A bis" },
      ]),
    ).toThrow(/en double/);
  });

  it("le backtracking trouve une solution sous fortes contraintes", () => {
    const tight: Participant[] = [
      { id: "a", name: "A", exclusions: ["c", "d", "e"] },
      { id: "b", name: "B", exclusions: ["a", "d", "e"] },
      { id: "c", name: "C", exclusions: ["a", "b", "e"] },
      { id: "d", name: "D", exclusions: ["a", "b", "c"] },
      { id: "e", name: "E", exclusions: ["b", "c", "d"] },
    ];
    const a = findAssignment(tight, seededRng(3));
    expect(a).not.toBeNull();
    expect(isValidAssignment(tight, a ?? {})).toBe(true);
  });
});
