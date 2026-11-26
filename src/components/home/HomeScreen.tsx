"use client";

import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { GAME } from "@/config/game";
import { PARTICIPANTS } from "@/config/participants";
import { openAdmin } from "@/lib/admin";
import { setMood } from "@/lib/ambiance";
import {
  ensureGame,
  isConfigOutdated,
  type ParticipantStatus,
  participantStatus,
  startBooster,
  useGameState,
} from "@/lib/game-store";
import type { Participant } from "@/lib/participants";
import { sfx } from "@/lib/sfx";
import { coverVeil, revealVeil } from "@/lib/veil";
import { Garland } from "../village/Garland";
import { HOUSE_LOOKS, House } from "../village/House";
import { ConfirmName } from "./ConfirmName";

const STATUS_LABEL: Record<ParticipantStatus, string> = {
  pending: "À ouvrir",
  opening: "Entamée",
  opened: "Illuminée",
};

/** Largeur totale de la rue, en unités de dessin (maisons + espaces). */
const STREET_UNITS = {
  "--units": PARTICIPANTS.reduce(
    (sum, _, i) =>
      sum + (HOUSE_LOOKS[i % HOUSE_LOOKS.length]?.width ?? 120) + 8,
    20,
  ),
} as React.CSSProperties;

/** Chaque planche est plantée un peu de travers. */
const TILTS = [-3, 2.4, -1.6, 3.2, -2.4, 1.8, -3.4, 1.2, 2.8, -2];

export function HomeScreen() {
  const router = useRouter();
  const state = useGameState();
  const ready = state !== undefined;
  const [drawError, setDrawError] = useState<string | null>(null);
  const [selected, setSelected] = useState<Participant | null>(null);
  const [resuming, setResuming] = useState(false);
  const [denied, setDenied] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const launching = useRef(false);

  // Premier passage : on effectue le tirage.
  useEffect(() => {
    if (state === null) setDrawError(ensureGame().error);
  }, [state]);

  // À chaque affichage de l'accueil (y compris au retour d'une pochette).
  useEffect(() => {
    setMood("calm");
    revealVeil();
  }, []);

  // Activity garde la page en mémoire : on ferme la confirmation en partant.
  useLayoutEffect(() => {
    return () => {
      setSelected(null);
      launching.current = false;
    };
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3600);
    return () => clearTimeout(t);
  }, [toast]);

  const outdated = state ? isConfigOutdated(state) : false;
  const openedCount = PARTICIPANTS.filter(
    (p) => participantStatus(state, p.id) === "opened",
  ).length;
  const everyoneDone = ready && openedCount === PARTICIPANTS.length;

  const pick = (p: Participant) => {
    if (!state || outdated || launching.current) return;
    if (participantStatus(state, p.id) === "opened") {
      sfx.denied();
      setDenied(p.id);
      setTimeout(() => setDenied(null), 450);
      setToast(
        `${p.name} a déjà ouvert sa pochette. L'organisateur peut lui rappeler à qui offrir son cadeau.`,
      );
      return;
    }
    sfx.key();
    setResuming(participantStatus(state, p.id) === "opening");
    setSelected(p);
  };

  const confirm = async () => {
    if (!selected || launching.current) return;
    launching.current = true;
    const booster = startBooster(selected.id);
    if (!booster) {
      launching.current = false;
      setToast("Impossible de préparer cette pochette. Réinitialise le jeu.");
      return;
    }
    sfx.key();
    router.prefetch(`/booster/${selected.id}`);
    await coverVeil();
    router.push(`/booster/${selected.id}`);
  };

  return (
    <main className="relative mx-auto flex min-h-dvh max-w-6xl flex-col items-center overflow-y-clip px-4 pt-[clamp(3rem,8vh,6.5rem)] pb-[clamp(1rem,4vh,4rem)]">
      <Garland />
      <Title />

      {drawError && (
        <Notice>
          <strong className="font-bold">Tirage impossible :</strong> {drawError}
          <br />
          <span className="text-ink-soft">
            Ajuste les exclusions dans <code>src/config/participants.ts</code>.
          </span>
        </Notice>
      )}
      {outdated && (
        <Notice>
          La liste des participants a changé depuis le tirage.{" "}
          <button
            type="button"
            className="font-bold underline underline-offset-4"
            onClick={openAdmin}
          >
            Ouvrir la mairie pour réinitialiser
          </button>
        </Notice>
      )}

      <motion.div
        className="mt-[clamp(1rem,3.5vh,2.5rem)] flex w-full max-w-3xl items-center gap-4 text-snow-dim"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.6, duration: 0.8 }}
      >
        <span className="h-px flex-1 bg-snow/25" />
        <span className="kicker cutout">Choisis ta maison</span>
        <span className="h-px flex-1 bg-snow/25" />
      </motion.div>

      <div className="street-wrap mt-1" style={STREET_UNITS}>
        <ul className="street">
          {ready &&
            PARTICIPANTS.map((p, i) => {
              const status = participantStatus(state, p.id);
              const look = HOUSE_LOOKS[i % HOUSE_LOOKS.length];
              if (!look) return null;
              return (
                <motion.li
                  key={p.id}
                  style={{ transformOrigin: "50% 100%" }}
                  initial={{ opacity: 0, rotateX: -82, y: 20 }}
                  animate={{ opacity: 1, rotateX: 0, y: 0 }}
                  transition={{
                    opacity: { delay: 0.5 + i * 0.09, duration: 0.25 },
                    rotateX: {
                      delay: 0.5 + i * 0.09,
                      type: "spring",
                      stiffness: 160,
                      damping: 14,
                    },
                    y: { delay: 0.5 + i * 0.09, duration: 0.5 },
                  }}
                >
                  <House
                    look={look}
                    name={p.name}
                    status={status}
                    statusLabel={STATUS_LABEL[status]}
                    tilt={TILTS[i % TILTS.length] ?? 0}
                    denied={denied === p.id}
                    onPick={() => pick(p)}
                  />
                </motion.li>
              );
            })}
        </ul>
      </div>

      <AnimatePresence>
        {selected && (
          <ConfirmName
            key={selected.id}
            participant={selected}
            look={
              HOUSE_LOOKS[
                PARTICIPANTS.findIndex((p) => p.id === selected.id) %
                  HOUSE_LOOKS.length
              ]
            }
            resuming={resuming}
            onCancel={() => !launching.current && setSelected(null)}
            onConfirm={confirm}
          />
        )}
      </AnimatePresence>

      {ready && (
        <motion.footer
          className="relative z-10 mt-[clamp(1rem,3vh,2.5rem)] flex flex-col items-center gap-3 text-center"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.4, duration: 0.8 }}
        >
          <div className="flex items-center gap-1.5" aria-hidden="true">
            {PARTICIPANTS.map((p) => {
              const done = participantStatus(state, p.id) === "opened";
              return (
                <span
                  key={p.id}
                  className={`size-3.5 rounded-[3px] border-[1.5px] transition-colors duration-700 ${
                    done
                      ? "border-[#e2a83c] bg-lamp shadow-[0_0_10px_rgb(255_200_90/0.8)]"
                      : "border-ink/25 bg-night-800/80"
                  }`}
                />
              );
            })}
          </div>
          <p className="kicker text-ink-soft">
            {openedCount} / {PARTICIPANTS.length} maisons illuminées
          </p>
          {everyoneDone && (
            <Link
              href="/collection"
              className="btn-ink mt-1"
              onClick={() => sfx.key()}
            >
              Voir la vitrine des cartes →
            </Link>
          )}
        </motion.footer>
      )}

      <AnimatePresence>
        {toast && (
          <motion.p
            role="status"
            className="sheet fixed bottom-20 left-1/2 z-40 w-[min(92vw,30rem)] -translate-x-1/2 px-5 py-3 text-center"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
          >
            {toast}
          </motion.p>
        )}
      </AnimatePresence>
    </main>
  );
}

/** Le titre en lettres découpées. Un appui de 3 s ouvre la mairie. */
function Title() {
  const holdTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const startHold = () => {
    holdTimer.current = setTimeout(() => openAdmin(), 3000);
  };
  const endHold = () => {
    if (holdTimer.current) clearTimeout(holdTimer.current);
  };

  return (
    <header className="flex flex-col items-center text-center select-none">
      <motion.p
        className="kicker cutout text-snow-dim"
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2, duration: 0.6 }}
      >
        Secret Santa · {GAME.edition}
      </motion.p>
      <h1
        className="mt-2 touch-none"
        onPointerDown={startHold}
        onPointerUp={endHold}
        onPointerLeave={endHold}
        onPointerCancel={endHold}
        onContextMenu={(e) => e.preventDefault()}
      >
        <motion.span
          className="cutout block font-display text-[clamp(3.4rem,min(11vw,12.5vh),8rem)] leading-[0.86] font-bold text-snow"
          initial={{ opacity: 0, y: 40, rotateX: -60 }}
          animate={{ opacity: 1, y: 0, rotateX: 0 }}
          transition={{ type: "spring", stiffness: 110, damping: 15 }}
        >
          {GAME.title}
        </motion.span>
        <motion.span
          className="cutout block font-display text-[clamp(2.2rem,min(6.6vw,7.4vh),4.6rem)] leading-none font-bold text-lamp"
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            delay: 0.25,
            type: "spring",
            stiffness: 110,
            damping: 15,
          }}
        >
          {GAME.titleAccent}
        </motion.span>
      </h1>
      <motion.p
        className="cutout mt-[clamp(0.5rem,1.6vh,1rem)] max-w-xl text-[clamp(1rem,2.3vh,1.125rem)] leading-relaxed text-snow-dim"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.5, duration: 0.8 }}
      >
        Chaque maison est celle d'un habitant. Choisis la tienne, ouvre ta
        pochette de cartes : la dernière te dira à qui tu offres ton cadeau.
      </motion.p>
    </header>
  );
}

function Notice({ children }: { children: React.ReactNode }) {
  return (
    <p className="sheet mt-10 max-w-xl p-4 text-center leading-relaxed">
      {children}
    </p>
  );
}
