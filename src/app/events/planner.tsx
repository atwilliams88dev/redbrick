'use client'

import { useEffect, useState, type FormEvent } from 'react'
import { ArrowRight, CalendarDays, CheckCircle2, Lightbulb, Minus, Plus } from 'lucide-react'
import { EMPTY_ORDER, EVENT_ITEMS, estimate, localToday, money, maxQuantity, type Quantities } from './pricing'
import { PHONE_DISPLAY, PHONE_HREF } from '../site-data'

const inputClass = 'mt-2 w-full rounded-xl border border-stone-300 bg-white px-4 py-3 text-base font-normal focus:outline-2 focus:outline-offset-2 focus:outline-red-900'
const cardClass = 'rounded-3xl border border-red-900/10 bg-white p-6 sm:p-8'
type Availability = { date: string; state: 'loading' | 'available' | 'booked' | 'error' }

export default function EventPlanner() {
  const [quantities, setQuantities] = useState<Quantities>({ ...EMPTY_ORDER })
  const [type, setType] = useState('At Redbrick')
  const [date, setDate] = useState('')
  const [guests, setGuests] = useState(20)
  const [hours, setHours] = useState(2)
  const [availability, setAvailability] = useState<Availability | null>(null)
  const [sending, setSending] = useState(false)
  const [received, setReceived] = useState(false)
  const [error, setError] = useState('')
  const price = estimate(quantities, hours)
  const canRequest = availability?.date === date && availability?.state === 'available'
  const foodShare = price.food / price.total * 100

  useEffect(() => {
    if (!date) return
    const controller = new AbortController()
    async function check() {
      setAvailability({ date, state: 'loading' })
      try {
        const response = await fetch(`/api/events?date=${encodeURIComponent(date)}`, { cache: 'no-store', signal: controller.signal })
        const data = await response.json()
        if (!response.ok) throw new Error()
        setAvailability({ date, state: data.available ? 'available' : 'booked' })
      } catch {
        if (!controller.signal.aborted) setAvailability({ date, state: 'error' })
      }
    }
    void check()
    const timer = window.setInterval(check, 60000)
    return () => { controller.abort(); window.clearInterval(timer) }
  }, [date])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!canRequest || sending) return
    const form = new FormData(event.currentTarget)
    setSending(true); setError('')
    try {
      const response = await fetch('/api/events', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({
        name: form.get('name'), email: form.get('email'), phone: form.get('phone'), location: form.get('location') ?? '',
        notes: form.get('notes'), website: form.get('website'), date, type, guests, hours, quantities,
      }) })
      const result = await response.json()
      if (!response.ok) {
        if (response.status === 409) setAvailability({ date, state: 'booked' })
        throw new Error(result.error || 'Unable to send your request.')
      }
      setReceived(true)
    } catch (err) { setError(err instanceof Error ? err.message : 'Unable to send your request. Please call us.') }
    finally { setSending(false) }
  }

  if (received) return <section className="mx-auto max-w-3xl px-6 py-20" role="status">
    <CheckCircle2 className="h-12 w-12 text-green-700" aria-hidden="true" />
    <h2 className="mt-6 font-serif text-4xl font-bold text-red-950">Your request is on our list.</h2>
    <p className="mt-4 text-lg leading-8 text-stone-600">We received your request for {date}. Your estimate is {money(price.total)} before tax. We’ll review the date, menu, and guest count and get in touch using your contact details. Your event is not booked until we confirm it.</p>
    <a href={PHONE_HREF} className="mt-6 inline-block font-bold text-red-900 underline">Questions? Call {PHONE_DISPLAY}</a>
  </section>

  return <form onSubmit={submit} className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:py-14">
    <div className="grid items-start gap-8 lg:grid-cols-[1.4fr_1fr]">
      <fieldset disabled={sending} className="min-w-0 space-y-6">
        <legend className="sr-only">Plan your event</legend>
        <section className={cardClass}>
          <h2 className="font-serif text-2xl font-bold text-red-950"><span className="mr-3 text-red-700">01</span> Make it your gathering</h2>
          <fieldset className="mt-6"><legend className="text-sm font-bold">Where are we celebrating?</legend>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">{['At Redbrick', 'Off-site catering'].map(option => <label key={option} className={`flex cursor-pointer items-center gap-3 rounded-xl border p-4 font-bold ${type === option ? 'border-red-900 bg-red-50 text-red-950' : 'border-stone-200'}`}><input type="radio" name="event-type" value={option} checked={type === option} onChange={() => setType(option)} className="accent-red-900" />{option}</label>)}</div>
          </fieldset>
          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            <label className="text-sm font-bold">Preferred date<input type="date" required min={localToday()} value={date} onChange={e => { setDate(e.target.value); setError('') }} className={inputClass} aria-describedby="date-feedback" /></label>
            <label className="text-sm font-bold">Number of guests<input type="number" required min="1" max="10000" step="1" value={guests || ''} onChange={e => setGuests(Math.min(10000, Math.max(0, Math.floor(Number(e.target.value)))))} className={inputClass} /></label>
          </div>
          {type === 'At Redbrick' && (
            <div className="mt-4 border-l-2 border-red-900/20 pl-4 text-sm leading-6 text-stone-600">
              <p className="font-semibold text-red-950">When to gather at Redbrick</p>
              <p>Mon–Thu &amp; Sat <span className="font-medium text-stone-800">after 3 p.m.</span> · <span className="font-medium text-stone-800">Sundays available</span></p>
              <p className="text-xs">Friday nights unavailable. Add your preferred start time in the notes.</p>
            </div>
          )}
          <div id="date-feedback" role="status" className="mt-4 flex items-start gap-2 text-sm leading-6 text-stone-600">
            <CalendarDays className="mt-1 h-4 w-4 shrink-0" aria-hidden="true" /><span>{!date ? 'Choose a date to check availability. We host one event per day across both services.' : availability?.date !== date || availability?.state === 'loading' ? 'Checking your date…' : availability.state === 'booked' ? 'This date is already booked for both services. Please choose another day.' : availability.state === 'error' ? <>We can’t check dates online right now. Please <a href={PHONE_HREF} className="font-bold text-red-900 underline">call {PHONE_DISPLAY}</a>.</> : 'This date is open for requests. Your booking and guest count are subject to confirmation.'}</span>
          </div>
          <label className="mt-6 block text-sm font-bold" htmlFor="hours">Event duration <span className="float-right text-red-900">{hours} {hours === 1 ? 'hour' : 'hours'} · {money(price.labor)}</span></label>
          <input id="hours" type="range" min="0.5" max="12" step="0.5" value={hours} onChange={e => setHours(Number(e.target.value))} className="mt-4 w-full accent-red-900" />
          <p className="mt-2 text-sm text-stone-600">All events include staff, both at Redbrick and off-site. The staffed event charge is $30 per hour. Each extra half-hour adds $15.</p>
        </section>

        <section className={cardClass}>
          <h2 className="font-serif text-2xl font-bold text-red-950"><span className="mr-3 text-red-700">02</span> Build your table</h2>
          <p className="mt-3 text-sm leading-6 text-stone-600">Choose quantities below. Prices are per item, not per guest.</p>
          <div className="mt-3 divide-y divide-stone-100">{EVENT_ITEMS.map(item => <div key={item.id} className="flex flex-wrap items-center justify-between gap-4 py-5">
            <div className="min-w-0 flex-1"><label htmlFor={`qty-${item.id}`} className="font-bold text-red-950">{item.name}</label><p className="mt-1 text-xs leading-5 text-stone-500">{item.detail}</p><p className="mt-1 text-sm font-semibold">{item.id === 'hotCoffee' ? '$25 first gallon; $20 each additional' : `${money(item.cents)} / ${item.unit}`}</p></div>
            <div className="flex items-center rounded-full border border-stone-300">
              <button type="button" aria-label={`Remove one ${item.name}`} disabled={!quantities[item.id]} onClick={() => setQuantities(q => ({ ...q, [item.id]: q[item.id] - 1 }))} className="rounded-full p-3 text-red-900 hover:bg-red-50 disabled:opacity-25"><Minus className="h-4 w-4" /></button>
              <input id={`qty-${item.id}`} type="number" min="0" max={maxQuantity(item.id)} step="1" value={quantities[item.id]} onChange={e => setQuantities(q => ({ ...q, [item.id]: Math.min(maxQuantity(item.id), Math.max(0, Math.floor(Number(e.target.value)))) }))} className="w-12 bg-transparent text-center font-bold [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none" />
              <button type="button" aria-label={`Add one ${item.name}`} disabled={quantities[item.id] >= maxQuantity(item.id)} onClick={() => setQuantities(q => ({ ...q, [item.id]: q[item.id] + 1 }))} className="rounded-full p-3 text-red-900 hover:bg-red-50 disabled:opacity-25"><Plus className="h-4 w-4" /></button>
            </div>
          </div>)}</div>
          <p className="mt-4 border-t border-stone-100 pt-5 text-sm leading-6 text-stone-600">Have something else in mind? Other food items can be made upon request. Tell us what you’re looking for in the notes below, and we’ll confirm availability and pricing with you.</p>
        </section>

        <section className={cardClass}>
          <h2 className="font-serif text-2xl font-bold text-red-950"><span className="mr-3 text-red-700">03</span> Let’s make a plan</h2>
          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            <label className="text-sm font-bold">Your name<input name="name" autoComplete="name" required maxLength={120} className={inputClass} /></label>
            <label className="text-sm font-bold">Email<input name="email" type="email" autoComplete="email" required maxLength={254} className={inputClass} /></label>
            <label className="text-sm font-bold sm:col-span-2">Phone (optional)<input name="phone" type="tel" autoComplete="tel" maxLength={40} className={inputClass} /></label>
            {type === 'Off-site catering' && <label className="text-sm font-bold sm:col-span-2">Event address<input name="location" autoComplete="street-address" required maxLength={500} className={inputClass} /></label>}
            <label className="text-sm font-bold sm:col-span-2">Tell us about your event<textarea name="notes" rows={4} maxLength={1500} placeholder="Occasion, preferred start time, pizza toppings, sandwich choices, allergies, or anything else we should know…" className={inputClass} /></label>
          </div>
          <div hidden><label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
          <p className="mt-4 text-sm leading-6 text-stone-600">We use your contact and event details to review and respond to this request. Submitting does not reserve the date.</p>
          {error && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-4 text-sm font-semibold text-red-900">{error}</p>}
          <button disabled={!canRequest || sending} type="submit" className="mt-6 flex w-full items-center justify-center gap-3 rounded-full bg-red-900 px-6 py-4 font-bold text-white hover:bg-red-800 disabled:cursor-not-allowed disabled:opacity-50">{sending ? 'Sending request…' : 'Request this event'}<ArrowRight className="h-4 w-4" aria-hidden="true" /></button>
          {!canRequest && <p className="mt-3 text-center text-xs text-stone-600">Choose an available date above to send your request.</p>}
        </section>
      </fieldset>

      <aside className="order-first space-y-5 lg:sticky lg:top-32 lg:order-last" aria-label="Your live estimate">
        <section className="overflow-hidden rounded-3xl bg-red-950 text-white shadow-lg">
          <div className="p-7 sm:p-8">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-red-200">Your gathering, at a glance</p>
            <div className="mt-5 flex items-start gap-3 rounded-xl bg-white/10 p-4" aria-live="polite" aria-atomic="true">
              <CalendarDays className="mt-0.5 h-5 w-5 shrink-0 text-red-200" aria-hidden="true" />
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-red-200">Requested date</p>
                <p className="mt-1 font-bold">{date ? <time dateTime={date}>{new Date(`${date}T12:00:00`).toLocaleDateString('en-US', { weekday: 'short', month: 'long', day: 'numeric', year: 'numeric' })}</time> : 'Choose your date'}</p>
                {date && <p className="mt-1 text-xs leading-5 text-red-100">{availability?.date !== date || availability?.state === 'loading' ? 'Checking availability…' : availability.state === 'booked' ? 'Date booked — please choose another day.' : availability.state === 'error' ? 'Availability could not be checked.' : 'Open for requests · Subject to confirmation'}</p>}
              </div>
            </div>
            <div className="mt-5" aria-live="polite" aria-atomic="true"><p className="font-serif text-5xl font-bold tabular-nums">{money(price.total)}</p><p className="mt-2 text-sm text-red-100">Estimated total before tax{guests > 0 && <> · {money(price.total / guests)} / guest</>}</p></div>
            <div className="mt-7 flex h-3 overflow-hidden rounded-full bg-[#d6a35b]" aria-hidden="true"><div className="bg-[#f4eadc] transition-[width] duration-300 motion-reduce:transition-none" style={{ width: `${foodShare}%` }} /></div>
            <dl className="mt-5 space-y-3 text-sm"><div className="flex justify-between gap-4"><dt><span className="mr-2 inline-block h-2 w-2 rounded-full bg-[#f4eadc]" />Food &amp; drinks</dt><dd className="font-bold tabular-nums">{money(price.food)}</dd></div><div className="flex justify-between gap-4"><dt><span className="mr-2 inline-block h-2 w-2 rounded-full bg-[#d6a35b]" />Staffed event · {hours}h × $30</dt><dd className="font-bold tabular-nums">{money(price.labor)}</dd></div></dl>
            <div className="mt-6 border-t border-white/20 pt-5">{price.lines.some(item => item.quantity) ? <ul className="space-y-2 text-sm text-red-100">{price.lines.filter(item => item.quantity).map(item => <li key={item.id} className="flex justify-between gap-4"><span>{item.quantity} × {item.name}</span><span className="shrink-0 tabular-nums">{money(item.total)}</span></li>)}</ul> : <p className="text-sm leading-6 text-red-100">Start adding your favorites. Your estimate updates as you go.</p>}</div>
          </div>
          <p className="bg-black/15 px-7 py-4 text-xs leading-5 text-red-100">This is a planning estimate, not a confirmed booking. Tax is not included. We’ll confirm your menu and final price with you.</p>
        </section>
        <section className="rounded-2xl border border-amber-900/10 bg-[#f4eadc] p-6"><h2 className="flex items-center gap-2 font-bold text-red-950"><Lightbulb className="h-5 w-5" aria-hidden="true" /> A little help planning</h2><ul className="mt-3 space-y-3 text-sm leading-6 text-stone-700">
          <li>{price.food === 0 ? 'You’re seeing the staffed event charge only. Add food and drinks to build your estimate.' : 'Guest count changes the per-person estimate. Adjust food quantities separately to feed your group.'}</li>
          {quantities.tea + quantities.lemonade > 0 && <li>{quantities.tea + quantities.lemonade} gallon(s) provide about {(quantities.tea + quantities.lemonade) * 16} eight-ounce pours, before ice and refills.</li>}
          {quantities.specialty > 0 && <li>Choosing a one-topping pizza instead of a specialty pizza saves $2 per pizza.</li>}
          <li>Not sure how much to order? Include a note and we’ll help plan portions for your guests.</li>
        </ul></section>
      </aside>
    </div>
  </form>
}
