"use client";

import { motion, useTransform } from "motion/react";
import { useState } from "react";
import { GAME } from "@/config/game";
import { getParticipant } from "@/config/participants";
import { useHold } from "@/hooks/useHold";
import { setMood } from "@/lib/ambiance";
import { getCard } from "@/lib/catalog";
import { burst, centerOf, PALETTES } from "@/lib/fx";
import { getGameState } from "@/lib/game-store";
import { sfx } from "@/lib/sfx";
import { TcgCard } from "../card/TcgCard";
import { HoldRing } from "../ui/HoldRing";

/** Rappel de la carte d'habitant d'un participant, à la demande de l'organisateur. */
export function LegendRecall({
  giverId,
  onClose,
}: {
  giverId: string;
  onClose: () => void;
}) {
  const giver = getParticipant(giverId);
  const booster = getGameState()?.boosters[giverId];
  const receiverId = getGameState()?.assignments[giverId];
  const receiver = receiverId ? getParticipant(receiverId) : undefined;
  const legend = booster?.cardIds.at(-1);
  const card = legend ? getCard(legend) : undefined;
  const [revealed, setRevealed] = useState(false);

  const { progress, handlers } = useHold({
    duration: GAME.recallHoldMs,
    onComplete: () => {
      setRevealed(true);
      setMood("bright");
      sfx.flip();
      sfx.ding();
      burst({
        ...centerOf(null),
        colors: PALETTES.person,
        count: 120,
        speed: [240, 760],
      });
    },
  });
  const shake = useTransform(progress, (p) =>
    p > 0 ? Math.sin(p * 90) * p * 3 : 0,
  );

  const close = () => {
    setMood("calm");
    onClose();
  };

  if (!giver || !card || !receiver) return null;

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label={`Rappel pour ${giver.name}`}
      className="fixed inset-0 z-[95] flex flex-col items-center justify-center gap-[clamp(1rem,3vh,2rem)] bg-night-950/92 p-6"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <div className="text-center">
        <p className="kicker text-snow-dim">Petit rappel pour</p>
        <h2 className="mt-1 font-display text-[clamp(3rem,8vh,4.5rem)] leading-none text-snow">
          {giver.name}
        </h2>
        {!revealed && (
          <p className="mt-3 text-snow-dim">
            Les autres se retournent… puis maintiens la carte.
          </p>
        )}
      </div>

      <motion.div
        className="relative w-[min(70vw,20rem,calc((100dvh-22rem)*0.716))] touch-none select-none"
        style={{ x: shake }}
        {...(revealed ? {} : handlers)}
        tabIndex={revealed ? -1 : 0}
        role="button"
        aria-label="Maintenir pour révéler"
      >
        {!revealed && <HoldRing progress={progress} />}
        <TcgCard
          card={card}
          faceDown={!revealed}
          owner={giverId}
          shine={revealed}
        />
      </motion.div>

      {revealed ? (
        <motion.div
          className="text-center"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
        >
          <p className="kicker text-snow-dim">Tu offres ton cadeau à</p>
          <p className="mt-2 font-hand text-[clamp(3rem,8vh,4.5rem)] leading-none font-bold text-lamp">
            {receiver.name}
          </p>
          <button type="button" onClick={close} className="btn-ghost mt-6">
            J'ai retenu · Fermer
          </button>
        </motion.div>
      ) : (
        <button type="button" onClick={close} className="btn-ghost">
          Annuler
        </button>
      )}
    </motion.div>
  );
}
