"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { getParticipant } from "@/config/participants";
import { setMood } from "@/lib/ambiance";
import { getGameState, markDone, useGameState } from "@/lib/game-store";
import { coverVeil, revealVeil } from "@/lib/veil";
import { BoosterStage } from "./BoosterStage";

export function BoosterScreen({ giverId }: { giverId: string }) {
  const router = useRouter();
  const state = useGameState();
  const ready = state !== undefined;
  const leaving = useRef(false);

  const giver = getParticipant(giverId);
  const booster = state?.boosters[giverId];
  const receiverId = state?.assignments[giverId];
  const receiver = receiverId ? getParticipant(receiverId) : undefined;

  // À chaque affichage : on lève le voile, et on renvoie à l'accueil si
  // cette pochette n'existe pas ou a déjà été validée.
  useEffect(() => {
    if (!ready) return;
    leaving.current = false;
    setMood("focus");
    revealVeil();
    const current = getGameState()?.boosters[giverId];
    if (!current || current.status === "done") router.replace("/");
  }, [ready, giverId, router]);

  const leave = async () => {
    if (leaving.current) return;
    leaving.current = true;
    await coverVeil();
    markDone(giverId);
    setMood("calm");
    router.push("/");
  };

  if (!ready || !giver || !booster || !receiver) {
    return <div className="min-h-dvh" />;
  }
  if (booster.status === "done" && !leaving.current) {
    return <div className="min-h-dvh" />;
  }

  return (
    <BoosterStage
      key={booster.startedAt}
      giver={giver}
      receiver={receiver}
      booster={booster}
      onLeave={leave}
    />
  );
}
