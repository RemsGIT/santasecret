"use client";

import { useEffect, useState } from "react";
import { setMuted, sfx, unlockAudio, useMuted } from "@/lib/sfx";

function SoundIcon({ muted }: { muted: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path
        d="M4 9.5h3.2L12 5.5v13l-4.8-4H4z"
        fill="currentColor"
        fillOpacity="0.15"
      />
      {muted ? (
        <path d="M16 9.5l5 5M21 9.5l-5 5" />
      ) : (
        <>
          <path d="M15.5 9a4.2 4.2 0 0 1 0 6" />
          <path d="M18 6.5a7.8 7.8 0 0 1 0 11" />
        </>
      )}
    </svg>
  );
}

function FullscreenIcon({ active }: { active: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {active ? (
        <path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" />
      ) : (
        <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
      )}
    </svg>
  );
}

const BUTTON =
  "sheet grid size-10 place-items-center text-ink-soft transition hover:-translate-y-0.5 hover:text-ink active:translate-y-0.5";

/** Son et plein écran (« mode soirée »), en bas à droite. */
export function CornerControls() {
  const muted = useMuted();
  const [fullscreen, setFullscreen] = useState(false);

  useEffect(() => {
    const unlock = () => unlockAudio();
    const onFs = () => setFullscreen(Boolean(document.fullscreenElement));
    window.addEventListener("pointerdown", unlock, { once: true });
    document.addEventListener("fullscreenchange", onFs);
    return () => {
      window.removeEventListener("pointerdown", unlock);
      document.removeEventListener("fullscreenchange", onFs);
    };
  }, []);

  return (
    <div className="fixed right-4 bottom-4 z-[70] flex gap-2 sm:right-6 sm:bottom-6">
      <button
        type="button"
        className={BUTTON}
        onClick={() => {
          setMuted(!muted);
          if (muted) setTimeout(() => sfx.key(), 30);
        }}
        aria-label={muted ? "Activer le son" : "Couper le son"}
        title={muted ? "Activer le son" : "Couper le son"}
      >
        <SoundIcon muted={muted} />
      </button>
      <button
        type="button"
        className={BUTTON}
        onClick={() => {
          if (document.fullscreenElement) void document.exitFullscreen();
          else void document.documentElement.requestFullscreen?.();
        }}
        aria-label={
          fullscreen ? "Quitter le plein écran" : "Mode soirée (plein écran)"
        }
        title={
          fullscreen ? "Quitter le plein écran" : "Mode soirée (plein écran)"
        }
      >
        <FullscreenIcon active={fullscreen} />
      </button>
    </div>
  );
}
