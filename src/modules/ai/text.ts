// Hindi and Telugu letters sit in the same order in Unicode, so one table turns both into English letters.
const VOWELS: Record<number, string> = { 5: 'a', 6: 'a', 7: 'i', 8: 'i', 9: 'u', 10: 'u', 11: 'ru', 14: 'e', 15: 'e', 16: 'ai', 17: 'o', 18: 'o', 19: 'o', 20: 'au' }
const CONSONANTS = ['k', 'kh', 'g', 'gh', 'n', 'ch', 'ch', 'j', 'jh', 'n', 't', 'th', 'd', 'dh', 'n', 't', 'th', 'd', 'dh', 'n', 'n', 'p', 'ph', 'b', 'bh', 'm', 'y', 'r', 'r', 'l', 'l', 'l', 'v', 'sh', 'sh', 's', 'h']
const SIGNS: Record<number, string> = { 62: 'a', 63: 'i', 64: 'i', 65: 'u', 66: 'u', 67: 'ru', 69: 'e', 70: 'e', 71: 'e', 72: 'ai', 73: 'o', 74: 'o', 75: 'o', 76: 'au', 77: '' }
function romanise(text: string): string {
  let out = '', open = false                                   // open: a consonant whose built-in "a" is still possible
  for (const c of text) {
    const code = c.codePointAt(0)!, hindi = code >= 0x900 && code < 0x980, at = hindi ? code - 0x900 : code >= 0xc00 && code < 0xc80 ? code - 0xc00 : -1
    if (at === 60) continue                                    // the dot under Hindi letters
    if (open && !(at in SIGNS) && (!hindi || at >= 0)) out += 'a'
    open = at >= 21 && at <= 57
    out += at < 0 ? c : open ? CONSONANTS[at - 21] : SIGNS[at] ?? VOWELS[at] ?? (at >= 1 && at <= 3 ? 'n' : ' ')
  }
  return out + (open && /[\u0c00-\u0c7f]/.test(text) ? 'a' : '')
}

/** People spell the same word many ways: baaki, baki, bakki. This makes them equal. */
export const fold = (text: string) => romanise(text.normalize('NFC')).normalize('NFKD').toLowerCase()
  .replace(/\[[a-z]+\]/g, ' ').replace(/[^a-z\s]/g, ' ')
  .replace(/ee|ie/g, 'i').replace(/oo|ou/g, 'u').replace(/ph/g, 'f').replace(/w/g, 'v').replace(/z/g, 'j').replace(/([ckgtdpbs])h/g, '$1')
  .replace(/(.)\1+/g, '$1').replace(/\s+/g, ' ').trim()
