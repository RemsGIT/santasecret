export type Participant<Id extends string = string> = {
  /** Identifiant unique en minuscules, utilisé dans les URLs (ex : "lea"). */
  readonly id: Id;
  /** Nom affiché. */
  readonly name: string;
  /** Les personnes que ce participant ne doit PAS tirer. */
  readonly exclusions?: readonly Id[];
};

/**
 * Déclare la liste des participants, avec des exclusions typées :
 * une faute de frappe dans un id d'exclusion est une erreur TypeScript.
 */
export function defineParticipants<const Id extends string>(
  list: readonly {
    readonly id: Id;
    readonly name: string;
    readonly exclusions?: readonly NoInfer<Id>[];
  }[],
): readonly Participant<Id>[] {
  return list;
}

/** Empreinte stable de la configuration du tirage (ids + exclusions, pas les noms). */
export function configHash(participants: readonly Participant[]): string {
  const canonical = [...participants]
    .map((p) => `${p.id}:${[...(p.exclusions ?? [])].sort().join(",")}`)
    .sort()
    .join("|");
  let hash = 0x811c9dc5;
  for (let i = 0; i < canonical.length; i++) {
    hash ^= canonical.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(36);
}
