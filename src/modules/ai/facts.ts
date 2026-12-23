import type { PoolClient } from 'pg'
import { hidePrivate } from './checks.ts'

export type Context = {
  lastSeq: number
  /** Goes up whenever a fact changes, so an old draft can be recognised. */
  factsRev: number
  history: { sender: 'buyer' | 'seller'; text: string }[]
  /** What the buyer wrote since the seller last answered. Empty when no answer is due. */
  unanswered: string
  facts: Record<string, string>
}

const rupees = (paise: string | number) => '₹' + (Number(paise) / 100).toLocaleString('en-IN')
const day = (d: Date) => d.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', timeZone: 'Asia/Kolkata' })

const STAGE: Record<string, string> = {
  pending_payment: 'waiting for the advance payment', confirmed: 'booked, cutting not started yet', in_progress: 'being stitched',
  ready: 'ready for pickup', handed_over: 'handed over', completed: 'completed', expired: 'expired without payment', cancelled: 'cancelled',
}

// The same stages for replies in Hindi and Telugu. Wording still needs a native speaker's check.
const STAGE_HI: Record<string, string> = {
  pending_payment: 'advance payment ka wait kar raha hai', confirmed: 'book ho chuka hai, cutting abhi shuru nahi hui', in_progress: 'silai mein hai',
  ready: 'pickup ke liye ready hai', handed_over: 'aapko de diya gaya hai', completed: 'poora ho chuka hai', expired: 'payment na hone se band ho gaya hai', cancelled: 'cancel ho chuka hai',
}
const STAGE_TE: Record<string, string> = {
  pending_payment: 'advance payment kosam wait chestondi', confirmed: 'book ayyindi, cutting inka start avvaledu', in_progress: 'stitching lo undi',
  ready: 'pickup ki ready ga undi', handed_over: 'meeku ichchesam', completed: 'poorthi ayyindi', expired: 'payment raananduku close ayyindi', cancelled: 'cancel ayyindi',
}

/** Everything the AI may use. It is told only the names of the facts. Our code puts the values in afterwards. */
export async function readContext(db: PoolClient, chatId: string): Promise<Context | undefined> {
  const chat = (await db.query(`select c.last_seq, c.facts_rev + s.facts_rev facts_rev, s.name store, s.area_label, s.city, o.state, o.due_at, o.total_paise, o.paid_paise, o.cash_paise,
      (select string_agg(title, ', ' order by title) from order_items where order_id = o.id) items,
      q.status quote_status, q.total_paise quote_total, q.advance_paise quote_advance, q.expires_at
    from chats c join stores s on s.id = c.store_id left join orders o on o.id = c.order_id left join quotes q on q.id = c.quote_id
    where c.id = $1`, [chatId])).rows[0]
  if (!chat) return undefined
  const facts: Record<string, string> = { store_name: chat.store, area: `${chat.area_label}, ${chat.city}` }

  if (chat.state) {
    const balance = chat.total_paise - chat.paid_paise - chat.cash_paise
    facts.order_status = STAGE[chat.state]!
    facts.order_status_hi = STAGE_HI[chat.state]!
    facts.order_status_te = STAGE_TE[chat.state]!
    facts.item = chat.items
    facts.order_total = rupees(chat.total_paise)
    if (!['expired', 'cancelled'].includes(chat.state)) {
      facts.amount_paid = rupees(chat.total_paise - balance)
      facts.balance = rupees(balance)
      // A date that has already passed is not a promise the AI may repeat.
      if (['confirmed', 'in_progress'].includes(chat.state) && chat.due_at > new Date()) facts.ready_date = day(chat.due_at)
    }
  } else if (chat.quote_status === 'sent' && chat.expires_at > new Date()) {
    facts.quote_total = rupees(chat.quote_total)
    facts.quote_advance = rupees(chat.quote_advance)
    facts.quote_valid_until = day(chat.expires_at)
  }
  for (const a of (await db.query('select topic, body from store_answers')).rows) facts[`answer_${a.topic}`] = a.body

  const rows = (await db.query('select sender, body from messages where chat_id = $1 order by seq desc limit 12', [chatId])).rows
  const answered = rows.findIndex(m => m.sender === 'seller')
  const unanswered = rows.slice(0, answered < 0 ? rows.length : answered).reverse().map(m => m.body).join('\n')
  return { lastSeq: chat.last_seq, factsRev: chat.facts_rev, facts, unanswered, history: rows.reverse().map(m => ({ sender: m.sender, text: hidePrivate(m.body) })) }
}
