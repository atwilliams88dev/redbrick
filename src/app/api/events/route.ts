import { NextResponse } from 'next/server'
import { dateIsBooked, saveEventRequest, type EventRequest } from '../../../lib/event-notion'
import { estimate, validEventDate } from '../../events/pricing'
import { sendEventAlert } from '../../../lib/event-email'

export const dynamic = 'force-dynamic'
const reply = (body: object, status = 200) => NextResponse.json(body, { status, headers: { 'Cache-Control': 'no-store' } })
const unavailable = () => reply({ error: 'Online requests are temporarily unavailable. Please call Redbrick to check your date.' }, 503)

export async function GET(request: Request) {
  const date = new URL(request.url).searchParams.get('date') ?? ''
  if (!validEventDate(date)) return reply({ error: 'Choose a valid date today or later.' }, 400)
  try { return reply({ available: !(await dateIsBooked(date)) }) }
  catch { return unavailable() }
}

export async function POST(request: Request) {
  const origin = request.headers.get('origin')
  const requestUrl = new URL(request.url)
  // Next's development server can use its bind address (0.0.0.0) internally
  // while the browser uses localhost. Allow only local aliases on the same port.
  const allowedOrigins = new Set([requestUrl.origin])
  if (process.env.NODE_ENV === 'development' && ['0.0.0.0', 'localhost', '127.0.0.1', '[::1]'].includes(requestUrl.hostname)) {
    for (const host of ['localhost', '127.0.0.1', '[::1]']) {
      allowedOrigins.add(`${requestUrl.protocol}//${host}${requestUrl.port ? `:${requestUrl.port}` : ''}`)
    }
  }
  if (!origin || !allowedOrigins.has(origin)) return reply({ error: 'Please submit through the event request page.' }, 403)
  let input: EventRequest
  try {
    const raw = await request.text()
    if (raw.length > 12000) return reply({ error: 'Your request is too long.' }, 413)
    const data = JSON.parse(raw)
    if (data.website) return reply({ error: 'Unable to submit this request.' }, 400)
    for (const key of ['name', 'email', 'phone', 'date', 'type', 'location', 'notes']) {
      if (typeof data[key] !== 'string') throw new Error('Complete your contact and event details.')
      data[key] = data[key].trim()
    }
    if (!data.name || data.name.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email) || data.email.length > 254 || data.phone.length > 40) throw new Error('Enter a name and valid contact details.')
    if (!validEventDate(data.date)) throw new Error('Choose a valid date today or later.')
    if (!['At Redbrick', 'Off-site catering'].includes(data.type)) throw new Error('Choose an event type.')
    if (!Number.isInteger(data.guests) || data.guests < 1 || data.guests > 10000) throw new Error('Enter a valid guest count.')
    if (data.location.length > 500 || data.notes.length > 1500 || (data.type === 'Off-site catering' && !data.location)) throw new Error('Add the catering address and keep notes under 1,500 characters.')
    estimate(data.quantities, data.hours)
    input = data
  } catch (error) {
    return reply({ error: error instanceof Error && !(error instanceof TypeError) && !(error instanceof SyntaxError) ? error.message : 'Please check your event details.' }, 400)
  }
  try {
    // Check again at submission, even if the browser previously found this date free.
    if (await dateIsBooked(input.date)) return reply({ error: 'This date is booked for both private events and catering. Please choose another date.' }, 409)
    const page = await saveEventRequest(input)
    // The booking request is already saved. An email failure must not prompt
    // the customer to resubmit and create a duplicate request.
    try {
      const alert = await sendEventAlert(input, page.id)
      if (alert !== 'sent') console.error(`Event alert ${alert}; review Notion request ${page.id}`)
    } catch { console.error(`Event alert failed; review Notion request ${page.id}`) }
    return reply({ received: true }, 201)
  } catch { return unavailable() }
}
