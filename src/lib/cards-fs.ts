import "server-only";
import { createHash } from "node:crypto";
import { readFile, rename, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import * as z from "zod/mini";
import { KINDS } from "./kinds";
import { type Card, type CatalogFile, catalogFileSchema } from "./schema";

const ROOT = process.cwd();
export const CARDS_FILE = path.join(ROOT, "content", "cards.json");
export const IMAGES_DIR = path.join(ROOT, "public", "cards");

export function assertDev() {
  if (process.env.NODE_ENV !== "development") {
    throw new Error(
      "L'atelier n'est disponible qu'en développement (pnpm dev).",
    );
  }
}

export async function readCatalogFile(): Promise<Card[]> {
  const raw = JSON.parse(await readFile(CARDS_FILE, "utf8"));
  const parsed = catalogFileSchema.safeParse(raw);
  if (!parsed.success) {
    throw new Error(
      `content/cards.json est invalide :\n${z.prettifyError(parsed.error)}`,
    );
  }
  return parsed.data.cards;
}

/** Trie les cartes avant les habitants, puis par numéro, et renumérote 1…N. */
export function renumber(cards: Card[]): Card[] {
  return [...cards]
    .sort(
      (a, b) =>
        KINDS.indexOf(a.kind) - KINDS.indexOf(b.kind) || a.number - b.number,
    )
    .map((c, i) => ({ ...c, number: i + 1 }));
}

/** Écriture atomique (fichier temporaire puis renommage). */
export async function writeCatalogFile(cards: Card[]) {
  const file: CatalogFile = { version: 1, cards: renumber(cards) };
  const parsed = catalogFileSchema.safeParse(file);
  if (!parsed.success) throw new Error(z.prettifyError(parsed.error));
  const tmp = `${CARDS_FILE}.${process.pid}.tmp`;
  await writeFile(tmp, `${JSON.stringify(parsed.data, null, 2)}\n`, "utf8");
  await rename(tmp, CARDS_FILE);
  return parsed.data.cards;
}

export function slugify(input: string) {
  return (
    input
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 48) || "carte"
  );
}

export function uniqueId(base: string, taken: Set<string>) {
  let id = slugify(base);
  let n = 2;
  while (taken.has(id)) id = `${slugify(base)}-${n++}`;
  return id;
}

/** Convertit une image en WebP 900 px et l'enregistre dans public/cards. */
export async function storeImage(file: File, hint: string): Promise<string> {
  if (!file.type.startsWith("image/"))
    throw new Error("Ce fichier n'est pas une image.");
  if (file.size > 20 * 1024 * 1024)
    throw new Error("Image trop lourde (20 Mo max).");
  const { default: sharp } = await import("sharp");
  const input = Buffer.from(await file.arrayBuffer());
  const output = await sharp(input)
    .rotate()
    .resize({
      width: 900,
      height: 900,
      fit: "inside",
      withoutEnlargement: true,
    })
    .webp({ quality: 84 })
    .toBuffer();
  const hash = createHash("sha1").update(output).digest("hex").slice(0, 8);
  const name = `${slugify(hint)}-${hash}.webp`;
  await writeFile(path.join(IMAGES_DIR, name), output);
  return `/cards/${name}`;
}

/** Supprime une photo de public/cards si plus aucune carte ne l'utilise. */
export async function removeImageIfUnused(
  image: string | undefined,
  cards: Card[],
) {
  if (!image?.startsWith("/cards/")) return;
  if (cards.some((c) => c.image === image)) return;
  const file = path.join(IMAGES_DIR, path.basename(image));
  await unlink(file).catch(() => {});
}
