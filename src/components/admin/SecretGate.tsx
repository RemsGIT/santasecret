"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { GAME } from "@/config/game";
import { ADMIN_EVENT, KONAMI } from "@/lib/admin";
import { sfx } from "@/lib/sfx";
import { AdminPanel } from "./AdminPanel";
import { LegendRecall } from "./LegendRecall";

/**
 * Accès organisateur : Konami code (↑↑↓↓←→←→BA) ou appui long sur le titre,
 * puis code secret.
 */
export function SecretGate() {
  const [open, setOpen] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  const [recall, setRecall] = useState<string | null>(null);

  useEffect(() => {
    let index = 0;
    const onKey = (e: KeyboardEvent) => {
      const target = e.target instanceof Element ? e.target : null;
      if (target?.closest("input, textarea, select, [contenteditable]")) return;
      const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (key === KONAMI[index]) {
        index++;
        if (index === KONAMI.length) {
          index = 0;
          setOpen(true);
          sfx.key();
        }
      } else {
        index = key === KONAMI[0] ? 1 : 0;
      }
    };
    const onOpen = () => {
      setOpen(true);
      sfx.key();
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener(ADMIN_EVENT, onOpen);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener(ADMIN_EVENT, onOpen);
    };
  }, []);

  const close = () => {
    setOpen(false);
    setUnlocked(false);
  };

  return (
    <>
      <AnimatePresence>
        {open && (
          <motion.div
            key="admin"
            role="dialog"
            aria-modal="true"
            aria-label="Mairie du village (organisateur)"
            className="fixed inset-0 z-[100] grid place-items-center overflow-y-auto p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            onKeyDown={(e) => e.key === "Escape" && close()}
          >
            <button
              type="button"
              aria-label="Fermer"
              className="absolute inset-0 cursor-default bg-night-950/80"
              onClick={close}
            />
            <motion.div
              className="sheet relative w-full max-w-lg p-6 sm:p-8"
              initial={{ y: 50, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 20, opacity: 0 }}
              transition={{ type: "spring", stiffness: 260, damping: 26 }}
            >
              {unlocked ? (
                <AdminPanel
                  onClose={close}
                  onRecall={(id) => {
                    close();
                    setRecall(id);
                  }}
                />
              ) : (
                <PinPad onUnlock={() => setUnlocked(true)} onClose={close} />
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {recall && (
          <LegendRecall
            key={recall}
            giverId={recall}
            onClose={() => setRecall(null)}
          />
        )}
      </AnimatePresence>
    </>
  );
}

function PinPad({
  onUnlock,
  onClose,
}: {
  onUnlock: () => void;
  onClose: () => void;
}) {
  const [value, setValue] = useState("");
  const [error, setError] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const length = GAME.adminCode.length;

  useEffect(() => {
    const t = setTimeout(() => input.current?.focus(), 80);
    return () => clearTimeout(t);
  }, []);

  const onChange = (next: string) => {
    const clean = next.slice(0, length);
    setValue(clean);
    setError(false);
    if (clean.length === length) {
      if (clean === GAME.adminCode) {
        sfx.knock();
        onUnlock();
      } else {
        sfx.denied();
        setError(true);
        setTimeout(() => setValue(""), 380);
      }
    }
  };

  return (
    <div className="flex flex-col items-center text-center">
      <p className="kicker text-ink-red">Réservé à l'organisateur</p>
      <h2 className="mt-2 font-display text-6xl leading-[0.9] font-bold">
        La mairie
      </h2>
      <p className="mt-3 text-ink-soft">
        Tape le code de l'organisateur, un chiffre par case.
      </p>

      <label
        className={`relative mt-7 flex gap-3 ${error ? "animate-shake" : ""}`}
        aria-label="Code secret"
      >
        {Array.from({ length }, (_, i) => (
          <span
            // biome-ignore lint/suspicious/noArrayIndexKey: cases fixes du code
            key={i}
            className={`grid size-14 place-items-center rounded-lg border-2 text-3xl font-bold transition ${
              error
                ? "border-ink-red bg-ink-red/10 text-ink-red"
                : i < value.length
                  ? "border-ink-green bg-ink-green/10 text-ink-green"
                  : i === value.length
                    ? "border-ink/60 bg-paper-light"
                    : "border-ink/20 bg-paper-light/60"
            }`}
          >
            {i < value.length ? "❄" : ""}
          </span>
        ))}
        <input
          ref={input}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          inputMode="numeric"
          autoComplete="off"
          type="password"
          className="absolute inset-0 opacity-0"
          maxLength={length}
        />
      </label>

      <button type="button" onClick={onClose} className="btn-ink mt-8">
        Retour
      </button>
    </div>
  );
}
