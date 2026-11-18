import { estimate, money } from '../app/events/pricing'
import type { EventRequest } from './event-notion'

export const EVENT_ALERT_RECIPIENT = 'info@redbrick618.com'

export async function sendEventAlert(input: EventRequest, pageId: string): Promise<'sent' | 'not_configured' | 'failed'> {
  const key = process.env.RESEND_API_KEY
  const from = process.env.EVENTS_EMAIL_FROM
  if (!key || !from) return 'not_configured'
  const price = estimate(input.quantities, input.hours)
  const text = [
    'A new Redbrick event request is awaiting review in Notion.',
    'This request is Pending, not a confirmed booking.',
    '',
    `Customer: ${input.name}`,
    `Email: ${input.email}`,
    `Phone: ${input.phone || 'Not provided'}`,
    `Requested date: ${input.date}`,
    `Event type: ${input.type}`,
    `Guests: ${input.guests}`,
    `Duration: ${input.hours} hours`,
    `Location: ${input.type === 'At Redbrick' ? 'Redbrick Coffee & Deli' : input.location}`,
    '',
    'Menu:',
    ...price.lines.filter(item => item.quantity).map(item => `${item.quantity} × ${item.name}: ${money(item.total)}`),
    `Food & drinks: ${money(price.food)}`,
    `Staffed event charge: ${money(price.labor)}`,
    `Estimated total before tax: ${money(price.total)}`,
    '',
    `Customer notes: ${input.notes || 'None'}`,
    '',
    `Review in Notion: https://www.notion.so/${pageId.replaceAll('-', '')}`,
    'Check the approved calendar before approving; both event types share one date.',
  ].join('\n')

  // Await delivery acceptance before returning; serverless processes may end
  // after the response. A stable key prevents duplicate emails on retries.
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST', signal: AbortSignal.timeout(8000),
        headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', 'Idempotency-Key': `event-request/${pageId}` },
        body: JSON.stringify({ from, to: [EVENT_ALERT_RECIPIENT], reply_to: input.email, subject: `New Redbrick event request — ${input.date}`, text }),
      })
      if (response.ok) return 'sent'
      if (response.status !== 429 && response.status < 500) return 'failed'
    } catch { /* Retry transient errors without logging customer data or secrets. */ }
  }
  return 'failed'
}
