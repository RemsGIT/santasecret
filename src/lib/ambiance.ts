/**
 * Humeur globale du village : la nuit tombe pendant le suspense et tout
 * s'illumine à la révélation. <Village /> l'applique directement au DOM
 * (aucun rendu React).
 */
export type Mood = "calm" | "focus" | "tension" | "bright";

let current: Mood = "calm";
const listeners = new Set<(mood: Mood) => void>();

export function setMood(mood: Mood) {
  if (mood === current) return;
  current = mood;
  for (const l of listeners) l(mood);
}

export function subscribeMood(listener: (mood: Mood) => void) {
  listeners.add(listener);
  listener(current);
  return () => {
    listeners.delete(listener);
  };
}
