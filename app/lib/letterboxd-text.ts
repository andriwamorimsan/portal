const namedEntities: Record<string, string> = {
  amp: "&",
  apos: "'",
  gt: ">",
  lt: "<",
  quot: '"',
};

export function cleanLetterboxdText(value: string) {
  return value
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/<[^>]*>/g, " ")
    .replace(/&(#x[\da-f]+|#\d+|amp|quot|apos|lt|gt);/gi, (entity, reference: string) => {
      if (!reference.startsWith("#")) {
        return namedEntities[reference.toLowerCase()] ?? entity;
      }

      const codePoint = reference[1].toLowerCase() === "x"
        ? Number.parseInt(reference.slice(2), 16)
        : Number.parseInt(reference.slice(1), 10);
      if (codePoint > 0 && codePoint <= 0x10ffff && !(codePoint >= 0xd800 && codePoint <= 0xdfff)) {
        return String.fromCodePoint(codePoint);
      }
      return "\uFFFD";
    })
    .replace(/\s+/g, " ")
    .trim();
}
