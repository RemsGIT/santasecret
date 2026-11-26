import { useSyncExternalStore } from "react";
import { getParticipant, PARTICIPANTS } from "@/config/participants";
import { buildBooster } from "./booster";
import { CATALOG } from "./catalog";
import { DrawError, drawAssignments } from "./draw";
import { configHash } from "./participants";
import {
  BOOSTER_SIZE,
  type Booster,
  type GameState,
  gameStateSchema,
} from "./schema";

const STORAGE_KEY = "ldn:v1";
export const CONFIG_HASH = configHash(PARTICIPANTS);

/* ───────────────────────── encodage ───────────────────────── */

/** Base64 (UTF-8) : évite qu'un coup d'œil aux devtools ne spoile le tirage. */
function encode(state: GameState): string {
  const bytes = new TextEncoder().encode(JSON.stringify(state));
  let binary = "";
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary);
}

function decode(raw: string | null): GameState | null {
  if (!raw) return null;
  try {
    const binary = atob(raw);
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    const parsed = gameStateSchema.safeParse(
      JSON.parse(new TextDecoder().decode(bytes)),
    );
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

/* ───────────────────────── stockage ───────────────────────── */

let memoryFallback: string | null = null;
let cache: { raw: string | null; state: GameState | null } | undefined;
const listeners = new Set<() => void>();

function readRaw(): string | null {
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return memoryFallback;
  }
}

function writeRaw(raw: string | null) {
  memoryFallback = raw;
  try {
    if (raw === null) window.localStorage.removeItem(STORAGE_KEY);
    else window.localStorage.setItem(STORAGE_KEY, raw);
  } catch {
    // stockage indisponible (navigation privée stricte) : on garde la mémoire
  }
}

function read(): GameState | null {
  const raw = readRaw();
  if (cache && cache.raw === raw) return cache.state;
  const state = decode(raw);
  cache = { raw, state };
  return state;
}

function write(next: GameState | null) {
  const raw = next ? encode(next) : null;
  writeRaw(raw);
  cache = { raw, state: next };
  for (const l of listeners) l();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/* ───────────────────────── lecture ───────────────────────── */

/**
 * `undefined` pendant le rendu serveur et l'hydratation,
 * puis `GameState | null` côté client.
 */
export function useGameState(): GameState | null | undefined {
  return useSyncExternalStore<GameState | null | undefined>(
    subscribe,
    read,
    () => undefined,
  );
}

export function getGameState(): GameState | null {
  return read();
}

export function isConfigOutdated(state: GameState) {
  return state.configHash !== CONFIG_HASH;
}

export type ParticipantStatus = "pending" | "opening" | "opened";

export function participantStatus(
  state: GameState | null | undefined,
  id: string,
): ParticipantStatus {
  const booster = state?.boosters[id];
  if (!booster) return "pending";
  if (booster.status === "done" || booster.revealed >= BOOSTER_SIZE) {
    return "opened";
  }
  return "opening";
}

/* ───────────────────────── actions ───────────────────────── */

function createGame(): GameState {
  return {
    version: 1,
    configHash: CONFIG_HASH,
    createdAt: Date.now(),
    assignments: drawAssignments(PARTICIPANTS),
    boosters: {},
  };
}

/** Crée le tirage s'il n'existe pas encore. Renvoie un message en cas d'impossibilité. */
export function ensureGame(): { error: string | null } {
  if (read()) return { error: null };
  try {
    write(createGame());
    return { error: null };
  } catch (e) {
    return {
      error: e instanceof DrawError ? e.message : "Le tirage a échoué.",
    };
  }
}

export function resetGame(): { error: string | null } {
  try {
    write(createGame());
    return { error: null };
  } catch (e) {
    return {
      error: e instanceof DrawError ? e.message : "Le tirage a échoué.",
    };
  }
}

function updateBooster(giverId: string, patch: (b: Booster) => Booster) {
  const state = read();
  const booster = state?.boosters[giverId];
  if (!state || !booster) return;
  write({
    ...state,
    boosters: { ...state.boosters, [giverId]: patch(booster) },
  });
}

/** Compose et enregistre le booster du donneur (idempotent). */
export function startBooster(giverId: string): Booster | null {
  const state = read();
  if (!state) return null;
  const existing = state.boosters[giverId];
  if (existing) return existing;

  const receiverId = state.assignments[giverId];
  const receiver = receiverId ? getParticipant(receiverId) : undefined;
  if (!receiver) return null;

  const booster: Booster = {
    cardIds: buildBooster({
      catalog: CATALOG,
      receiver,
      drawn: drawnCounts(state),
    }),
    phase: "sealed",
    revealed: 0,
    status: "opening",
    startedAt: Date.now(),
  };
  write({ ...state, boosters: { ...state.boosters, [giverId]: booster } });
  return booster;
}

export function markOpened(giverId: string) {
  updateBooster(giverId, (b) => ({ ...b, phase: "opened" }));
}

export function markRevealed(giverId: string, count: number) {
  updateBooster(giverId, (b) => ({
    ...b,
    phase: "opened",
    revealed: Math.min(BOOSTER_SIZE, Math.max(b.revealed, count)),
  }));
}

export function markDone(giverId: string) {
  updateBooster(giverId, (b) => ({
    ...b,
    phase: "opened",
    revealed: BOOSTER_SIZE,
    status: "done",
    doneAt: Date.now(),
  }));
}

/** Nombre d'apparitions de chaque carte dans les boosters déjà ouverts. */
/** Cartes déjà placées dans les boosters (ouverts ou non). */
function drawnCounts(state: GameState) {
  const counts = new Map<string, number>();
  for (const b of Object.values(state.boosters)) {
    for (const id of b.cardIds) counts.set(id, (counts.get(id) ?? 0) + 1);
  }
  return counts;
}

export function pulledCounts(state: GameState | null | undefined) {
  const counts = new Map<string, number>();
  if (!state) return counts;
  for (const b of Object.values(state.boosters)) {
    b.cardIds.slice(0, b.revealed).forEach((id) => {
      counts.set(id, (counts.get(id) ?? 0) + 1);
    });
  }
  return counts;
}
