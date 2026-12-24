// Plain rules around the AI. No AI in this file, so the same text always gets the same answer.

/** Hides private details before the AI reads a message. */
export function hidePrivate(text: string): string {
  return text
    .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, '[email]')
    .replace(/\b[\w.-]+@[a-z]{2,}\b/gi, '[upi]')
    .replace(/(?:https?:\/\/|www\.)\S+/gi, '[link]')
    .replace(/\+?\p{Nd}(?:[\s().-]{0,2}\p{Nd}){7,}/gu, '[phone]')
    .replace(/\b(?:flat|plot|house|door|apartment|h\.?\s?no|d\.?\s?no)\b\.?\s*(?:no\.?|number)?\s*[:#-]?\s*[\p{Nd}][^,.\n]*(?:,[^,.\n]*){0,2}/giu, '[address]')
    .replace(/\b(?:otp|pin|code)\b\D{0,12}\p{Nd}{4,8}/giu, '[code]')
    .replace(/\p{Nd}{6,}/gu, '[number]')
}

// Money back, discounts, complaints, date changes, allergies and "are you a bot?" always go to the seller. English, Hindi, Telugu.
const SELLER_ONLY = new RegExp([
  'refund', 'money back', 'pais[ae] .{0,12}(?:wapas|vapas|wapis)', '(?:wapas|vapas|wapis) .{0,12}pais[ae]', 'dabbu(?:lu)? (?:venakki|return)', 'return', 'exchange', 'cancel',
  'discount', 'reduce', 'less(?:er)? price', 'best price', 'negotiat', 'kam (?:kar|kijiye|hoga)', 'takkuva', 'taggin', 'free',
  'complain', 'consumer', 'police', 'fraud', 'cheat', 'worst', 'damage', 'torn', 'stain', 'defect', 'wrong', 'mistake', 'phat',
  'broken?\\b', 'toot g', 'virig', 'rude', 'blurr?', 'melted', 'spoil', 'stale\\b', 'smell', 'horrible', 'terrible', 'disappoint', 'pathetic', 'bekaa?r',
  'chiri(?:gi|ni)', 'kharab', 'galat', 'tappu', 'loose', 'tight', '(?:not|nahi|sahi nahi) .{0,12}fit', 'fitting sahi', 'fitting .{0,12}(?:ledu|nahi|not|bad)',
  'urgent', 'jaldi', 'earl(?:y|ier)', 'tondara', 'tvaraga', 'mundu(?:ga)? kavali', 'pehle chahiye', 'postpone', 'change .{0,15}date',
  // Food and skin safety: a wrong answer could hurt someone.
  'allerg', 'diabet', 'sugar ?free', 'pregnan', 'itch', 'rash(?:es)?\\b', 'infection', 'swell', 'burn(?:t|s|ing)\\b', '(?<!(?:candle|diya|lamp|wick|incense).{0,15})burn\\b',
  'real person', 'human', 'robot', 'bot\\b', 'chat ?gpt', 'insaan',
].map(w => `\\b${w}`).join('|'), 'i')
export const sellerOnly = (text: string) => SELLER_ONLY.test(text)

const BLANK = /\{\{\s*([a-z_]+)\s*\}\}/g
const BLANK_ONCE = new RegExp(BLANK.source)
const NUMBER_WORDS = /\b(?:two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|thousand|lakhs?|crores?|hazaa?r|hajar|sau|vela?|veyyi|vand[ae]|nooru|zero|nil|half|double|aadha|sagam|complimentary)\b/i
const DATES = /\b(?:today|tomorrow|tonight|day after|next week|aaj|kal|parso|ee ?roju|repu|ellundi|(?:mon|tues|wednes|thurs|fri|satur|sun)days?|(?:som|mangal|budh|guru|shukra|shani|ravi)vaar|(?:january|february|march|april|june|july|august|september|october|november|december))\b/i
const PROMISES = /\b(?:definitely|guarantee[ds]?|100 ?%|promise|surely|pakka|zaroor|tappakunda|khachitanga|free|muft|uchitam?ga?|discount|refund|cash ?back|offer|compensat\w*)\b/i
// "Is ready" or "yes" can be false even beside a true date. The stage may only come from {{order_status}}.
const CLAIMS = /^\W*(?:yes|no|yeah|haa?n|nahi|avunu|ledu|kaadu)\b|\b(?:is|are|was) (?:now |already |almost )?(?:ready|done|finished|completed?|delivered|shipped|dispatched|available|possible)\b(?! (?:by|on|around)\b)|\b(?:ready|tayyaa?r|done) (?:hai|hain|undi|unnayi)\b|\b(?:ayyindi|ayipoyindi|ho ?ga(?:ya|ye|yi|i))\b/i

export type Checked = { ok: true; body: string } | { ok: false; reason: string }

/** Refuses any number, date or promise the AI wrote itself, then fills its {{blanks}} from the database. */
export function checkAndFill(template: string, facts: Record<string, string>): Checked {
  const no = (reason: string): Checked => ({ ok: false, reason })
  const words = template.normalize('NFKC').replace(/[\p{Cf}]/gu, '').trim()
  const own = words.replace(BLANK, ' ')
  if (!words) return no('EMPTY')
  if (words.length > 600) return no('TOO_LONG')
  if (/[{}]/.test(own)) return no('BROKEN_BLANK')
  if (/[\p{N}]/u.test(own) || NUMBER_WORDS.test(own)) return no('OWN_NUMBER')
  if (/[₹$€£]|\b(?:rs|inr|rupees?|rupaye|rupayalu)\b/i.test(own)) return no('OWN_PRICE')
  if (DATES.test(own)) return no('OWN_DATE')
  if (PROMISES.test(own)) return no('PROMISE')
  if (/https?:|www\.|@|\[(?:email|upi|link|phone|address|code|number)\]/i.test(own)) return no('PRIVATE_OR_LINK')
  for (const [, name] of words.matchAll(BLANK)) if (!Object.hasOwn(facts, name!)) return no('UNKNOWN_FACT')
  // Without a fact, the AI is only guessing in nice words.
  if (!BLANK_ONCE.test(words)) return no('NO_FACT')
  if (CLAIMS.test(own)) return no('OWN_CLAIM')
  // A confused model lists everything it knows. Two real answers need four facts at most.
  if (new Set(Array.from(words.matchAll(BLANK), m => m[1]).filter(name => name !== 'buyer_name')).size > 4) return no('TOO_MANY_FACTS')
  return { ok: true, body: words.replace(BLANK, (_, name: string) => facts[name]!) }
}
