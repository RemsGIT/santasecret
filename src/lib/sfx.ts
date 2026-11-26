/**
 * Bruitages synthétisés en Web Audio (aucun fichier audio).
 *
 * Volontairement peu nombreux et doux : du papier, un petit coup de bois,
 * une porte qui se ferme et des clochettes. Tout passe par un filtre
 * passe-bas et un compresseur, pour qu'aucun son ne soit agressif.
 * Chaque fonction est sans effet si le son est coupé ou indisponible.
 */
import { useSyncExternalStore } from "react";

const MUTE_KEY = "ldn:muted";
const VOLUME = 0.55;

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let noise: AudioBuffer | null = null;
let muted: boolean | null = null;
const muteListeners = new Set<() => void>();

function readMuted(): boolean {
  if (muted !== null) return muted;
  try {
    muted = window.localStorage.getItem(MUTE_KEY) === "1";
  } catch {
    muted = false;
  }
  return muted;
}

export function setMuted(value: boolean) {
  muted = value;
  try {
    window.localStorage.setItem(MUTE_KEY, value ? "1" : "0");
  } catch {
    // ignoré
  }
  if (master && ctx) {
    master.gain.setTargetAtTime(value ? 0 : VOLUME, ctx.currentTime, 0.05);
  }
  for (const l of muteListeners) l();
}

export function useMuted() {
  return useSyncExternalStore(
    (l) => {
      muteListeners.add(l);
      return () => muteListeners.delete(l);
    },
    readMuted,
    () => false,
  );
}

/** Initialise (ou réveille) le contexte audio. À appeler sur un geste utilisateur. */
export function unlockAudio() {
  audio();
}

function audio(): AudioContext | null {
  if (typeof window === "undefined" || readMuted()) return null;
  try {
    if (!ctx) {
      ctx = new AudioContext();
      master = ctx.createGain();
      master.gain.value = VOLUME;
      // On rabote les aigus et les crêtes : rien ne doit piquer l'oreille.
      const soften = ctx.createBiquadFilter();
      soften.type = "lowpass";
      soften.frequency.value = 5200;
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -20;
      comp.ratio.value = 6;
      master.connect(soften).connect(comp).connect(ctx.destination);

      noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const data = noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === "suspended") void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function envelope(
  gain: GainNode,
  start: number,
  peak: number,
  attack: number,
  decay: number,
) {
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(peak, start + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + attack + decay);
}

/** Souffle filtré : papier, frottement, déchirure. */
function hiss({
  at = 0,
  duration = 0.2,
  peak = 0.05,
  filter = "bandpass",
  from = 1500,
  to = from,
  q = 0.7,
}: {
  at?: number;
  duration?: number;
  peak?: number;
  filter?: BiquadFilterType;
  from?: number;
  to?: number;
  q?: number;
}) {
  const c = audio();
  if (!c || !master || !noise) return;
  const start = c.currentTime + at;
  const src = c.createBufferSource();
  src.buffer = noise;
  src.playbackRate.value = 0.85 + Math.random() * 0.3;
  const f = c.createBiquadFilter();
  f.type = filter;
  f.Q.value = q;
  f.frequency.setValueAtTime(from, start);
  f.frequency.exponentialRampToValueAtTime(Math.max(40, to), start + duration);
  const g = c.createGain();
  envelope(g, start, peak, Math.min(0.015, duration / 4), duration);
  src.connect(f).connect(g).connect(master);
  src.start(start, Math.random() * 0.6);
  src.stop(start + duration + 0.05);
}

/** Choc sourd (sinus qui descend) : bois, porte, touche. */
function thud({
  at = 0,
  from = 140,
  to = 55,
  duration = 0.14,
  peak = 0.2,
}: {
  at?: number;
  from?: number;
  to?: number;
  duration?: number;
  peak?: number;
}) {
  const c = audio();
  if (!c || !master) return;
  const start = c.currentTime + at;
  const osc = c.createOscillator();
  osc.frequency.setValueAtTime(from, start);
  osc.frequency.exponentialRampToValueAtTime(to, start + duration);
  const g = c.createGain();
  envelope(g, start, peak, 0.004, duration);
  osc.connect(g).connect(master);
  osc.start(start);
  osc.stop(start + duration + 0.05);
}

/** Petite cloche douce (sinus purs, décroissance lente). */
function bell(freq: number, { at = 0, peak = 0.04, decay = 1.2 } = {}) {
  const c = audio();
  if (!c || !master) return;
  const start = c.currentTime + at;
  for (const [ratio, level] of [
    [1, 1],
    [2.76, 0.22],
  ] as const) {
    const osc = c.createOscillator();
    osc.frequency.value = freq * ratio;
    const g = c.createGain();
    envelope(g, start, peak * level, 0.004, decay / ratio);
    osc.connect(g).connect(master);
    osc.start(start);
    osc.stop(start + decay + 0.05);
  }
}

/* ───────────────────────── sons publics ───────────────────────── */

/** Notes des fenêtres qui s'allument (gamme pentatonique, aiguës mais douces). */
const LIGHT_NOTES = [1046.5, 1318.5, 1568, 2093];

export const sfx = {
  /** Petit coup de bois : sélection, validation. */
  key() {
    hiss({ duration: 0.03, peak: 0.04, filter: "highpass", from: 2400 });
    thud({ from: 260, to: 160, duration: 0.04, peak: 0.06 });
  },
  /** Refus : deux petits coups sourds. */
  denied() {
    thud({ from: 160, to: 90, duration: 0.09, peak: 0.12 });
    thud({ at: 0.11, from: 140, to: 80, duration: 0.1, peak: 0.1 });
  },
  /** Carte qu'on retourne. */
  flip() {
    hiss({ duration: 0.08, peak: 0.06, from: 2600, to: 1800, q: 0.9 });
  },
  /** Carte qui glisse. */
  slide() {
    hiss({
      duration: 0.3,
      peak: 0.035,
      filter: "lowpass",
      from: 700,
      to: 2000,
    });
  },
  /** Grain du papier cadeau pendant qu'on le déchire. */
  tearGrain(intensity = 1) {
    hiss({
      duration: 0.025 + Math.random() * 0.03,
      peak: 0.012 + 0.02 * intensity,
      from: 1800 + Math.random() * 1600,
      q: 1.1,
    });
  },
  /** Le papier cède. */
  rip() {
    hiss({ duration: 0.32, peak: 0.1, from: 3000, to: 900, q: 0.6 });
  },
  /** Coup de bois feutré (plus ou moins appuyé). */
  knock(weight = 1) {
    thud({ from: 150, to: 70, duration: 0.12, peak: 0.2 * weight });
    hiss({
      duration: 0.04,
      peak: 0.03 * weight,
      filter: "lowpass",
      from: 900,
      to: 400,
    });
  },
  /** Les deux battants de la porte se rejoignent, la clochette tinte. */
  door() {
    thud({ from: 110, to: 52, duration: 0.18, peak: 0.22 });
    bell(1975.5, { at: 0.04, peak: 0.016, decay: 0.7 });
    bell(2637, { at: 0.1, peak: 0.012, decay: 0.6 });
  },
  /** Une fenêtre s'allume (i = 0, 1, 2… monte d'une note). */
  light(i = 0) {
    const note = LIGHT_NOTES[Math.min(i, LIGHT_NOTES.length - 1)] ?? 1046.5;
    bell(note, { peak: 0.032, decay: 1.1 });
  },
  /** Petit carillon de la révélation. */
  ding() {
    bell(1318.5, { peak: 0.04, decay: 1.5 });
    bell(1975.5, { at: 0.07, peak: 0.022, decay: 1.3 });
  },
};
