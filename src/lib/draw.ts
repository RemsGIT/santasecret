import type { Participant } from "./participants";
import { cryptoRng, type Rng, shuffle } from "./random";
import { SLUG_PATTERN } from "./schema";

/** donneur → receveur */
export type Assignments = Record<string, string>;

export class DrawError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DrawError";
  }
}

const REJECTION_ATTEMPTS = 20_000;

/** Vérifie la cohérence de la configuration (ids, exclusions). */
export function validateParticipants(participants: readonly Participant[]) {
  if (participants.length < 2) {
    throw new DrawError("Il faut au moins 2 participants pour un tirage.");
  }
  const ids = new Set<string>();
  for (const p of participants) {
    if (!SLUG_PATTERN.test(p.id)) {
      throw new DrawError(
        `L'id « ${p.id} » est invalide : minuscules, chiffres et tirets uniquement.`,
      );
    }
    if (ids.has(p.id)) throw new DrawError(`L'id « ${p.id} » est en double.`);
    ids.add(p.id);
  }
  for (const p of participants) {
    for (const ex of p.exclusions ?? []) {
      if (!ids.has(ex)) {
        throw new DrawError(
          `${p.name} exclut « ${ex} », qui n'existe pas dans la liste.`,
        );
      }
    }
  }
}

function canGive(giver: Participant, receiver: Participant) {
  return (
    giver.id !== receiver.id && !(giver.exclusions ?? []).includes(receiver.id)
  );
}

export function isValidAssignment(
  participants: readonly Participant[],
  assignments: Assignments,
): boolean {
  const byId = new Map(participants.map((p) => [p.id, p]));
  const received = new Set<string>();
  if (Object.keys(assignments).length !== participants.length) return false;
  for (const giver of participants) {
    const receiverId = assignments[giver.id];
    const receiver = receiverId ? byId.get(receiverId) : undefined;
    if (!receiver || !canGive(giver, receiver) || received.has(receiver.id)) {
      return false;
    }
    received.add(receiver.id);
  }
  return true;
}

/**
 * Backtracking : commence par le donneur le plus contraint.
 * Avec `rng`, l'ordre des candidats est mélangé.
 */
export function findAssignment(
  participants: readonly Participant[],
  rng?: Rng,
): Assignments | null {
  const candidates = new Map(
    participants.map((g) => [g.id, participants.filter((r) => canGive(g, r))]),
  );
  const givers = [...participants].sort(
    (a, b) =>
      (candidates.get(a.id)?.length ?? 0) - (candidates.get(b.id)?.length ?? 0),
  );
  const taken = new Set<string>();
  const result: Assignments = {};

  const visit = (index: number): boolean => {
    const giver = givers[index];
    if (!giver) return true;
    const options = candidates.get(giver.id) ?? [];
    for (const receiver of rng ? shuffle(options, rng) : options) {
      if (taken.has(receiver.id)) continue;
      taken.add(receiver.id);
      result[giver.id] = receiver.id;
      if (visit(index + 1)) return true;
      taken.delete(receiver.id);
      delete result[giver.id];
    }
    return false;
  };

  return visit(0) ? result : null;
}

function explainImpossible(participants: readonly Participant[]): string {
  for (const giver of participants) {
    if (!participants.some((r) => canGive(giver, r))) {
      return `${giver.name} n'a aucun destinataire possible.`;
    }
  }
  for (const receiver of participants) {
    if (!participants.some((g) => canGive(g, receiver))) {
      return `Personne ne peut offrir de cadeau à ${receiver.name}.`;
    }
  }
  return "Les exclusions rendent le tirage impossible : assouplis-en quelques-unes.";
}

/**
 * Tire une répartition au hasard, uniformément parmi toutes les répartitions
 * valides (rejet de permutations aléatoires), avec repli sur un backtracking
 * mélangé si les contraintes sont très fortes.
 */
export function drawAssignments(
  participants: readonly Participant[],
  rng: Rng = cryptoRng,
): Assignments {
  validateParticipants(participants);
  if (!findAssignment(participants)) {
    throw new DrawError(explainImpossible(participants));
  }

  for (let attempt = 0; attempt < REJECTION_ATTEMPTS; attempt++) {
    const receivers = shuffle(participants, rng);
    const ok = participants.every((giver, i) =>
      canGive(giver, receivers[i] as Participant),
    );
    if (ok) {
      return Object.fromEntries(
        participants.map((giver, i) => [giver.id, receivers[i]?.id ?? ""]),
      );
    }
  }

  const fallback = findAssignment(participants, rng);
  if (!fallback) throw new DrawError(explainImpossible(participants));
  return fallback;
}
