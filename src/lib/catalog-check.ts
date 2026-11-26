import "server-only";
import * as z from "zod/mini";
import { PARTICIPANTS } from "@/config/participants";
import data from "../../content/cards.json";
import { CATALOG } from "./catalog";
import { deckHealth } from "./deck-health";
import { validateParticipants } from "./draw";
import { catalogFileSchema } from "./schema";

let checked = false;

/**
 * Valide content/cards.json et la liste des participants au rendu serveur
 * (donc au build) : une erreur de saisie casse le build avec un message clair.
 */
export function assertContent() {
  if (checked) return;
  checked = true;

  const parsed = catalogFileSchema.safeParse(data);
  if (!parsed.success) {
    throw new Error(
      `content/cards.json est invalide :\n${z.prettifyError(parsed.error)}`,
    );
  }
  validateParticipants(PARTICIPANTS);

  const issues = deckHealth(CATALOG, PARTICIPANTS);
  const errors = issues.filter((i) => i.level === "error");
  if (errors.length > 0) {
    throw new Error(
      `Deck inutilisable :\n${errors.map((e) => `- ${e.message}`).join("\n")}`,
    );
  }
  if (process.env.NODE_ENV === "development") {
    for (const w of issues) console.warn(`✦ Deck : ${w.message}`);
  }
}
