import { describe, expect, it } from "vitest";
import { previewReply } from "../../src/lib/pedagogy/preview";
import { lessons } from "../../src/lib/pedagogy/lessons";

describe("local tutor preview", () => {
  it.each(lessons)("matches $id", ({ id, prompt, definition }) => {
    const result = previewReply(prompt, "fr");
    expect(result.topic).toBe(id);
    expect(result.text).toContain(definition);
  });
  it("uses Darija with a French exam definition", () => {
    expect(previewReply("TCP et UDP", "darija").text).toContain("kay3ti");
    expect(previewReply("TCP et UDP", "darija").text).toContain("Définition pour l’examen");
  });
  it("changes strategy when the student is confused", () => {
    const result = previewReply("Mfhmtch", "fr", "osi");
    expect(result.text).toContain("Imagine sept équipes");
    expect(result.topic).toBe("osi");
  });
  it("supports accent-insensitive follow-ups", () => {
    expect(previewReply("Définition", "darija", "switch-hub").text).toBe(lessons[1].definition);
    expect(previewReply("Un exemple", "fr", "encapsulation").text).toBe(lessons[3].example.fr);
  });
  it("does not claim unsupported answers or unrelated topics", () => {
    expect(previewReply("Explique VLAN", "fr", "osi").text).toContain("démonstration locale");
    expect(previewReply("OSI et TCP", "fr").text).toContain("démonstration locale");
    expect(previewReply("mfhmtch", "fr").topic).toBeUndefined();
  });
  it("qualifies unknown unicast flooding", () => {
    expect(previewReply("switch", "fr").text).toContain("même VLAN");
  });
});
