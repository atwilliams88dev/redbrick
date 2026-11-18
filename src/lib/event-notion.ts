import { estimate, money, type Quantities } from '../app/events/pricing'

export const EVENTS_DATA_SOURCE = '41cf8678-4370-8154-bb66-000b09b32802'

async function notion(path: string, body: object) {
  const token = process.env.NOTION_EVENTS_TOKEN
  if (!token) throw new Error('Events connection is not configured')
  const response = await fetch(`https://api.notion.com/v1/${path}`, {
    method: 'POST', cache: 'no-store', signal: AbortSignal.timeout(15000),
    headers: { Authorization: `Bearer ${token}`, 'Notion-Version': '2025-09-03', 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!response.ok) throw new Error(`Events service returned ${response.status}`)
  return response.json()
}

export async function dateIsBooked(date: string) {
  // Deliberately do not filter by event type: both types share the whole day.
  // Overlap also covers an owner entering a multi-day date range in Notion.
  let cursor: string | undefined
  do {
    const result = await notion(`data_sources/${EVENTS_DATA_SOURCE}/query`, {
      filter: { property: 'Status', select: { equals: 'Approved' } },
      page_size: 100, ...(cursor ? { start_cursor: cursor } : {}),
    })
    for (const row of result.results) {
      const event = row.properties['Event Date']?.date
      if (!event?.start) continue
      const start = event.start.slice(0, 10)
      const end = (event.end ?? event.start).slice(0, 10)
      if (date >= start && date <= end) return true
    }
    cursor = result.has_more ? result.next_cursor : undefined
  } while (cursor)
  return false
}

export type EventRequest = {
  name: string; email: string; phone: string; date: string; type: 'At Redbrick' | 'Off-site catering';
  guests: number; hours: number; location: string; notes: string; quantities: Quantities;
}

export async function saveEventRequest(input: EventRequest) {
  const price = estimate(input.quantities, input.hours)
  const text = (content: string) => ({ rich_text: content ? [{ text: { content } }] : [] })
  // Calculate prices on the server; never trust a submitted total or status.
  return await notion('pages', {
    parent: { type: 'data_source_id', data_source_id: EVENTS_DATA_SOURCE },
    properties: {
      Name: { title: [{ text: { content: input.name } }] },
      'Event Date': { date: { start: input.date } },
      Status: { select: { name: 'Pending' } },
      'Event Type': { select: { name: input.type } },
      Guests: { number: input.guests }, Hours: { number: input.hours },
      Email: { email: input.email }, Phone: { phone_number: input.phone || null },
      Location: text(input.type === 'At Redbrick' ? 'Redbrick Coffee & Deli' : input.location),
      Notes: text(input.notes),
      Order: text(price.lines.filter(item => item.quantity).map(item => `${item.quantity} × ${item.name}: ${money(item.total)} total`).join('\n')),
      'Food Total': { number: price.food / 100 }, 'Event Charge': { number: price.labor / 100 }, Estimate: { number: price.total / 100 },
    },
  })
}
