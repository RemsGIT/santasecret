import * as z from "zod/mini";
import { KINDS, SCENES } from "./kinds";

export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const percent = z.number().check(z.gte(0), z.lte(100));

/** Zoom de la photo : 1 = elle remplit le cadre, moins = on dézoome. */
export const ZOOM_MIN = 0.4;
export const ZOOM_MAX = 3;

export const kindSchema = z.enum(KINDS);

export const cardSchema = z
  .object({
    id: z.string().check(z.regex(SLUG_PATTERN)),
    number: z.int().check(z.gte(1)),
    name: z.string().check(z.minLength(1), z.maxLength(60)),
    /** card : une carte blague · person : la carte d'un participant. */
    kind: kindSchema,
    /** Décor des cartes blagues (fond de l'illustration, couleur du cadre). */
    scene: z.optional(z.enum(SCENES)),
    /** Bandeau de catégorie des cartes blagues (absent chez les habitants). */
    category: z.optional(z.string().check(z.minLength(1), z.maxLength(40))),
    image: z.optional(z.string().check(z.startsWith("/"))),
    /** Cadrage de la photo : point focal (en %) et zoom autour de ce point. */
    imageFocus: z.optional(
      z.object({
        x: percent,
        y: percent,
        zoom: z.optional(z.number().check(z.gte(ZOOM_MIN), z.lte(ZOOM_MAX))),
        /** Largeur / hauteur de la photo, enregistrée avec le zoom. */
        ratio: z.optional(z.number().check(z.gte(0.05), z.lte(20))),
        /** Couleur des bords de la photo : comble le cadre quand on dézoome. */
        fill: z.optional(z.string().check(z.regex(/^#[0-9a-f]{6}$/))),
      }),
    ),
    emoji: z.optional(z.string().check(z.maxLength(16))),
    power: z.optional(
      z.object({
        name: z.string().check(z.minLength(1), z.maxLength(40)),
        text: z.string().check(z.minLength(1), z.maxLength(250)),
      }),
    ),
    stats: z.optional(
      z
        .array(
          z.object({
            label: z.string().check(z.minLength(1), z.maxLength(50)),
            value: z.int().check(z.gte(0), z.lte(100)),
          }),
        )
        .check(z.maxLength(3)),
    ),
    /** La blague écrite à la main en bas de la carte (facultative). */
    flavor: z.optional(z.string().check(z.minLength(1), z.maxLength(220))),
    participantId: z.optional(z.string()),
  })
  .check(
    z.refine((c) => c.kind !== "card" || Boolean(c.category), {
      message: "à remplir.",
      path: ["category"],
    }),
  );

export type Card = z.infer<typeof cardSchema>;

export const catalogFileSchema = z.object({
  version: z.literal(1),
  cards: z.array(cardSchema),
});

export type CatalogFile = z.infer<typeof catalogFileSchema>;

export const BOOSTER_SIZE = 6;

export const boosterSchema = z.object({
  cardIds: z.array(z.string()).check(z.length(BOOSTER_SIZE)),
  /** sealed : paquet fermé · opened : paquet déchiré. */
  phase: z.enum(["sealed", "opened"]),
  /** Nombre de cartes déjà retournées (0 à 6). */
  revealed: z.int().check(z.gte(0), z.lte(BOOSTER_SIZE)),
  /** done : la personne a validé « J'ai retenu ». */
  status: z.enum(["opening", "done"]),
  startedAt: z.number(),
  doneAt: z.optional(z.number()),
});

export type Booster = z.infer<typeof boosterSchema>;

export const gameStateSchema = z.object({
  version: z.literal(1),
  configHash: z.string(),
  createdAt: z.number(),
  /** donneur → receveur */
  assignments: z.record(z.string(), z.string()),
  boosters: z.record(z.string(), boosterSchema),
});

export type GameState = z.infer<typeof gameStateSchema>;
