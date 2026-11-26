"use client";

import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useEffect, useEffectEvent, useState, useTransition } from "react";
import { type CardDraft, deleteCard, saveCard } from "@/app/editor/actions";
import { PARTICIPANTS } from "@/config/participants";
import { setMood } from "@/lib/ambiance";
import { deckHealth } from "@/lib/deck-health";
import { KIND_META, KINDS, SCENE_META, SCENES, sceneOf } from "@/lib/kinds";
import type { Card } from "@/lib/schema";
import { revealVeil } from "@/lib/veil";
import { TcgCard } from "../card/TcgCard";
import { HoldButton } from "../ui/HoldButton";
import { Field, INPUT, Panel } from "./fields";
import { ImageField } from "./ImageField";

const EMPTY: CardDraft = {
  name: "",
  kind: "card",
  scene: "maison",
  category: "",
  emoji: "🎁",
  flavor: "",
  power: { name: "", text: "" },
  stats: [],
};

const toDraft = (card: Card): CardDraft => ({
  ...card,
  power: card.power ?? { name: "", text: "" },
  stats: card.stats ?? [],
});

const same = (a: CardDraft, b: CardDraft) =>
  JSON.stringify(a) === JSON.stringify(b);

export function EditorApp({ initialCards }: { initialCards: Card[] }) {
  const [cards, setCards] = useState(initialCards);
  const [selected, setSelected] = useState<string | null>(
    initialCards[0]?.id ?? null,
  );
  const [draft, setDraft] = useState<CardDraft>(
    initialCards[0] ? toDraft(initialCards[0]) : EMPTY,
  );
  const [baseline, setBaseline] = useState<CardDraft>(draft);
  const [query, setQuery] = useState("");
  const [showBack, setShowBack] = useState(false);
  const [toast, setToast] = useState<{
    tone: "ok" | "error";
    text: string;
  } | null>(null);
  const [saving, startSaving] = useTransition();

  const dirty = !same(draft, baseline);
  const issues = deckHealth(cards, PARTICIPANTS);

  useEffect(() => {
    setMood("focus");
    revealVeil();
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(
      () => setToast(null),
      toast.tone === "error" ? 6000 : 2400,
    );
    return () => clearTimeout(t);
  }, [toast]);

  const patch = (p: Partial<CardDraft>) => setDraft((d) => ({ ...d, ...p }));

  const [pendingSwitch, setPendingSwitch] = useState<{
    card: Card | null;
  } | null>(null);

  const select = (card: Card | null, force = false) => {
    if (dirty && !force) {
      setPendingSwitch({ card });
      return;
    }
    setPendingSwitch(null);
    const next = card ? toDraft(card) : { ...EMPTY };
    setSelected(card?.id ?? null);
    setDraft(next);
    setBaseline(next);
    setShowBack(false);
  };

  const save = () => {
    startSaving(async () => {
      const res = await saveCard(draft);
      if (!res.ok) {
        setToast({ tone: "error", text: res.error });
        return;
      }
      setCards(res.cards);
      const saved = res.cards.find((c) => c.id === res.id);
      if (saved) {
        const next = toDraft(saved);
        setSelected(saved.id);
        setDraft(next);
        setBaseline(next);
      }
      setToast({ tone: "ok", text: "Carte enregistrée." });
    });
  };

  const remove = () => {
    if (!selected) return;
    startSaving(async () => {
      const res = await deleteCard(selected);
      if (!res.ok) {
        setToast({ tone: "error", text: res.error });
        return;
      }
      setCards(res.cards);
      const first = res.cards[0];
      const next = first ? toDraft(first) : { ...EMPTY };
      setSelected(first?.id ?? null);
      setDraft(next);
      setBaseline(next);
      setToast({ tone: "ok", text: "Carte supprimée." });
    });
  };

  const onKey = useEffectEvent((e: KeyboardEvent) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
      e.preventDefault();
      if (dirty && !saving) save();
    }
  });
  useEffect(() => {
    const handler = (e: KeyboardEvent) => onKey(e);
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (dirty) e.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const preview: Card = {
    id: draft.id ?? "apercu",
    number: draft.number ?? cards.length + 1,
    name: draft.name || "Nom de la carte",
    kind: draft.kind,
    scene: draft.scene,
    category: draft.kind === "card" ? draft.category || "Catégorie" : undefined,
    image: draft.image,
    imageFocus: draft.imageFocus,
    emoji: draft.emoji,
    power: draft.power?.name || draft.power?.text ? draft.power : undefined,
    stats: draft.stats?.filter((s) => s.label),
    flavor: draft.flavor || undefined,
    participantId: draft.participantId,
  };

  const filtered = cards.filter((c) =>
    `${c.name} ${c.category ?? ""} ${c.flavor ?? ""}`
      .toLowerCase()
      .includes(query.toLowerCase()),
  );
  const stats = draft.stats ?? [];
  const legendTaken = new Set(
    cards
      .filter(
        (c) => c.kind === "person" && c.participantId && c.id !== draft.id,
      )
      .map((c) => c.participantId),
  );

  return (
    <div className="mx-auto max-w-[1500px] px-4 pt-6 pb-28 lg:px-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="kicker cutout text-lamp">
            Atelier · développement uniquement
          </p>
          <h1 className="cutout mt-1 font-display text-6xl leading-none font-bold text-snow">
            L'Atelier des cartes
          </h1>
        </div>
        <nav className="flex gap-2 text-sm">
          <Link href="/" className="btn-ghost py-2">
            Accueil
          </Link>
          <Link href="/collection" className="btn-ghost py-2">
            Collection
          </Link>
          <button
            type="button"
            className="btn-primary"
            onClick={() => select(null)}
          >
            ＋ Nouvelle carte
          </button>
        </nav>
      </header>

      <div className="mt-8 grid items-start gap-6 lg:grid-cols-[290px_minmax(0,1fr)] xl:grid-cols-[290px_minmax(0,1fr)_380px]">
        {/* ───── Liste ───── */}
        <aside className="flex flex-col gap-4 lg:sticky lg:top-6">
          <Panel title="Santé du deck">
            <div className="grid grid-cols-2 gap-2 text-center">
              {KINDS.map((k) => (
                <div key={k} className="flex flex-col items-center">
                  <span className="text-2xl font-bold tabular-nums">
                    {cards.filter((c) => c.kind === k).length}
                  </span>
                  <span className="kicker text-[0.68rem] text-ink-soft">
                    {KIND_META[k].plural}
                  </span>
                </div>
              ))}
            </div>
            {issues.length === 0 ? (
              <p className="mt-3 text-xs font-bold text-ink-green">
                Le deck est prêt pour la soirée.
              </p>
            ) : (
              <ul className="mt-3 flex flex-col gap-1.5">
                {issues.map((i) => {
                  const target = i.cardId
                    ? cards.find((c) => c.id === i.cardId)
                    : undefined;
                  const text = `${i.level === "error" ? "✕" : "!"} ${i.message}`;
                  return (
                    <li
                      key={`${i.cardId ?? ""}${i.message}`}
                      className={`text-xs leading-snug ${
                        i.level === "error"
                          ? "font-bold text-ink-red"
                          : "text-ink-soft"
                      }`}
                    >
                      {target && target.id !== selected ? (
                        <button
                          type="button"
                          className="text-left underline decoration-ink/25 underline-offset-2 hover:text-ink hover:decoration-ink/60"
                          onClick={() => select(target)}
                        >
                          {text}
                        </button>
                      ) : (
                        text
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </Panel>

          <Panel title={`${cards.length} cartes`}>
            <input
              className={INPUT}
              placeholder="Rechercher…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <div className="mt-3 flex max-h-[55vh] flex-col gap-4 overflow-y-auto pr-1">
              {KINDS.map((k) => {
                const group = filtered.filter((c) => c.kind === k);
                if (group.length === 0) return null;
                return (
                  <div key={k}>
                    <p className="kicker mb-1.5 text-[0.7rem] text-ink-faint">
                      {KIND_META[k].plural}
                    </p>
                    <ul className="flex flex-col gap-1">
                      {group.map((c) => (
                        <li key={c.id}>
                          <button
                            type="button"
                            onClick={() => select(c)}
                            className={`flex w-full items-center gap-2.5 rounded-[3px] px-2.5 py-1.5 text-left text-sm transition ${
                              selected === c.id
                                ? "bg-ink text-paper"
                                : "text-ink-soft hover:bg-ink/6 hover:text-ink"
                            }`}
                          >
                            <span className="w-6 text-center text-base">
                              {c.image ? "📷" : (c.emoji ?? "✦")}
                            </span>
                            <span className="flex-1 truncate">{c.name}</span>
                            <span className="text-[0.7rem] tabular-nums opacity-60">
                              {String(c.number).padStart(3, "0")}
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>
          </Panel>
        </aside>

        {/* ───── Formulaire ───── */}
        <form
          className="flex flex-col gap-5"
          onSubmit={(e) => {
            e.preventDefault();
            save();
          }}
        >
          <Panel
            title={selected ? "Modifier la carte" : "Nouvelle carte"}
            aside={
              dirty ? (
                <span className="text-xs font-bold text-ink-red">
                  ● modifications non enregistrées
                </span>
              ) : null
            }
          >
            <div className="grid gap-4 sm:grid-cols-[1fr_7rem]">
              <Field
                label="Nom"
                counter={{ value: draft.name.length, max: 60 }}
              >
                <input
                  className={INPUT}
                  value={draft.name}
                  onChange={(e) => patch({ name: e.target.value })}
                  placeholder="Le Chat du Canapé"
                  required
                />
              </Field>
              <Field label="Emoji">
                <input
                  className={`${INPUT} text-center text-lg`}
                  value={draft.emoji ?? ""}
                  onChange={(e) => patch({ emoji: e.target.value })}
                  placeholder="🐈"
                />
              </Field>
            </div>

            <div className="mt-4">
              <span className="kicker text-[0.72rem] text-ink-soft">Type</span>
              <div className="mt-1.5 grid grid-cols-2 gap-1.5">
                {KINDS.map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() =>
                      patch(
                        k === "card"
                          ? { kind: k, scene: draft.scene ?? "maison" }
                          : { kind: k },
                      )
                    }
                    className={`rounded-lg border-[1.5px] px-2 py-2 text-[0.8rem] font-bold tracking-wide uppercase transition ${
                      draft.kind === k
                        ? "border-ink bg-ink text-paper"
                        : "border-ink/15 text-ink-faint hover:border-ink/40"
                    }`}
                  >
                    {k === "card" ? "Carte blague" : "Habitant (une personne)"}
                  </button>
                ))}
              </div>
              <p className="mt-1.5 text-[0.72rem] text-ink-faint">
                Chaque booster contient 5 cartes blagues, puis la carte de
                l'habitant à qui l'on offre son cadeau.
              </p>
            </div>

            {draft.kind === "card" && (
              <div className="mt-4">
                <span className="kicker text-[0.72rem] text-ink-soft">
                  Décor
                </span>
                <div className="mt-1.5 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                  {SCENES.map((sc) => {
                    const active =
                      (draft.scene ?? sceneOf({ id: draft.id ?? "" })) === sc;
                    return (
                      <button
                        key={sc}
                        type="button"
                        onClick={() => patch({ scene: sc })}
                        className={`flex items-center gap-2 rounded-lg border-[1.5px] px-2 py-2 text-left text-[0.8rem] font-bold transition ${
                          active
                            ? "border-current"
                            : "border-ink/15 text-ink-faint hover:border-ink/40"
                        }`}
                        style={
                          active ? { color: SCENE_META[sc].color } : undefined
                        }
                      >
                        <span
                          aria-hidden="true"
                          className="size-3.5 shrink-0 rounded-full"
                          style={{ background: SCENE_META[sc].color }}
                        />
                        {SCENE_META[sc].label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {draft.kind === "card" && (
                <Field
                  label="Catégorie"
                  counter={{ value: draft.category?.length ?? 0, max: 40 }}
                >
                  <input
                    className={INPUT}
                    value={draft.category ?? ""}
                    onChange={(e) => patch({ category: e.target.value })}
                    placeholder="Animal, Souvenir, Ami…"
                    required
                  />
                </Field>
              )}
              {draft.kind === "person" && (
                <Field
                  label="Participant lié"
                  hint="La carte révélée à celui qui lui offre un cadeau."
                >
                  <select
                    className={INPUT}
                    value={draft.participantId ?? ""}
                    onChange={(e) =>
                      patch({ participantId: e.target.value || undefined })
                    }
                  >
                    <option value="">— Choisir —</option>
                    {PARTICIPANTS.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                        {legendTaken.has(p.id) ? " (a déjà sa carte)" : ""}
                      </option>
                    ))}
                  </select>
                </Field>
              )}
            </div>
          </Panel>

          <Panel title="Illustration">
            <ImageField
              image={draft.image}
              focus={draft.imageFocus ?? { x: 50, y: 50 }}
              hint={draft.name}
              onImage={(image) =>
                patch({
                  image,
                  imageFocus: image ? { x: 50, y: 50 } : undefined,
                })
              }
              onFocus={(imageFocus) => patch({ imageFocus })}
              onError={(text) => setToast({ tone: "error", text })}
            />
            <p className="mt-2 text-[0.72rem] text-ink-faint">
              Sans photo, l'emoji sert d'illustration.
            </p>
          </Panel>

          <Panel title="Le texte">
            <div className="grid gap-4">
              <div className="grid gap-4 sm:grid-cols-[14rem_1fr]">
                <Field
                  label="Nom du pouvoir"
                  counter={{ value: draft.power?.name.length ?? 0, max: 40 }}
                >
                  <input
                    className={INPUT}
                    value={draft.power?.name ?? ""}
                    onChange={(e) =>
                      patch({
                        power: {
                          name: e.target.value,
                          text: draft.power?.text ?? "",
                        },
                      })
                    }
                    placeholder="Sieste stratégique"
                  />
                </Field>
                <Field
                  label="Effet du pouvoir"
                  counter={{ value: draft.power?.text.length ?? 0, max: 180 }}
                >
                  <input
                    className={INPUT}
                    value={draft.power?.text ?? ""}
                    onChange={(e) =>
                      patch({
                        power: {
                          name: draft.power?.name ?? "",
                          text: e.target.value,
                        },
                      })
                    }
                    placeholder="Occupe la meilleure place du canapé…"
                  />
                </Field>
              </div>
              <Field
                label="La blague (facultative)"
                hint="Écrite au stylo en bas de la carte."
                counter={{ value: draft.flavor?.length ?? 0, max: 220 }}
              >
                <textarea
                  className={`${INPUT} min-h-20 resize-y font-hand text-xl leading-snug text-ink-blue`}
                  value={draft.flavor ?? ""}
                  onChange={(e) => patch({ flavor: e.target.value })}
                  placeholder="Il ne vous juge pas. Enfin si, un peu."
                />
              </Field>
            </div>
          </Panel>

          <Panel
            title="Statistiques"
            aside={
              stats.length < 3 ? (
                <button
                  type="button"
                  className="kicker text-[0.72rem] text-ink-blue hover:text-ink"
                  onClick={() =>
                    patch({ stats: [...stats, { label: "", value: 50 }] })
                  }
                >
                  ＋ Ajouter
                </button>
              ) : null
            }
          >
            {stats.length === 0 ? (
              <p className="text-sm text-ink-faint">
                Aucune statistique (3 maximum).
              </p>
            ) : (
              <ul className="flex flex-col gap-3">
                {stats.map((s, i) => (
                  <li
                    // biome-ignore lint/suspicious/noArrayIndexKey: lignes éditables sans id stable
                    key={i}
                    className="grid grid-cols-[1fr_1.4fr_3rem_1.5rem] items-center gap-3"
                  >
                    <input
                      className={INPUT}
                      value={s.label}
                      placeholder="Mignonnerie"
                      onChange={(e) =>
                        patch({
                          stats: stats.map((x, j) =>
                            j === i ? { ...x, label: e.target.value } : x,
                          ),
                        })
                      }
                    />
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={s.value}
                      className="accent-ink-blue"
                      onChange={(e) =>
                        patch({
                          stats: stats.map((x, j) =>
                            j === i
                              ? { ...x, value: Number(e.target.value) }
                              : x,
                          ),
                        })
                      }
                    />
                    <span className="text-right text-sm tabular-nums">
                      {s.value}
                    </span>
                    <button
                      type="button"
                      aria-label="Supprimer"
                      className="text-ink-faint hover:text-ink-red"
                      onClick={() =>
                        patch({ stats: stats.filter((_, j) => j !== i) })
                      }
                    >
                      ✕
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <div className="sheet flex flex-wrap items-center justify-between gap-3 px-5 py-4">
            {selected ? (
              <HoldButton
                duration={1500}
                tone="danger"
                hint="Maintiens"
                onComplete={remove}
              >
                Supprimer
              </HoldButton>
            ) : (
              <span />
            )}
            <div className="flex items-center gap-3">
              {dirty && (
                <button
                  type="button"
                  className="btn-ink"
                  onClick={() => setDraft(baseline)}
                >
                  Annuler
                </button>
              )}
              <button
                type="submit"
                className="btn-primary disabled:opacity-50"
                disabled={saving || !dirty}
              >
                {saving ? "Enregistrement…" : "Enregistrer"}
                <kbd className="text-xs opacity-60">⌘S</kbd>
              </button>
            </div>
          </div>
        </form>

        {/* ───── Aperçu ───── */}
        <aside className="flex flex-col items-center gap-4 lg:col-span-2 xl:sticky xl:top-6 xl:col-span-1">
          <div className="w-full max-w-[22rem]">
            <TcgCard
              card={preview}
              faceDown={showBack}
              maxTilt={14}
              eager
              sizes="360px"
            />
          </div>
          <button
            type="button"
            className="btn-ghost"
            onClick={() => setShowBack((b) => !b)}
          >
            {showBack ? "Voir le recto" : "Voir le verso"}
          </button>
          <p className="cutout max-w-[22rem] text-center text-xs text-snow-dim">
            Aperçu en direct de la carte, telle qu'elle sortira de la pochette.
          </p>
        </aside>
      </div>

      <AnimatePresence>
        {pendingSwitch && (
          <motion.div
            role="alertdialog"
            aria-label="Modifications non enregistrées"
            className="sheet fixed bottom-6 left-1/2 z-50 flex w-[min(92vw,34rem)] -translate-x-1/2 flex-wrap items-center justify-between gap-3 px-5 py-3 text-sm"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
          >
            <span className="font-bold">Modifications non enregistrées.</span>
            <span className="flex gap-2">
              <button
                type="button"
                className="btn-ink py-2 text-xs"
                onClick={() => setPendingSwitch(null)}
              >
                Rester
              </button>
              <button
                type="button"
                className="btn-ink py-2 text-xs text-ink-red"
                onClick={() => select(pendingSwitch.card, true)}
              >
                Abandonner
              </button>
            </span>
          </motion.div>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {toast && (
          <motion.p
            role="status"
            className={`sheet fixed bottom-6 left-1/2 z-50 max-w-[90vw] -translate-x-1/2 px-5 py-3 text-sm font-bold whitespace-pre-line ${
              toast.tone === "error" ? "text-ink-red" : "text-ink-green"
            }`}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
          >
            {toast.text}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}
