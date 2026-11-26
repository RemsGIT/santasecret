"use client";

import Image from "next/image";
import { useRef, useState, useTransition } from "react";
import { uploadImage } from "@/app/editor/actions";
import { type Card, ZOOM_MAX, ZOOM_MIN } from "@/lib/schema";

type Focus = NonNullable<Card["imageFocus"]>;

const clamp = (v: number, min: number, max: number) =>
  Math.min(max, Math.max(min, v));

/**
 * Couleur moyenne du pourtour de la photo (« #rrggbb »). Rien si ce pourtour
 * est surtout transparent : le fond de la carte reste alors visible.
 */
function edgeColor(img: HTMLImageElement): string | undefined {
  try {
    const n = 24;
    const canvas = document.createElement("canvas");
    canvas.width = n;
    canvas.height = n;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return undefined;
    ctx.drawImage(img, 0, 0, n, n);
    const px = ctx.getImageData(0, 0, n, n).data;
    const sum = [0, 0, 0];
    let weight = 0;
    let count = 0;
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        if (x > 1 && x < n - 2 && y > 1 && y < n - 2) continue;
        const i = (y * n + x) * 4;
        const a = (px[i + 3] ?? 0) / 255;
        for (let c = 0; c < 3; c++)
          sum[c] = (sum[c] ?? 0) + (px[i + c] ?? 0) * a;
        weight += a;
        count++;
      }
    }
    if (weight < count / 2) return undefined;
    return `#${sum
      .map((v) =>
        Math.round(v / weight)
          .toString(16)
          .padStart(2, "0"),
      )
      .join("")}`;
  } catch {
    return undefined;
  }
}

/** Dépôt de photo + cadrage (point focal et zoom). */
export function ImageField({
  image,
  focus,
  hint,
  onImage,
  onFocus,
  onError,
}: {
  image?: string;
  focus: Focus;
  hint: string;
  onImage: (path: string | undefined) => void;
  onFocus: (focus: Focus) => void;
  onError: (message: string) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [pending, startTransition] = useTransition();
  /** Format et couleur des bords, lus au chargement de la photo. */
  const [photo, setPhoto] = useState<{ ratio: number; fill?: string } | null>(
    null,
  );
  const aspect = photo?.ratio ?? 4 / 3;
  const zoom = focus.zoom ?? 1;

  const send = (file: File | undefined) => {
    if (!file) return;
    const data = new FormData();
    data.set("file", file);
    data.set("hint", hint || "carte");
    startTransition(async () => {
      const res = await uploadImage(data);
      if (res.ok && res.image) onImage(res.image);
      else if (!res.ok) onError(res.error);
    });
  };

  /**
   * Le zoom n'est enregistré que s'il diffère de 1, avec ce qu'il faut pour
   * le rendre : le format de la photo et la couleur de ses bords.
   */
  const setFocus = (next: { x: number; y: number; zoom?: number }) => {
    const z = Math.round((next.zoom ?? 1) * 100) / 100;
    onFocus({
      x: Math.round(clamp(next.x, 0, 100)),
      y: Math.round(clamp(next.y, 0, 100)),
      ...(z === 1
        ? {}
        : {
            zoom: z,
            ratio: photo ? Math.round(photo.ratio * 1000) / 1000 : focus.ratio,
            fill: photo?.fill ?? focus.fill,
          }),
    });
  };

  const pointAt = (e: React.PointerEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    setFocus({
      x: ((e.clientX - r.left) / r.width) * 100,
      y: ((e.clientY - r.top) / r.height) * 100,
      zoom,
    });
  };

  if (image) {
    const framed = focus.x !== 50 || focus.y !== 50 || zoom !== 1;
    return (
      <div className="flex flex-col gap-2">
        <button
          type="button"
          className="relative mx-auto max-h-80 w-full cursor-crosshair touch-none overflow-hidden rounded-[3px] border-[1.5px] border-ink/20"
          style={{ aspectRatio: aspect, maxWidth: `${20 * aspect}rem` }}
          title="Clique ou glisse pour placer le point focal (flèches pour ajuster)"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            pointAt(e);
          }}
          onPointerMove={(e) => {
            if (e.currentTarget.hasPointerCapture(e.pointerId)) pointAt(e);
          }}
          onKeyDown={(e) => {
            const step = e.shiftKey ? 10 : 2;
            const move: Record<string, [number, number]> = {
              ArrowLeft: [-step, 0],
              ArrowRight: [step, 0],
              ArrowUp: [0, -step],
              ArrowDown: [0, step],
            };
            const d = move[e.key];
            if (!d) return;
            e.preventDefault();
            setFocus({ x: focus.x + d[0], y: focus.y + d[1], zoom });
          }}
        >
          <Image
            src={image}
            alt=""
            fill
            sizes="400px"
            draggable={false}
            className="pointer-events-none object-cover"
            onLoad={(e) => {
              const img = e.currentTarget;
              if (!img.naturalWidth || !img.naturalHeight) return;
              setPhoto({
                ratio: img.naturalWidth / img.naturalHeight,
                fill: edgeColor(img),
              });
            }}
          />
          <span
            className="pointer-events-none absolute size-6 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_2px_rgba(0,0,0,.45)]"
            style={{ left: `${focus.x}%`, top: `${focus.y}%` }}
          />
        </button>

        <div className="flex items-center gap-3">
          <span className="kicker text-[0.72rem] text-ink-soft">Zoom</span>
          <button
            type="button"
            aria-label="Dézoomer"
            className="text-ink-faint hover:text-ink"
            onClick={() =>
              setFocus({
                ...focus,
                zoom: clamp(zoom - 0.1, ZOOM_MIN, ZOOM_MAX),
              })
            }
          >
            −
          </button>
          <input
            type="range"
            min={ZOOM_MIN * 100}
            max={ZOOM_MAX * 100}
            step={5}
            value={Math.round(zoom * 100)}
            aria-label="Zoom de la photo"
            className="flex-1 accent-ink-blue"
            onChange={(e) =>
              setFocus({ ...focus, zoom: Number(e.target.value) / 100 })
            }
          />
          <button
            type="button"
            aria-label="Zoomer"
            className="text-ink-faint hover:text-ink"
            onClick={() =>
              setFocus({
                ...focus,
                zoom: clamp(zoom + 0.1, ZOOM_MIN, ZOOM_MAX),
              })
            }
          >
            ＋
          </button>
          <span className="w-11 text-right text-sm tabular-nums">
            {Math.round(zoom * 100)} %
          </span>
        </div>

        <div className="flex items-center justify-between gap-3 text-xs text-ink-faint">
          <span>
            Glisse sur la photo pour placer le point focal, le zoom se fait
            autour. Sous 100 %, la couleur des bords de la photo comble le
            cadre.
          </span>
          <span className="flex shrink-0 gap-3">
            {framed && (
              <button
                type="button"
                className="hover:text-ink"
                onClick={() => setFocus({ x: 50, y: 50 })}
              >
                Recentrer
              </button>
            )}
            <button
              type="button"
              className="hover:text-ink"
              onClick={() => input.current?.click()}
            >
              Remplacer
            </button>
            <button
              type="button"
              className="hover:text-ink-red"
              onClick={() => onImage(undefined)}
            >
              Retirer
            </button>
          </span>
        </div>
        <input
          ref={input}
          type="file"
          accept="image/*"
          hidden
          onChange={(e) => send(e.target.files?.[0])}
        />
      </div>
    );
  }

  return (
    <div>
      <button
        type="button"
        onClick={() => input.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          send(e.dataTransfer.files?.[0]);
        }}
        className={`flex aspect-[4/3] w-full flex-col items-center justify-center gap-2 rounded-[3px] border-2 border-dashed text-sm transition ${
          dragging
            ? "border-ink-blue bg-ink-blue/8 text-ink"
            : "border-ink/25 bg-paper-light/60 text-ink-soft hover:border-ink/50"
        }`}
      >
        <span className="text-3xl">{pending ? "⏳" : "📷"}</span>
        <span>
          {pending ? "Conversion en cours…" : "Glisse une photo ici, ou clique"}
        </span>
        <span className="text-xs text-ink-faint">
          JPG, PNG, HEIC… convertie en WebP 900 px
        </span>
      </button>
      <input
        ref={input}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => send(e.target.files?.[0])}
      />
    </div>
  );
}
