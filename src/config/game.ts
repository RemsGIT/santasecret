export const GAME = {
  title: "Le Village",
  titleAccent: "de Noël",
  edition: "Noël 2026",

  /** Code secret du panneau organisateur (Konami code ou appui long sur le titre). */
  adminCode: "2512",

  /** Durée d'appui pour revoir la carte d'un habitant depuis la mairie (ms). */
  recallHoldMs: 1600,
  /** Durée d'appui pour valider « J'ai retenu » (ms). */
  confirmHoldMs: 900,
} as const;
