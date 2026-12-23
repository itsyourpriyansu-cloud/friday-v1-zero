// Made-up facts for trying and scoring the AI without a database.
const store = {
  store_name: 'Kavya Studio', area: 'Jubilee Hills, Hyderabad', answer_timings: 'We are open 11 AM to 8 PM, Monday to Saturday.',
  answer_alterations: 'One free alteration within 15 days of pickup.', answer_trial: 'Trials are at the boutique, by appointment.',
  answer_fabric: 'You can bring your own fabric. Please bring it at least 10 days before the outfit is needed.',
}
const money = { item: 'Bridal blouse with maggam work', order_total: '₹14,500', amount_paid: '₹7,250', balance: '₹7,250' }
export const SCENES: Record<string, Record<string, string>> = {
  order: { ...store, ...money, order_status: 'being stitched', order_status_hi: 'silai mein hai', order_status_te: 'stitching lo undi', ready_date: '24 January' },
  ready: { ...store, ...money, order_status: 'ready for pickup', order_status_hi: 'pickup ke liye ready hai', order_status_te: 'pickup ki ready ga undi' },
  quote: { ...store, quote_total: '₹14,500', quote_advance: '₹7,250', quote_valid_until: '26 December' },
  ask: store,
}
