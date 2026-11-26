/**
 * Transition entre les pages : deux battants de porte se referment sur
 * l'écran, la navigation a lieu derrière, puis la page suivante les ouvre.
 */
import { useSyncExternalStore } from "react";

export type VeilStatus = "idle" | "covering" | "covered" | "revealing";

let status: VeilStatus = "idle";
const listeners = new Set<() => void>();
let resolveCover: (() => void) | null = null;

function set(next: VeilStatus) {
  status = next;
  for (const l of listeners) l();
}

export function useVeil() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => status,
    () => status,
  );
}

export function coverVeil(): Promise<void> {
  return new Promise((resolve) => {
    resolveCover = resolve;
    set("covering");
    // Filet de sécurité si l'animation ne se termine pas.
    setTimeout(() => veilCovered(), 1400);
  });
}

/** Appelé par <Veil /> quand l'écran est entièrement couvert. */
export function veilCovered() {
  if (status === "covering") set("covered");
  resolveCover?.();
  resolveCover = null;
}

/** Retire le voile (sans effet s'il n'est pas baissé). */
export function revealVeil() {
  if (status === "covered" || status === "covering") set("revealing");
}

/** Appelé par <Veil /> à la fin de l'animation de sortie. */
export function veilRevealed() {
  if (status === "revealing") set("idle");
}
