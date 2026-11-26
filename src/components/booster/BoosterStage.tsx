"use client";

import {
  AnimatePresence,
  animate as animateValue,
  LayoutGroup,
  motion,
  useAnimate,
} from "motion/react";
import {
  type CSSProperties,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
} from "react";
import { GAME } from "@/config/game";
import { setMood } from "@/lib/ambiance";
import { getCard } from "@/lib/catalog";
import { de, queBefore } from "@/lib/french";
import { burst, centerOf, PALETTES, rain } from "@/lib/fx";
import { getGameState, markOpened, markRevealed } from "@/lib/game-store";
import { type Kind, sceneOf } from "@/lib/kinds";
import type { Participant } from "@/lib/participants";
import { BOOSTER_SIZE, type Booster, type Card } from "@/lib/schema";
import { sfx } from "@/lib/sfx";
import { TcgCard } from "../card/TcgCard";
import { HoldButton } from "../ui/HoldButton";
import { lookFor } from "../village/House";
import { BoosterPack, type BoosterPackHandle } from "./BoosterPack";

type Phase = "sealed" | "opening" | "reveal" | "final";
const LAST = BOOSTER_SIZE - 1;

const SPRING = { type: "spring", stiffness: 190, damping: 24 } as const;
const EASE_OUT = [0.16, 1, 0.3, 1] as const;

/** Délai avant le retournement automatique d'une carte, selon sa rareté (ms). */
const AUTO_FLIP_DELAY: Record<Kind, number> = {
  card: 520,
  person: 3000,
};

/* Tailles calées sur la hauteur de l'écran (un MacBook 14" offre ~790 px
 * de haut dans le navigateur) : bandeaux du haut et du bas, rangée des
 * emplacements, et la carte qui prend toute la place restante. */
const STAGE_SIZES = {
  "--bar": "clamp(3rem, 8vh, 4.5rem)",
  "--tray": "clamp(6.25rem, 17vh, 10rem)",
  "--slot": "calc((var(--tray) - 1.6rem) / 1.4)",
} as CSSProperties;

const CARD_WIDTH =
  "min(80vw, calc((100dvh - 2 * var(--bar) - var(--tray) - 2rem) * 0.716), 30rem)";

/* Avant la carte de l'habitant, la maison du verso s'éclaire fenêtre
 * après fenêtre, pendant que la nuit tombe sur le village. */
const LIGHTS_AT: Record<Kind, number[]> = {
  card: [],
  person: [480, 1180, 1980],
};

function initialState(booster: Booster) {
  if (booster.phase === "sealed") {
    return { phase: "sealed" as Phase, current: 0, faceUp: false };
  }
  // Habitant déjà vu (page rechargée avant « J'ai retenu ») : on repasse
  // par la vérification « personne ne regarde » plutôt que de l'afficher.
  if (booster.revealed >= BOOSTER_SIZE) {
    return { phase: "reveal" as Phase, current: LAST, faceUp: false };
  }
  if (booster.revealed === 0) {
    return { phase: "reveal" as Phase, current: 0, faceUp: false };
  }
  return {
    phase: "reveal" as Phase,
    current: booster.revealed - 1,
    faceUp: true,
  };
}

/** Cartes déjà sorties dans les pochettes des autres participants. */
function seenElsewhere(giverId: string) {
  const seen = new Set<string>();
  const state = getGameState();
  for (const [id, b] of Object.entries(state?.boosters ?? {})) {
    if (id === giverId) continue;
    for (const cardId of b.cardIds.slice(0, b.revealed)) seen.add(cardId);
  }
  return seen;
}

export function BoosterStage({
  giver,
  receiver,
  booster,
  onLeave,
}: {
  giver: Participant;
  receiver: Participant;
  booster: Booster;
  onLeave: () => void;
}) {
  const cards = booster.cardIds
    .map((id) => getCard(id))
    .filter(Boolean) as Card[];
  const init = initialState(booster);
  const [phase, setPhase] = useState<Phase>(init.phase);
  const [current, setCurrent] = useState(init.current);
  const [faceUp, setFaceUp] = useState(init.faceUp);
  const [lights, setLights] = useState(0);
  const [accepted, setAccepted] = useState(false);
  /** Les autres se sont retournés : la dernière carte peut s'annoncer. */
  const [cleared, setCleared] = useState(false);
  const [seen] = useState(() => seenElsewhere(giver.id));

  const [scope, animate] = useAnimate();
  const packRef = useRef<BoosterPackHandle>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const flashRef = useRef<HTMLDivElement>(null);
  const busy = useRef(false);
  const moodTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const top = cards[current];
  const awaitingLegend = phase === "reveal" && current === LAST && !faceUp;
  const gate = awaitingLegend && !cleared;
  const shownCount =
    phase === "sealed" || phase === "opening" ? 0 : current + 1;

  /* ───────── effets d'ambiance ───────── */

  /** Éclat de lumière chaude (carte de l'habitant). */
  const flashScreen = (opacity: number) => {
    const el = flashRef.current;
    if (!el) return;
    animateValue(
      el,
      { opacity: [0, opacity, 0] },
      { duration: 0.7, times: [0, 0.08, 1] },
    );
  };

  /* ───────── ouverture de la pochette ───────── */

  const onTorn = async () => {
    setPhase("opening");
    markOpened(giver.id);
    sfx.rip();
    const pack = scope.current?.querySelector(".pack") as HTMLElement | null;
    const r = pack?.getBoundingClientRect();
    if (r) {
      burst({
        x: r.left + r.width / 2,
        y: r.top + r.height * 0.15,
        colors: PALETTES.pack,
        count: 40,
        speed: [160, 520],
      });
    }
    await Promise.all([
      animate(
        ".pack__strip",
        { x: 240, y: -320, rotate: 38, opacity: 0 },
        { duration: 0.9, ease: [0.2, 0.7, 0.3, 1] },
      ),
      animate(".pack-wrap", { x: [0, -8, 7, -4, 2, 0] }, { duration: 0.45 }),
    ]);
    sfx.slide();
    await animate(
      ".stack",
      { y: ["6%", "-24%"], scale: [0.72, 0.72] },
      { duration: 0.95, ease: EASE_OUT },
    );
    await Promise.all([
      animate(
        ".pack-wrap",
        { y: "120vh", rotate: 7 },
        { duration: 0.9, ease: [0.7, 0, 0.84, 0] },
      ),
      animate(
        ".stack",
        { y: ["-24%", "0%"], scale: [0.72, 1] },
        { duration: 1, delay: 0.3, ease: EASE_OUT },
      ),
    ]);
    setPhase("reveal");
  };

  /* ───────── révélations ───────── */

  const revealLegend = () => {
    if (moodTimer.current) clearTimeout(moodTimer.current);
    flashScreen(0.85);
    sfx.ding();
    setMood("bright");
    const c = centerOf(cardRef.current);
    burst({
      ...c,
      colors: PALETTES.person,
      count: 150,
      speed: [300, 900],
    });
    burst({ ...c, colors: PALETTES.snow, count: 70, speed: [200, 600] });
    rain({ duration: 4, colors: PALETTES.person });
    setTimeout(() => setPhase("final"), 2600);
  };

  /** Retourne la carte du dessus. */
  const flip = () => {
    if (faceUp || !top || phase !== "reveal") return;
    busy.current = true;
    setFaceUp(true);
    markRevealed(giver.id, current + 1);
    sfx.flip();
    if (top.kind === "person") {
      revealLegend();
    } else {
      // Toutes les cartes se valent : une petite gerbe de confettis à chacune.
      burst({
        ...centerOf(cardRef.current),
        colors: PALETTES.festive,
        count: 26,
        speed: [160, 480],
      });
      setMood("focus");
    }
    setTimeout(() => {
      busy.current = false;
    }, 550);
  };

  /** Range la carte retournée dans son emplacement ; la suivante arrive de dos. */
  const putAway = () => {
    if (!faceUp || busy.current || phase !== "reveal") return;
    if (current >= LAST) {
      setPhase("final");
      return;
    }
    busy.current = true;
    sfx.slide();
    setLights(0);
    setCurrent((c) => c + 1);
    setFaceUp(false);
    setTimeout(() => {
      busy.current = false;
    }, 380);
  };

  /** Un clic : retourne la 1ʳᵉ carte, puis range chaque carte retournée. */
  const tap = () => {
    if (phase !== "reveal" || awaitingLegend) return;
    if (faceUp) putAway();
    else if (!busy.current) flip();
  };

  /* Chaque nouvelle carte (sauf la 1ʳᵉ) se retourne toute seule. Avant,
   * les fenêtres de la maison du verso s'allument pour les cartes rares. */
  const onCardArrived = useEffectEvent((): (() => void) | undefined => {
    if (!top || current === 0) return undefined;
    // La dernière carte attend que les autres se soient retournés.
    if (current === LAST && !cleared) return undefined;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const later = (fn: () => void, ms: number) =>
      timers.push(setTimeout(fn, ms));

    if (top.kind === "person") setMood("tension");
    LIGHTS_AT[top.kind].forEach((at, i) => {
      later(() => {
        setLights(i + 1);
        sfx.light(i);
        animate(
          ".card-top",
          { scale: [1, 1.025, 1] },
          { duration: 0.32, ease: "easeOut" },
        );
      }, at + 60);
    });
    later(flip, AUTO_FLIP_DELAY[top.kind]);
    return () => {
      for (const t of timers) clearTimeout(t);
    };
  });

  // biome-ignore lint/correctness/useExhaustiveDependencies: chaque nouvelle carte (current), ou la levée du mot « Retournez-vous », déclenche son annonce
  useEffect(() => {
    if (phase !== "reveal" || faceUp) return;
    return onCardArrived();
  }, [phase, current, faceUp, cleared]);

  useEffect(() => {
    if (phase === "final") setMood("calm");
    else if (phase !== "reveal") setMood("focus");
  }, [phase]);

  useEffect(
    () => () => {
      if (moodTimer.current) clearTimeout(moodTimer.current);
    },
    [],
  );

  /* Clavier : Espace / Entrée / → comme un clic, Entrée ouvre le booster. */
  const onKey = useEffectEvent((e: KeyboardEvent) => {
    const target = e.target instanceof Element ? e.target : null;
    if (target?.closest("input, textarea, [role=dialog]")) return;
    if (phase === "sealed" && (e.key === "Enter" || e.key === " ")) {
      e.preventDefault();
      packRef.current?.open();
      return;
    }
    if (e.key === " " || e.key === "Enter" || e.key === "ArrowRight") {
      if (phase === "reveal") {
        e.preventDefault();
        tap();
      }
    }
  });
  useEffect(() => {
    const handler = (e: KeyboardEvent) => onKey(e);
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  const accept = () => {
    if (accepted) return;
    setAccepted(true);
    sfx.knock(1.2);
    setTimeout(onLeave, 850);
  };

  /* ───────── rendu ───────── */

  const stackIndices =
    phase === "final"
      ? [LAST]
      : cards.map((_, i) => i).filter((i) => i >= current);
  const isStored = (i: number) =>
    phase === "final" ? i < LAST : phase === "reveal" && i < current;

  const hint = (() => {
    if (phase === "sealed") return "";
    if (phase !== "reveal" || faceUp) return "";
    if (current === 0) return "Touche la carte pour la retourner";
    if (awaitingLegend) return cleared ? "Toute la maison s'illumine…" : "";
    return "";
  })();

  const showCaption = phase === "reveal" && faceUp && top;
  const isNew = top ? !seen.has(top.id) : false;
  const legend = cards[LAST];

  return (
    <LayoutGroup>
      <div
        className="flex min-h-dvh flex-col items-center overflow-hidden"
        style={STAGE_SIZES}
      >
        <div
          ref={flashRef}
          className="pointer-events-none fixed inset-0 z-[85] bg-[radial-gradient(circle,#fff8e6_0%,rgb(255_228_165/0.88)_45%,rgb(255_205_120/0.55)_100%)] opacity-0"
          aria-hidden="true"
        />

        {/* Pendant « Retournez-vous ! », le reste de l'écran s'assombrit
            (plus sombre sur les bords) pour mettre le mot en avant. */}
        <AnimatePresence>
          {gate && (
            <motion.div
              key="look-away-dim"
              className="fixed inset-0 z-[35] bg-[radial-gradient(ellipse_at_50%_42%,rgb(22_28_46/0.5)_0%,rgb(22_28_46/0.68)_45%,rgb(14_18_32/0.86)_100%)]"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, transition: { duration: 0.6 } }}
              transition={{ duration: 0.5 }}
              aria-hidden="true"
            />
          )}
        </AnimatePresence>

        {/* En-tête */}
        <header className="flex h-(--bar) flex-col items-center justify-end gap-1">
          <p className="kicker cutout text-snow-dim">
            Pochette {de(giver.name)}
          </p>
          <AnimatePresence mode="wait">
            {phase === "reveal" && (
              <motion.p
                key={current}
                className="cutout text-lg text-snow"
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.25 }}
              >
                Carte {shownCount} / {BOOSTER_SIZE}
              </motion.p>
            )}
          </AnimatePresence>
        </header>

        {/* Scène */}
        <motion.main
          layout
          className={`flex w-full flex-1 items-center justify-center gap-10 px-4 ${
            phase === "final"
              ? "flex-col py-2 lg:flex-row lg:gap-16"
              : "flex-col"
          }`}
        >
          <motion.div
            layout
            ref={scope}
            className="relative shrink-0"
            style={{
              width: CARD_WIDTH,
              aspectRatio: "63 / 88",
            }}
          >
            <div
              className="stack absolute inset-0"
              style={
                phase === "sealed" || phase === "opening"
                  ? {
                      transform: "translateY(6%) scale(0.72)",
                      // Les cartes sont dans le booster : invisibles tant qu'il est fermé.
                      visibility: phase === "sealed" ? "hidden" : undefined,
                    }
                  : undefined
              }
            >
              {[...stackIndices].reverse().map((k) => {
                const depth = k - (phase === "final" ? LAST : current);
                const isTop = depth === 0;
                const card = cards[k];
                if (!card) return null;
                return (
                  <motion.div
                    key={k}
                    layoutId={`card-${k}`}
                    className="absolute inset-0"
                    style={{ zIndex: 20 - depth }}
                    transition={SPRING}
                  >
                    <motion.div
                      className="absolute inset-0"
                      initial={false}
                      animate={{
                        y: depth * 8,
                        scale: 1 - depth * 0.02,
                        rotate: isTop
                          ? 0
                          : (k % 2 ? 1 : -1) * Math.min(depth, 3) * 1.1,
                      }}
                      transition={SPRING}
                    >
                      {isTop && phase !== "sealed" && phase !== "opening" ? (
                        <motion.div
                          ref={cardRef}
                          className={`card-top absolute inset-0 select-none ${
                            awaitingLegend ? "cursor-default" : "cursor-pointer"
                          }`}
                          onClick={tap}
                          tabIndex={0}
                          role="button"
                          aria-label={
                            faceUp
                              ? `${card.name}. Ranger la carte`
                              : "Retourner la carte"
                          }
                        >
                          <TcgCard
                            card={card}
                            faceDown={!faceUp}
                            eager
                            maxTilt={phase === "final" ? 10 : 8}
                            sizes="(max-width: 768px) 80vw, 480px"
                            backLights={lights}
                            owner={giver.id}
                            shine={faceUp}
                          />
                          {/* Gommette « Nouvelle ! » */}
                          <AnimatePresence>
                            {faceUp && phase === "reveal" && isNew && (
                              <motion.span
                                key={`new-${k}`}
                                className="sticker pointer-events-none absolute -top-7 -right-7 z-30 text-base"
                                initial={{
                                  opacity: 0,
                                  scale: 1.25,
                                  y: -14,
                                  rotate: 22,
                                }}
                                animate={{
                                  opacity: 1,
                                  scale: 1,
                                  y: 0,
                                  rotate: 9,
                                }}
                                exit={{ opacity: 0, scale: 0.9 }}
                                transition={{
                                  delay: 0.5,
                                  type: "spring",
                                  stiffness: 380,
                                  damping: 20,
                                }}
                              >
                                Nouvelle&nbsp;!
                              </motion.span>
                            )}
                          </AnimatePresence>
                        </motion.div>
                      ) : (
                        <TcgCard
                          card={card}
                          faceDown
                          owner={giver.id}
                          tilt={false}
                          eager={depth < 3}
                          sizes="(max-width: 768px) 80vw, 480px"
                        />
                      )}
                    </motion.div>
                  </motion.div>
                );
              })}
            </div>

            {/* Avant l'habitant : un mot scotché sur la carte fait
                retourner tout le monde. */}
            <AnimatePresence>
              {gate && (
                <LookAwayNote
                  key="look-away"
                  giverName={giver.name}
                  onClear={() => setCleared(true)}
                />
              )}
            </AnimatePresence>

            {(phase === "sealed" || phase === "opening") && (
              <div className="pack-wrap absolute inset-0 z-30">
                <BoosterPack
                  ref={packRef}
                  giverName={giver.name}
                  look={lookFor(giver.id)}
                  onTorn={onTorn}
                />
              </div>
            )}
          </motion.div>

          {/* Étiquette du cadeau */}
          <AnimatePresence>
            {phase === "final" && legend && (
              <GiftTag
                giver={giver}
                receiver={receiver}
                accepted={accepted}
                onAccept={accept}
              />
            )}
          </AnimatePresence>
        </motion.main>

        {/* Sous la carte : nom + rareté, ou indice */}
        <div
          className={`flex flex-col items-center justify-center px-4 text-center ${
            phase === "final" ? "h-0" : "h-(--bar)"
          }`}
          // Le booster fermé dépasse un peu sous la carte : l'indice descend
          // d'autant, et la rangée d'emplacements (vide) rétrécit d'autant.
          style={phase === "sealed" ? { marginTop: "3rem" } : undefined}
        >
          <AnimatePresence mode="wait">
            {showCaption ? (
              <motion.div
                key={`caption-${current}`}
                className="plaque flex flex-col items-center gap-2 px-6 pt-2.5 pb-3"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ delay: 0.25, duration: 0.4 }}
              >
                <p className="font-display text-3xl leading-none font-bold">
                  {top.name}
                </p>
                {top.kind === "card" && top.category && (
                  <span className="rtag" data-scene={sceneOf(top)}>
                    {top.category}
                  </span>
                )}
              </motion.div>
            ) : hint ? (
              <motion.p
                key={hint}
                className={`plaque px-5 pt-2 pb-2.5 text-lg ${
                  awaitingLegend ? "text-ink-red" : "text-ink-soft"
                }`}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.4 }}
              >
                {hint}
              </motion.p>
            ) : null}
          </AnimatePresence>
        </div>

        {/* Emplacements où se rangent les cartes */}
        <footer
          className="flex w-full items-center justify-center gap-2 pb-4 sm:gap-3"
          style={{
            height:
              phase === "sealed" ? "calc(var(--tray) - 3rem)" : "var(--tray)",
          }}
        >
          {phase !== "sealed" &&
            phase !== "opening" &&
            cards.slice(0, LAST).map((card, k) => (
              <motion.div
                key={card.id + String(k)}
                className="relative aspect-[63/88] w-[min(4.4rem,var(--slot))] rounded-[7%] border-[1.5px] border-dashed border-snow/45 bg-snow/10 hover:z-50 sm:w-[min(5.2rem,var(--slot))]"
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  delay: 0.1 + k * 0.06,
                  duration: 0.5,
                  ease: EASE_OUT,
                }}
              >
                {isStored(k) && (
                  <motion.div
                    layoutId={`card-${k}`}
                    className="absolute inset-0"
                    style={{ zIndex: 2 }}
                    transition={SPRING}
                  >
                    <motion.div
                      whileHover={{ y: -70, scale: 2.2, zIndex: 50 }}
                      transition={{
                        type: "spring",
                        stiffness: 260,
                        damping: 22,
                      }}
                      className="relative"
                    >
                      <TcgCard
                        card={card}
                        tilt={false}
                        owner={giver.id}
                        sizes="240px"
                      />
                    </motion.div>
                  </motion.div>
                )}
              </motion.div>
            ))}
        </footer>
      </div>
    </LayoutGroup>
  );
}

/** Un mot scotché sur la dernière carte : les autres regardent ailleurs. */
function LookAwayNote({
  giverName,
  onClear,
}: {
  giverName: string;
  onClear: () => void;
}) {
  return (
    <div className="pointer-events-none absolute inset-0 z-40 grid place-items-center">
      <motion.section
        className="sheet pointer-events-auto w-[min(88vw,22rem)] px-6 pt-7 pb-6 text-center"
        initial={{ opacity: 0, y: -36, rotate: -9, scale: 1.05 }}
        animate={{ opacity: 1, y: 0, rotate: -2.5, scale: 1 }}
        // On décolle le mot : il part en haut à droite.
        exit={{
          opacity: 0,
          y: -140,
          x: 70,
          rotate: 16,
          transition: { duration: 0.45, ease: [0.7, 0, 0.84, 0] },
        }}
        transition={{
          delay: 0.35,
          type: "spring",
          stiffness: 200,
          damping: 17,
        }}
      >
        {/* Deux bouts de scotch */}
        <span
          className="tape -top-3 left-5 -rotate-[8deg]"
          aria-hidden="true"
        />
        <span
          className="tape -top-3 right-5 rotate-[7deg]"
          aria-hidden="true"
        />

        <p className="kicker text-ink-faint">Dernière carte</p>
        <h2 className="mt-1 font-display text-[2.6rem] leading-[0.95] text-ink-red">
          Retournez-vous&nbsp;!
        </h2>
        <p className="mt-3 leading-snug text-ink-soft">
          <span className="block">
            Cette carte ne regarde {queBefore(giverName)}
            <b className="font-hand text-[1.35em] leading-none text-ink">
              {giverName}
            </b>
            .
          </span>
          <span className="block">Les autres, on regarde ailleurs&nbsp;!</span>
        </p>

        <div className="mt-5">
          <HoldButton
            duration={GAME.confirmHoldMs}
            hint="Maintiens"
            onComplete={onClear}
            className="w-full"
          >
            Personne ne regarde
          </HoldButton>
        </div>
      </motion.section>
    </div>
  );
}

/** L'étiquette du cadeau : de qui, pour qui. */
function GiftTag({
  giver,
  receiver,
  accepted,
  onAccept,
}: {
  giver: Participant;
  receiver: Participant;
  accepted: boolean;
  onAccept: () => void;
}) {
  const ref = useRef<HTMLElement>(null);

  // Sur petit écran, l'étiquette arrive sous la carte : on l'amène à l'écran.
  useEffect(() => {
    if (window.matchMedia("(min-width: 1024px)").matches) return;
    const t = setTimeout(
      () =>
        ref.current?.scrollIntoView({ behavior: "smooth", block: "center" }),
      900,
    );
    return () => clearTimeout(t);
  }, []);

  return (
    <motion.section
      ref={ref}
      className="gifttag mt-16 w-[min(92vw,27rem)] shrink-0 px-8 pt-14 pb-7 sm:px-10 lg:mt-10"
      style={{ transformOrigin: "50% -1.5rem" }}
      initial={{ opacity: 0, y: -80, rotate: 16 }}
      animate={{ opacity: 1, y: 0, rotate: -2 }}
      transition={{
        opacity: { delay: 0.3, duration: 0.3 },
        y: { delay: 0.3, type: "spring", stiffness: 120, damping: 16 },
        rotate: { delay: 0.3, type: "spring", stiffness: 60, damping: 6 },
      }}
    >
      <svg viewBox="0 0 48 96" className="gifttag__twine" aria-hidden="true">
        <g fill="none" strokeWidth="3" strokeLinecap="round">
          <path d="M24 94 C 20 60, 12 30, 14 0" stroke="#f5e6cf" />
          <path
            d="M24 94 C 20 60, 12 30, 14 0"
            stroke="#c23b2e"
            strokeDasharray="5 5"
          />
          <path d="M24 94 C 28 60, 36 30, 34 0" stroke="#f5e6cf" />
          <path
            d="M24 94 C 28 60, 36 30, 34 0"
            stroke="#c23b2e"
            strokeDasharray="5 5"
            strokeDashoffset="5"
          />
        </g>
      </svg>
      <span className="gifttag__hole" />

      <div className="flex items-baseline gap-3 border-b-[1.5px] border-dashed border-ink/25 pb-3">
        <span className="font-display text-3xl text-ink-red">De</span>
        <span className="truncate font-hand text-3xl leading-none">
          {giver.name}
        </span>
      </div>

      <p className="mt-3 font-display text-3xl text-ink-red">Pour</p>
      <div className="relative mt-1 w-fit max-w-full pb-2">
        <p className="font-hand text-[clamp(2.8rem,min(10vw,9vh),5.2rem)] leading-none font-bold break-words">
          {receiver.name}
        </p>
        <svg
          viewBox="0 0 300 24"
          preserveAspectRatio="none"
          className="pointer-events-none absolute -bottom-1 left-0 h-4 w-full"
          aria-hidden="true"
        >
          <motion.path
            d="M4 16 C 80 6, 200 4, 296 12"
            fill="none"
            stroke="var(--color-ink-red)"
            strokeWidth="3.4"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ delay: 1.2, duration: 0.7, ease: "easeInOut" }}
          />
        </svg>
      </div>

      <p className="mt-4 leading-relaxed text-ink-soft">
        C'est toi qui offres un cadeau à{" "}
        <b className="text-ink">{receiver.name}</b>. Chut… personne ne doit le
        savoir avant le jour J.
      </p>
      <p className="mt-2 -rotate-2 text-right font-hand text-2xl text-ink-blue">
        Le Père Noël
      </p>

      <div className="mt-4">
        <HoldButton
          duration={GAME.confirmHoldMs}
          hint="Maintiens"
          onComplete={onAccept}
        >
          J'ai retenu · Retour au village
        </HoldButton>
      </div>

      {accepted && (
        <motion.span
          className="sticker pointer-events-none absolute right-4 bottom-24 text-2xl"
          data-tone="green"
          initial={{ opacity: 0, scale: 1.9, rotate: -26 }}
          animate={{ opacity: 1, scale: 1, rotate: -9 }}
          transition={{ type: "spring", stiffness: 520, damping: 22 }}
        >
          Promis&nbsp;!
        </motion.span>
      )}
    </motion.section>
  );
}
