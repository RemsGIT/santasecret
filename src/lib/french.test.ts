import { describe, expect, it } from "vitest";
import { de, queBefore } from "./french";

describe("de()", () => {
  it("élide devant une voyelle ou un h", () => {
    expect(de("Inès")).toBe("d'Inès");
    expect(de("Hugo")).toBe("d'Hugo");
    expect(de("Émile")).toBe("d'Émile");
  });
  it("garde « de » devant une consonne", () => {
    expect(de("Léa")).toBe("de Léa");
    expect(de("Zoé")).toBe("de Zoé");
  });
});

describe("queBefore()", () => {
  it("élide devant une voyelle ou un h", () => {
    expect(queBefore("Axoulle")).toBe("qu'");
    expect(queBefore("Hugo")).toBe("qu'");
  });
  it("garde « que » devant une consonne", () => {
    expect(queBefore("Marco")).toBe("que ");
  });
});
