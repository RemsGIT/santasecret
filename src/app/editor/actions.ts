"use server";

import { describeCardErrors } from "@/lib/card-errors";
import {
  assertDev,
  readCatalogFile,
  removeImageIfUnused,
  storeImage,
  uniqueId,
  writeCatalogFile,
} from "@/lib/cards-fs";
import { type Card, cardSchema } from "@/lib/schema";

export type CardDraft = Omit<Card, "id" | "number"> & {
  id?: string;
  number?: number;
};

export type ActionResult =
  | { ok: true; cards: Card[]; id?: string; image?: string }
  | { ok: false; error: string };

const fail = (e: unknown): ActionResult => ({
  ok: false,
  error: e instanceof Error ? e.message : "Erreur inattendue.",
});

function clean(draft: CardDraft): CardDraft {
  const trim = (s: string | undefined) => s?.trim() || undefined;
  const power =
    draft.power && (draft.power.name.trim() || draft.power.text.trim())
      ? { name: draft.power.name.trim(), text: draft.power.text.trim() }
      : undefined;
  const stats = draft.stats
    ?.filter((s) => s.label.trim())
    .map((s) => ({
      label: s.label.trim(),
      value: Math.round(Math.min(100, Math.max(0, s.value))),
    }));
  return {
    ...draft,
    name: draft.name.trim(),
    category: draft.kind === "card" ? trim(draft.category) : undefined,
    flavor: trim(draft.flavor),
    emoji: trim(draft.emoji),
    image: trim(draft.image),
    imageFocus: draft.image ? draft.imageFocus : undefined,
    power,
    stats: stats?.length ? stats : undefined,
    scene: draft.kind === "card" ? draft.scene : undefined,
    participantId:
      draft.kind === "person" ? trim(draft.participantId) : undefined,
  };
}

export async function saveCard(input: CardDraft): Promise<ActionResult> {
  try {
    assertDev();
    const cards = await readCatalogFile();
    const draft = clean(input);
    const existing = draft.id
      ? cards.find((c) => c.id === draft.id)
      : undefined;
    const taken = new Set(
      cards.filter((c) => c.id !== existing?.id).map((c) => c.id),
    );

    const card = {
      ...draft,
      id: existing?.id ?? uniqueId(draft.name || "carte", taken),
      number: existing?.number ?? cards.length + 1,
    };
    const parsed = cardSchema.safeParse(card);
    if (!parsed.success) {
      return { ok: false, error: describeCardErrors(parsed.error) };
    }

    const next = existing
      ? cards.map((c) => (c.id === existing.id ? parsed.data : c))
      : [...cards, parsed.data];
    const written = await writeCatalogFile(next);
    if (existing && existing.image !== parsed.data.image) {
      await removeImageIfUnused(existing.image, written);
    }
    return { ok: true, cards: written, id: parsed.data.id };
  } catch (e) {
    return fail(e);
  }
}

export async function deleteCard(id: string): Promise<ActionResult> {
  try {
    assertDev();
    const cards = await readCatalogFile();
    const target = cards.find((c) => c.id === id);
    if (!target) return { ok: false, error: "Carte introuvable." };
    const written = await writeCatalogFile(cards.filter((c) => c.id !== id));
    await removeImageIfUnused(target.image, written);
    return { ok: true, cards: written };
  } catch (e) {
    return fail(e);
  }
}

export async function uploadImage(formData: FormData): Promise<ActionResult> {
  try {
    assertDev();
    const file = formData.get("file");
    const hint = String(formData.get("hint") ?? "carte");
    if (!(file instanceof File))
      return { ok: false, error: "Aucun fichier reçu." };
    const image = await storeImage(file, hint);
    return { ok: true, cards: await readCatalogFile(), image };
  } catch (e) {
    return fail(e);
  }
}
