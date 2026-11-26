"use client";

import { useState } from "react";
import { PARTICIPANTS } from "@/config/participants";
import { burst, centerOf, PALETTES } from "@/lib/fx";
import {
  isConfigOutdated,
  participantStatus,
  resetGame,
  useGameState,
} from "@/lib/game-store";
import { sfx } from "@/lib/sfx";
import { HoldButton } from "../ui/HoldButton";

const STATUS_LABEL = {
  pending: { text: "À venir", className: "bg-paper-deep text-ink-soft" },
  opening: { text: "Entamée", className: "bg-ink-red/12 text-ink-red" },
  opened: { text: "Illuminée", className: "bg-lamp text-ink" },
} as const;

export function AdminPanel({
  onClose,
  onRecall,
}: {
  onClose: () => void;
  onRecall: (giverId: string) => void;
}) {
  const state = useGameState();
  const [message, setMessage] = useState<string | null>(null);
  const outdated = state ? isConfigOutdated(state) : false;
  const opened = PARTICIPANTS.filter(
    (p) => participantStatus(state, p.id) === "opened",
  ).length;

  return (
    <div>
      <header className="flex items-start justify-between gap-4">
        <div>
          <p className="kicker text-ink-red">La mairie</p>
          <h2 className="mt-1 font-display text-5xl leading-none font-bold">
            Registre du village
          </h2>
          <p className="mt-2 text-ink-soft">
            {opened} / {PARTICIPANTS.length} maisons illuminées. Les paires
            restent secrètes.
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Fermer"
          className="grid size-9 shrink-0 place-items-center rounded-lg border-[1.5px] border-ink/25 text-ink-soft transition hover:border-ink hover:text-ink"
        >
          ✕
        </button>
      </header>

      {outdated && (
        <p className="mt-5 rounded-lg bg-ink-red/8 p-3 text-sm">
          La liste des participants a changé depuis le tirage. Réinitialise le
          jeu pour refaire une répartition cohérente.
        </p>
      )}

      <ul className="mt-6 border-y-[1.5px] border-ink/30">
        {PARTICIPANTS.map((p) => {
          const status = participantStatus(state, p.id);
          const label = STATUS_LABEL[status];
          return (
            <li
              key={p.id}
              className="flex items-center justify-between gap-3 border-b border-dashed border-ink/25 px-1 py-2.5 last:border-b-0"
            >
              <span className="font-display text-3xl leading-none">
                {p.name}
              </span>
              <span className="flex items-center gap-3">
                <span
                  className={`kicker rounded-full px-2.5 pt-1 pb-0.5 text-[0.68rem] ${label.className}`}
                >
                  {label.text}
                </span>
                {status === "opened" && (
                  <button
                    type="button"
                    onClick={() => onRecall(p.id)}
                    className="kicker text-[0.7rem] text-ink-soft underline decoration-dashed underline-offset-4 transition hover:text-ink"
                  >
                    Revoir
                  </button>
                )}
              </span>
            </li>
          );
        })}
      </ul>

      <div className="mt-7 flex flex-col items-center gap-2 text-center">
        <HoldButton
          duration={2200}
          tone="danger"
          hint="Maintiens 2 s"
          onComplete={() => {
            const result = resetGame();
            if (result.error) {
              setMessage(result.error);
              sfx.denied();
              return;
            }
            sfx.knock(1.2);
            burst({ ...centerOf(null), colors: PALETTES.festive, count: 90 });
            setMessage(
              "Nouveau tirage effectué. Toutes les pochettes sont à nouveau fermées.",
            );
          }}
        >
          Réinitialiser le tirage
        </HoldButton>
        <p className="text-xs text-ink-soft">
          Éteint toutes les maisons et refait une répartition aléatoire.
        </p>
        {message && (
          <output className="mt-2 block text-sm font-bold text-ink-green">
            {message}
          </output>
        )}
      </div>
    </div>
  );
}
