// Who may do what in a shop. Every screen and every assistant tool asks here, so the rule lives in one place.
// The database adds a second wall: a request can only ever touch its own shop's rows.
import { AppError } from './db.ts'

export type Role = 'owner' | 'helper'
export type Member = { storeId: string; userId: string; role: Role }

const RULES = {
  reply: ['owner', 'helper'],          // read chats, approve and send replies
  see_orders: ['owner', 'helper'],
  move_orders: ['owner', 'helper'],    // measurements, start, ready, fabric received, hand over
  see_money: ['owner'],                // totals, who owes, customer spending
  record_cash: ['owner'],
  handle_money: ['owner'],             // quotes, price changes, cancelling, refunds, checking a payment
  edit_shop: ['owner'],                // prices, items, stock, saved answers, dates, helpers
} satisfies Record<string, Role[]>
export type Action = keyof typeof RULES

export const may = (who: Member, action: Action) => (RULES[action] as Role[]).includes(who.role)
export function allow(who: Member, action: Action) { if (!may(who, action)) throw new AppError('OWNER_ONLY', 403) }
