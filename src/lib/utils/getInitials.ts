const segmenter = new Intl.Segmenter();

/** Keeps accents and emoji whole, where charAt(0) would return only a part of them. */
function getFirstCharacter(word: string): string {
  const [firstSegment] = segmenter.segment(word);

  return firstSegment?.segment ?? '';
}

/** Returns up to two initials for an avatar: "Ada Lovelace" becomes "AL". */
export function getInitials(name: string): string {
  const words = name.trim().split(/\s+/);
  const firstWord = words.at(0) ?? '';
  const lastWord = words.length > 1 ? (words.at(-1) ?? '') : '';

  return `${getFirstCharacter(firstWord)}${getFirstCharacter(lastWord)}`.toUpperCase();
}
