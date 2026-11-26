import type * as z from "zod/mini";

const LABELS: Record<string, string> = {
  id: "Identifiant",
  name: "Nom",
  kind: "Type",
  scene: "Décor",
  category: "Catégorie",
  image: "Photo",
  emoji: "Emoji",
  "power.name": "Nom du pouvoir",
  "power.text": "Effet du pouvoir",
  stats: "Statistiques",
  flavor: "Blague",
  participantId: "Participant lié",
};

/** Transforme les erreurs de validation d'une carte en phrases lisibles. */
export function describeCardErrors(error: z.core.$ZodError): string {
  return error.issues
    .map((issue) => {
      const path = issue.path.join(".");
      const label =
        LABELS[path] ??
        (path.startsWith("stats") ? "Statistiques" : path || "Carte");
      if (issue.code === "too_small" && Number(issue.minimum) <= 1) {
        return `${label} : à remplir.`;
      }
      if (issue.code === "too_big") {
        return `${label} : trop long (${String(issue.maximum)} caractères max).`;
      }
      if (issue.code === "custom") return `${label} : ${issue.message}`;
      return `${label} : valeur invalide.`;
    })
    .join("\n");
}
