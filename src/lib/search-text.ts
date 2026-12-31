/**
 * A text as a search compares it: lower case, without the marks of Vietnamese, and `đ` as `d`, so "dong" finds "Đồng" and
 * "ao" finds "Áo", whether the marks were typed as one letter or apart. One character of the text (as NFC) gives one here,
 * so a place found in one is the same place in the other.
 */
export const foldText = (text: string): string =>
  Array.from(text.normalize('NFC'), (char) => {
    const plain = char.normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/giu, 'd').toLowerCase()
    return plain.length === char.length ? plain : char
  }).join('')

/** Whether `text` holds every word of `query`, in any order, whatever the case and the marks. */
export function matchesText(text: string, query: string): boolean {
  const folded = foldText(text)
  return foldText(query).split(/\s+/u).every((word) => folded.includes(word))
}
