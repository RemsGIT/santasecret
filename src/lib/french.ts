/** Le prénom commence-t-il par une voyelle ou un h (élision) ? */
function elides(name: string) {
  return /^[aeiouyhàâäéèêëîïôöùûüÿæœ]/i.test(name);
}

/** « de Léa », « d'Inès », « d'Hugo » : élision devant une voyelle ou un h. */
export function de(name: string) {
  return elides(name) ? `d'${name}` : `de ${name}`;
}

/** « que Léa », « qu'Inès » : le mot seul, à placer devant le prénom. */
export function queBefore(name: string) {
  return elides(name) ? "qu'" : "que ";
}
