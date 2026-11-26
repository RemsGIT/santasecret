"use client";

import { motion } from "motion/react";
import type { Participant } from "@/lib/participants";
import { HouseArt, type HouseLook } from "../village/House";

/** On frappe à la porte : confirmation avant d'ouvrir sa pochette. */
export function ConfirmName({
  participant,
  look,
  resuming,
  onCancel,
  onConfirm,
}: {
  participant: Participant;
  look?: HouseLook;
  resuming: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.25 } }}
      onKeyDown={(e) => e.key === "Escape" && onCancel()}
    >
      <motion.button
        type="button"
        aria-label="Annuler"
        className="absolute inset-0 cursor-default bg-night-950/75"
        onClick={onCancel}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
      />
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label={`Confirmation : ${participant.name}`}
        className="sheet relative w-[min(94vw,31rem)] px-6 pt-7 pb-7 text-center sm:px-10"
        initial={{ opacity: 0, y: 60, rotateX: -30 }}
        animate={{ opacity: 1, y: 0, rotateX: 0 }}
        exit={{ opacity: 0, y: 30 }}
        transition={{ type: "spring", stiffness: 200, damping: 22 }}
      >
        {look && (
          <HouseArt
            look={look}
            lit={resuming ? 1 : 0}
            base={false}
            className="mx-auto -mt-24 mb-2 w-28"
          />
        )}
        <p className="kicker text-ink-soft">
          {resuming ? "Ta pochette t'attend toujours" : "Toc, toc, toc…"}
        </p>
        <h2 className="mt-3 font-display text-5xl leading-[0.95] font-bold sm:text-6xl">
          C'est bien toi,
          <br />
          <span className="text-ink-red">{participant.name}</span>&nbsp;?
        </h2>

        <ul className="mx-auto mt-6 w-fit space-y-2 text-left">
          {[
            "Personne d'autre ne regarde l'écran.",
            "Je garderai le secret jusqu'au jour J.",
          ].map((line) => (
            <li key={line} className="flex items-center gap-3">
              <span
                aria-hidden="true"
                className="grid size-6 shrink-0 place-items-center rounded-full bg-ink-green font-hand text-base leading-none font-bold text-paper"
              >
                ✓
              </span>
              {line}
            </li>
          ))}
        </ul>

        <div className="mt-8 flex flex-col-reverse gap-3 sm:flex-row sm:justify-center">
          <button type="button" className="btn-ink" onClick={onCancel}>
            Non, pas moi
          </button>
          <button
            type="button"
            className="btn-primary"
            // biome-ignore lint/a11y/noAutofocus: action principale de la modale
            autoFocus
            onClick={onConfirm}
          >
            {resuming ? "Reprendre ma pochette" : "Oui, j'entre"}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
