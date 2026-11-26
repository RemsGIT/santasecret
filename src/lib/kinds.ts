/**
 * Pas de rareté : il y a les cartes (les blagues) et les habitants (une
 * carte par participant, révélée à celui ou celle qui lui offre un cadeau).
 */
export const KINDS = ["card", "person"] as const;
export type Kind = (typeof KINDS)[number];

export const KIND_META: Record<Kind, { label: string; plural: string }> = {
  card: { label: "Carte", plural: "Cartes" },
  person: { label: "Habitant", plural: "Habitants" },
};

/** Décor d'une carte : fond de l'illustration et couleur du cadre. */
export const SCENES = ["maison", "foret", "givre", "boulangerie"] as const;
export type Scene = (typeof SCENES)[number];

export const SCENE_META: Record<Scene, { label: string; color: string }> = {
  maison: { label: "À la maison", color: "#B48C5C" },
  foret: { label: "La forêt", color: "#2D6A4F" },
  givre: { label: "Fenêtre givrée", color: "#2F6290" },
  boulangerie: { label: "La boulangerie", color: "#A8652F" },
};

/** Le décor choisi, ou à défaut un décor stable tiré de l'identifiant. */
export function sceneOf(card: { id: string; scene?: Scene }): Scene {
  if (card.scene) return card.scene;
  let hash = 0;
  for (const ch of card.id) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return SCENES[hash % SCENES.length] as Scene;
}
