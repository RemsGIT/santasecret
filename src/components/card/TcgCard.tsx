"use client";

import { motion, type Transition } from "motion/react";
import { type CSSProperties, type Ref, useRef } from "react";
import { useTilt } from "@/hooks/useTilt";
import { CARD_TOTAL } from "@/lib/catalog";
import { sceneOf } from "@/lib/kinds";
import type { Card } from "@/lib/schema";
import { CardBack, CardFace } from "./CardFace";

const FLIP: Transition = {
  type: "spring",
  stiffness: 140,
  damping: 18,
  mass: 1,
};

/**
 * Carte complète : recto + verso, inclinaison au
 * pointeur et retournement 3D.
 */
export function TcgCard({
  card,
  faceDown = false,
  tilt = true,
  maxTilt = 12,
  backLights = 0,
  owner,
  shine = false,
  className = "",
  style,
  sizes,
  eager,
  flipTransition = FLIP,
  ref: outerRef,
}: {
  /** Sans carte, seul le verso est affiché. */
  card?: Card;
  faceDown?: boolean;
  tilt?: boolean;
  maxTilt?: number;
  /** Fenêtres allumées sur la maison du verso (annonce d'une carte rare). */
  backLights?: number;
  /** Participant qui ouvre le booster : le dos montre sa maison et son nom. */
  owner?: string;
  /** Le reflet balaie la carte tout seul (carte mise en avant). */
  shine?: boolean;
  className?: string;
  style?: CSSProperties;
  sizes?: string;
  eager?: boolean;
  flipTransition?: Transition;
  ref?: Ref<HTMLDivElement>;
}) {
  const local = useRef<HTMLDivElement>(null);
  useTilt(local, { disabled: !tilt, max: maxTilt });

  const person = card?.kind === "person";

  return (
    <div
      ref={(node) => {
        local.current = node;
        if (typeof outerRef === "function") outerRef(node);
        else if (outerRef) outerRef.current = node;
      }}
      className={`tcg ${className}`}
      data-kind={card?.kind ?? "card"}
      data-scene={card && !person ? sceneOf(card) : undefined}
      data-finish={person ? "legend" : "matte"}
      data-shine={shine && card ? "" : undefined}
      style={style}
    >
      <div className="tcg__tilt">
        {card ? (
          <motion.div
            className="absolute inset-0"
            style={{ transformStyle: "preserve-3d" }}
            initial={false}
            animate={{ rotateY: faceDown ? 180 : 0 }}
            transition={flipTransition}
          >
            <CardFace
              card={card}
              total={CARD_TOTAL}
              sizes={sizes}
              eager={eager}
            />
            <CardBack lights={backLights} owner={owner} />
          </motion.div>
        ) : (
          <CardBack standalone lights={backLights} owner={owner} />
        )}
      </div>
    </div>
  );
}
