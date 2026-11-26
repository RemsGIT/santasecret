"use client";

import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useEffect, useEffectEvent, useState } from "react";
import { GAME } from "@/config/game";
import { PARTICIPANTS } from "@/config/participants";
import { setMood } from "@/lib/ambiance";
import { CATALOG, getCard, legendIdFor } from "@/lib/catalog";
import { pulledCounts, useGameState } from "@/lib/game-store";
import { KIND_META } from "@/lib/kinds";
import type { Card } from "@/lib/schema";
import { sfx } from "@/lib/sfx";
import { revealVeil } from "@/lib/veil";
import { TcgCard } from "../card/TcgCard";

const LEGENDS: Card[] = PARTICIPANTS.map((p) =>
  getCard(legendIdFor(p.id)),
).filter(Boolean) as Card[];
const REGULAR = CATALOG.filter((c) => c.kind === "card");
const ALL = [...REGULAR, ...LEGENDS];

/** Les cartes sont posées dans la vitrine, chacune un peu de travers. */
const TILTS = [-1.6, 1.1, -0.6, 1.8, -1.2, 0.7, -2, 1.4, -0.9, 2.2];

export function CollectionView() {
  const state = useGameState();
  const pulled = pulledCounts(state);
  const [open, setOpen] = useState<number | null>(null);
  const [showBack, setShowBack] = useState(false);

  useEffect(() => {
    setMood("calm");
    revealVeil();
  }, []);

  const openCard = open !== null ? ALL[open] : undefined;

  const go = (delta: number) => {
    if (open === null) return;
    setShowBack(false);
    setOpen((open + delta + ALL.length) % ALL.length);
    sfx.slide();
  };

  const onKey = useEffectEvent((e: KeyboardEvent) => {
    if (open === null) return;
    if (e.key === "Escape") setOpen(null);
    if (e.key === "ArrowRight") go(1);
    if (e.key === "ArrowLeft") go(-1);
    if (e.key === " ") {
      e.preventDefault();
      setShowBack((b) => !b);
      sfx.flip();
    }
  });
  useEffect(() => {
    const handler = (e: KeyboardEvent) => onKey(e);
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  const tile = (card: Card, index: number) => {
    const times = pulled.get(card.id) ?? 0;
    const tilt = TILTS[index % TILTS.length] ?? 0;
    return (
      <motion.li
        key={card.id}
        layout
        initial={{ opacity: 0, y: 30, rotate: tilt * 3 }}
        whileInView={{ opacity: 1, y: 0, rotate: tilt }}
        viewport={{ once: true, margin: "-40px" }}
        transition={{
          duration: 0.7,
          delay: (index % 5) * 0.06,
          ease: [0.16, 1, 0.3, 1],
        }}
        className="relative"
      >
        <motion.button
          type="button"
          onClick={() => {
            setShowBack(false);
            setOpen(index);
            sfx.key();
          }}
          className="block w-full"
          whileHover={{ y: -6, rotate: -tilt, scale: 1.02 }}
          transition={{ type: "spring", stiffness: 300, damping: 22 }}
          aria-label={`${card.name} · ${KIND_META[card.kind].label}`}
        >
          <TcgCard
            card={card}
            maxTilt={12}
            sizes="(max-width: 640px) 45vw, 260px"
          />
        </motion.button>
        {times > 0 && (
          <span className="sticker pointer-events-none absolute -top-3 -right-3 z-10 rotate-6 text-xs">
            Tirée ×{times}
          </span>
        )}
      </motion.li>
    );
  };

  return (
    <main className="mx-auto max-w-7xl px-4 pt-10 pb-40 sm:px-8 sm:pt-14">
      <nav>
        <Link href="/" className="btn-ghost">
          ← Retour au village
        </Link>
      </nav>

      <motion.header
        className="mx-auto mt-8 flex flex-col items-center text-center"
        initial={{ opacity: 0, y: -30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: "spring", stiffness: 90, damping: 16 }}
      >
        <p className="kicker cutout text-snow-dim">
          {GAME.title} {GAME.titleAccent} · {GAME.edition}
        </p>
        <h1 className="cutout mt-2 font-display text-[clamp(3.6rem,11vw,7rem)] leading-[0.9] font-bold text-snow">
          La vitrine
        </h1>
        <p className="cutout mt-3 text-lg text-snow-dim">
          {REGULAR.length} cartes et {LEGENDS.length} habitants, une seule
          soirée.
        </p>
      </motion.header>

      {REGULAR.length > 0 && (
        <ul className="mt-12 grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {REGULAR.map((c, i) => tile(c, i))}
        </ul>
      )}

      {LEGENDS.length > 0 && (
        <section className="mt-24">
          <div className="flex items-center gap-4 text-snow-dim">
            <span className="h-px flex-1 bg-snow/25" />
            <h2 className="cutout font-display text-5xl font-bold text-snow sm:text-6xl">
              Les habitants
            </h2>
            <span className="h-px flex-1 bg-snow/25" />
          </div>
          <p className="cutout mt-2 text-center text-snow-dim">
            Une carte par habitant, révélée à celui ou celle qui lui offre un
            cadeau.
          </p>
          <ul className="mt-12 grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {LEGENDS.map((c, i) => tile(c, REGULAR.length + i))}
          </ul>
        </section>
      )}

      <AnimatePresence>
        {openCard && (
          <motion.div
            className="fixed inset-0 z-50 flex items-center justify-center gap-4 p-4 sm:gap-10"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            role="dialog"
            aria-modal="true"
            aria-label={openCard.name}
          >
            <button
              type="button"
              aria-label="Fermer"
              className="absolute inset-0 cursor-default bg-night-950/85"
              onClick={() => setOpen(null)}
            />
            <button
              type="button"
              onClick={() => go(-1)}
              className="btn-ghost relative z-10 hidden size-12 p-0 sm:inline-flex"
              aria-label="Carte précédente"
            >
              ←
            </button>
            <div className="relative z-10 flex flex-col items-center gap-6">
              <motion.div
                key={openCard.id}
                className="w-[min(82vw,calc((100dvh-180px)*0.716),28rem)]"
                initial={{ scale: 0.88, opacity: 0, y: 30, rotate: 3 }}
                animate={{ scale: 1, opacity: 1, y: 0, rotate: 0 }}
                transition={{ type: "spring", stiffness: 220, damping: 24 }}
              >
                <TcgCard
                  card={openCard}
                  faceDown={showBack}
                  maxTilt={14}
                  shine={!showBack}
                  eager
                />
              </motion.div>
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  className="btn-ghost"
                  onClick={() => {
                    setShowBack((b) => !b);
                    sfx.flip();
                  }}
                >
                  {showBack ? "Voir le recto" : "Retourner"}
                </button>
                <span className="text-sm text-snow-dim">
                  {(open ?? 0) + 1} / {ALL.length}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => go(1)}
              className="btn-ghost relative z-10 hidden size-12 p-0 sm:inline-flex"
              aria-label="Carte suivante"
            >
              →
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}
