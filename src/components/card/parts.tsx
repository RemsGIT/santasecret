import Image from "next/image";
import type { CSSProperties } from "react";
import type { Card } from "@/lib/schema";

/**
 * Photo d'une carte, cadrée : le point x % / y % de la photo se pose sur le
 * point x % / y % du cadre, et le zoom se fait autour de lui. En dézoomant,
 * on voit davantage la photo ; là où elle ne remplit plus le cadre, la
 * couleur de ses bords prend le relais.
 */
export function CardPhoto({
  src,
  focus,
  sizes,
  eager,
  className,
}: {
  src: string;
  focus: Card["imageFocus"];
  sizes?: string;
  eager?: boolean;
  className?: string;
}) {
  const { x = 50, y = 50, zoom = 1, ratio, fill } = focus ?? {};
  // Sans le format de la photo, on ne sait que la remplir (« cover »).
  const framed = ratio !== undefined && zoom !== 1;
  return (
    <div
      className="card-photo"
      style={framed && fill ? { backgroundColor: fill } : undefined}
    >
      <div
        className={framed ? "card-photo__box" : "card-photo__fit"}
        style={
          framed
            ? ({
                "--r": ratio,
                "--z": zoom,
                "--fx": x / 100,
                "--fy": y / 100,
              } as CSSProperties)
            : undefined
        }
      >
        <Image
          src={src}
          alt=""
          fill
          sizes={sizes}
          loading={eager ? "eager" : "lazy"}
          draggable={false}
          className={className}
          style={
            framed
              ? undefined
              : { objectFit: "cover", objectPosition: `${x}% ${y}%` }
          }
        />
      </div>
    </div>
  );
}

const pad = (n: number) => String(n).padStart(3, "0");

/** « 007/023 », ou « Hors série » pour une carte ajoutée après coup. */
export function numbering(card: Card, total: number) {
  return card.number > total
    ? "Hors série"
    : `${pad(card.number)}/${pad(total)}`;
}

/** Neige posée sur le haut des cartes des habitants. */
export function SnowCap() {
  return (
    <svg
      viewBox="0 0 100 12"
      preserveAspectRatio="none"
      className="cardf__snow"
      aria-hidden="true"
    >
      <path
        d="M0 0H100V4.2C96 4.2 95.4 6.6 93 6.6S90.6 4.6 87.6 4.8C84 5 82 3.8 78 4S73 7.4 70.4 7.4 67.8 4.4 64 4.4C58 4.4 54 3.6 48 4S43 6.8 40.4 6.8 37.8 4.2 33 4.2C27 4.2 24 3.6 19 4.2S14.4 8.2 12 8.2 9.4 4.4 6 4.4 2 3.6 0 3.8Z"
        fill="#fbf8f1"
      />
    </svg>
  );
}
