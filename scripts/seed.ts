/**
 * Seeder : génère content/cards.json avec des cartes d'exemple.
 *
 *   pnpm seed           → refuse d'écraser un deck existant
 *   pnpm seed --force   → écrase le deck existant
 */
import { existsSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import * as z from "zod/mini";
import { PARTICIPANTS } from "@/config/participants";
import { type Card, type CatalogFile, catalogFileSchema } from "@/lib/schema";

type Draft = Omit<Card, "number">;

const HOME_CARDS: Draft[] = [
  {
    id: "pull-moche",
    name: "Le Pull Moche",
    kind: "card",
    scene: "maison",
    category: "Tradition",
    emoji: "🧶",
    power: {
      name: "Démangeaison festive",
      text: "Oblige l'adversaire à dire « il est trop mignon » en souriant.",
    },
    stats: [
      { label: "Laideur", value: 94 },
      { label: "Chaleur", value: 71 },
      { label: "Fierté de Mamie", value: 100 },
    ],
    flavor: "Tricoté avec amour. Porté par obligation.",
  },
  {
    id: "buche-survivante",
    name: "La Bûche Survivante",
    kind: "card",
    scene: "maison",
    category: "Dessert",
    emoji: "🍰",
    power: {
      name: "Résistance passive",
      text: "Revient chaque jour au frigo, un peu plus petite, jamais finie.",
    },
    stats: [
      { label: "Crème au beurre", value: 88 },
      { label: "Durée de vie", value: 97 },
    ],
    flavor:
      "Personne ne sait depuis quand elle est là. Personne n'ose demander.",
  },
  {
    id: "sapin-penche",
    name: "Le Sapin Penché",
    kind: "card",
    scene: "maison",
    category: "Déco",
    emoji: "🎄",
    power: {
      name: "Équilibre précaire",
      text: "Tient debout grâce à un livre de cuisine et beaucoup d'espoir.",
    },
    stats: [
      { label: "Verticalité", value: 32 },
      { label: "Aiguilles au sol", value: 89 },
    ],
    flavor: "Il penche à gauche depuis 2019. On l'aime comme ça.",
  },
  {
    id: "guirlande-emmelee",
    name: "La Guirlande Emmêlée",
    kind: "card",
    scene: "maison",
    category: "Déco",
    emoji: "✨",
    power: {
      name: "Nœud gordien",
      text: "Fait perdre 45 minutes à quiconque ose la toucher.",
    },
    stats: [
      { label: "Ampoules OK", value: 12 },
      { label: "Patience requise", value: 99 },
    ],
    flavor: "Rangée avec soin l'an dernier. Ressortie en boule cette année.",
  },
  {
    id: "ticket-de-caisse",
    name: "Le Ticket de Caisse",
    kind: "card",
    scene: "maison",
    category: "Objet",
    emoji: "🧾",
    power: {
      name: "Plan B",
      text: "Permet d'échanger le cadeau sans que personne ne le sache. En théorie.",
    },
    flavor:
      "Glissé discrètement dans le paquet. Par prévoyance, pas par manque de confiance.",
  },
];

const FOREST_CARDS: Draft[] = [
  {
    id: "tonton-du-debat",
    name: "Le Tonton du Débat",
    kind: "card",
    scene: "foret",
    category: "Famille",
    emoji: "🗣️",
    power: {
      name: "Sujet qui fâche",
      text: "Lance un débat politique entre le fromage et le dessert. Effet de zone.",
    },
    stats: [
      { label: "Volume", value: 86 },
      { label: "Mauvaise foi", value: 92 },
      { label: "Arguments", value: 23 },
    ],
    flavor: "« Moi je dis ça, je dis rien. » Il a ensuite parlé 40 minutes.",
  },
  {
    id: "chat-du-canape",
    name: "Le Chat du Canapé",
    kind: "card",
    scene: "foret",
    category: "Animal",
    emoji: "🐈",
    power: {
      name: "Sieste stratégique",
      text: "Occupe la meilleure place. Impossible à déloger sans sacrifice de croquettes.",
    },
    stats: [
      { label: "Mignonnerie", value: 99 },
      { label: "Utilité", value: 3 },
    ],
    flavor: "Il ne vous juge pas. Enfin si, un peu.",
  },
  {
    id: "groupe-whatsapp",
    name: "Le Groupe WhatsApp",
    kind: "card",
    scene: "foret",
    category: "Technologie",
    emoji: "📱",
    power: {
      name: "Notification infinie",
      text: "Génère 214 messages pour décider de l'heure d'arrivée.",
    },
    stats: [
      { label: "Messages / min", value: 97 },
      { label: "Décisions prises", value: 1 },
    ],
    flavor: "« Qui ramène les glaçons ? » Vu par 12 personnes.",
  },
  {
    id: "le-retardataire",
    name: "Le Retardataire",
    kind: "card",
    scene: "foret",
    category: "Ami",
    emoji: "⏰",
    power: {
      name: "J'arrive dans 5 minutes",
      text: "Arrive avec 1 h 30 de retard et une bouteille. Pardonné instantanément.",
    },
    stats: [
      { label: "Ponctualité", value: 4 },
      { label: "Charme", value: 88 },
    ],
    flavor: "Il était « juste à côté ». De chez lui.",
  },
  {
    id: "papier-recycle",
    name: "Le Papier Cadeau Recyclé",
    kind: "card",
    scene: "foret",
    category: "Astuce",
    emoji: "🎀",
    power: {
      name: "Écolo malgré lui",
      text: "Le papier de l'an dernier, repassé avec soin. L'ancien scotch est encore là.",
    },
    flavor: "Ce n'est pas de la radinerie, c'est de l'économie circulaire.",
  },
];

const FROST_CARDS: Draft[] = [
  {
    id: "chien-voleur-de-dinde",
    name: "Le Chien Voleur de Dinde",
    kind: "card",
    scene: "givre",
    category: "Animal",
    emoji: "🐕",
    power: {
      name: "Opération Marrons",
      text: "Dérobe une cuisse de dinde sans être vu. Regard innocent garanti.",
    },
    stats: [
      { label: "Furtivité", value: 95 },
      { label: "Culpabilité", value: 0 },
      { label: "Gourmandise", value: 100 },
    ],
    flavor: "Quand on a retrouvé la dinde, il dormait. Soi-disant.",
  },
  {
    id: "karaoke-de-minuit",
    name: "Le Karaoké de Minuit",
    kind: "card",
    scene: "givre",
    category: "Soirée",
    emoji: "🎤",
    power: {
      name: "All I Want for Christmas",
      text: "Force toute la tablée à chanter faux pendant 3 minutes 54.",
    },
    stats: [
      { label: "Justesse", value: 11 },
      { label: "Enthousiasme", value: 100 },
    ],
    flavor: "Quelque part, une diva a senti une perturbation dans la Force.",
  },
  {
    id: "photo-de-famille",
    name: "La Photo de Famille",
    kind: "card",
    scene: "givre",
    category: "Souvenir",
    emoji: "📸",
    power: {
      name: "Retardateur 10 secondes",
      text: "Le photographe court, trébuche, et rate la photo. Encore.",
    },
    flavor: "Prise 37 fois. Quelqu'un a toujours les yeux fermés.",
  },
];

const BAKERY_CARDS: Draft[] = [
  {
    id: "wifi-de-mamie",
    name: "Le Wifi de Mamie",
    kind: "card",
    scene: "boulangerie",
    category: "Mythe",
    emoji: "📶",
    power: {
      name: "Mot de passe introuvable",
      text: "Le code est sur un papier, dans un tiroir, sous un autre papier.",
    },
    stats: [
      { label: "Débit", value: 2 },
      { label: "Mystère", value: 100 },
    ],
    flavor: "Le dernier à l'avoir trouvé n'en parle plus jamais.",
  },
  {
    id: "renne-disparu",
    name: "Le Renne Disparu",
    kind: "card",
    scene: "boulangerie",
    category: "Créature",
    emoji: "🦌",
    power: {
      name: "Nez lumineux",
      text: "Illumine la pièce entière. Le Père Noël le cherche toujours.",
    },
    stats: [
      { label: "Luminosité", value: 100 },
      { label: "Discrétion", value: 0 },
    ],
    flavor: "Aperçu pour la dernière fois près du buffet des desserts.",
  },
  {
    id: "dernier-chocolat",
    name: "Le Dernier Chocolat",
    kind: "card",
    scene: "boulangerie",
    category: "Trésor",
    emoji: "🍫",
    power: {
      name: "Tension maximale",
      text: "Tout le monde le veut, personne ne le prend. Sauf toi, à 3 h du matin.",
    },
    stats: [
      { label: "Convoitise", value: 100 },
      { label: "Espérance de vie", value: 1 },
    ],
    flavor: "La boîte était vide. Sauf lui. Il attendait son heure.",
  },
];

const PERSON_TEMPLATES = [
  {
    emoji: "👑",
    power: {
      name: "Rire contagieux",
      text: "Fait rire toute la table, même le Tonton du Débat.",
    },
  },
  {
    emoji: "🌟",
    power: {
      name: "Câlin critique",
      text: "Restaure 100 points de bonne humeur à tous les alliés.",
    },
  },
  {
    emoji: "🦊",
    power: {
      name: "Œil de lynx",
      text: "Repère le cadeau parfait à trois kilomètres.",
    },
  },
  {
    emoji: "💃",
    power: {
      name: "Danse interdite",
      text: "Déclenche une piste de danse spontanée au milieu du salon.",
    },
  },
  {
    emoji: "🍪",
    power: {
      name: "Cuisine étoilée",
      text: "Transforme des restes en festin. Personne ne sait comment.",
    },
  },
  {
    emoji: "⭐",
    power: {
      name: "Bonne étoile",
      text: "Rend chaque Noël un peu plus lumineux. Effet permanent.",
    },
  },
] as const;

const PEOPLE: Draft[] = PARTICIPANTS.map((p, i) => {
  const template = PERSON_TEMPLATES[i % PERSON_TEMPLATES.length];
  return {
    id: `legende-${p.id}`,
    name: p.name,
    kind: "person",
    emoji: template?.emoji,
    power: template?.power,
    stats: [
      { label: "Prestige", value: 100 },
      { label: "Mérite un cadeau", value: 100 },
    ],
    flavor: `On raconte qu'un Noël sans ${p.name} n'est qu'un mardi ordinaire.`,
    participantId: p.id,
  };
});

async function main() {
  const target = path.join(process.cwd(), "content", "cards.json");
  const force = process.argv.includes("--force");

  if (existsSync(target) && !force) {
    console.error(
      "✋ content/cards.json existe déjà. Relance avec `pnpm seed --force` pour l'écraser.",
    );
    process.exitCode = 1;
    return;
  }

  const drafts = [
    ...HOME_CARDS,
    ...FOREST_CARDS,
    ...FROST_CARDS,
    ...BAKERY_CARDS,
    ...PEOPLE,
  ];
  const file: CatalogFile = {
    version: 1,
    cards: drafts.map((card, i) => ({ ...card, number: i + 1 })),
  };

  const parsed = catalogFileSchema.safeParse(file);
  if (!parsed.success) {
    console.error(z.prettifyError(parsed.error));
    process.exitCode = 1;
    return;
  }

  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, `${JSON.stringify(parsed.data, null, 2)}\n`, "utf8");
  console.log(
    `✦ ${file.cards.length} cartes écrites dans content/cards.json (dont ${PEOPLE.length} habitants).`,
  );
}

main();
