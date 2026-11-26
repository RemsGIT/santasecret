import { defineParticipants } from "@/lib/participants";

/**
 * ✦ La liste des participants au Secret Santa.
 *
 * - `id`         : identifiant unique (minuscules, chiffres, tirets), utilisé dans l'URL.
 * - `name`       : le nom affiché sur l'accueil et sur les cartes.
 * - `exclusions` : les personnes que ce participant ne peut PAS tirer.
 *                  Les exclusions sont à sens unique : pour un couple,
 *                  chacun doit lister l'autre.
 *
 * Le nombre de personnes peut être pair ou impair : chacun offre un cadeau
 * et en reçoit exactement un.
 *
 * ⚠︎ Modifier cette liste après le tirage invalide la répartition :
 *   l'accueil proposera alors de réinitialiser le jeu.
 */
export const PARTICIPANTS = defineParticipants([
  { id: "axelle", name: "Axoulle", exclusions: ["marco"] },
  { id: "marco", name: "Marco", exclusions: ["axelle"] },
  { id: "remy", name: "Rems", exclusions: ["aurelie"] },
  { id: "aurelie", name: "Aurélie", exclusions: ["remy"] },
  { id: "cyril", name: "Cyril", exclusions: ["louise"] },
  { id: "louise", name: "Louise", exclusions: ["cyril"] },
  { id: "mattei", name: "Mattei" },
]);

export type ParticipantId = (typeof PARTICIPANTS)[number]["id"];

export function getParticipant(id: string) {
  return PARTICIPANTS.find((p) => p.id === id);
}
