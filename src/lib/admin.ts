/** Ouvre le panneau organisateur (écouté par <SecretGate />). */
export const ADMIN_EVENT = "ldn:admin";

export function openAdmin() {
  window.dispatchEvent(new Event(ADMIN_EVENT));
}

export const KONAMI = [
  "ArrowUp",
  "ArrowUp",
  "ArrowDown",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "ArrowLeft",
  "ArrowRight",
  "b",
  "a",
] as const;
