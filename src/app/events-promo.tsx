import Link from 'next/link'
import { ArrowRight, CalendarDays, Users, Utensils } from 'lucide-react'

export default function EventsPromo() {
  return (
    <section id="events" aria-labelledby="events-heading" className="bg-red-950 px-6 py-14 text-white lg:px-8 lg:py-16">
      <div className="mx-auto grid max-w-7xl items-center gap-10 lg:grid-cols-[1.3fr_1fr]">
        <div>
          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-amber-200"><CalendarDays className="h-4 w-4" aria-hidden="true" /> Private events &amp; catering</p>
          <h2 id="events-heading" className="mt-4 max-w-2xl font-serif text-4xl font-bold tracking-tight sm:text-5xl">Your people. Our food.<br />A gathering to remember.</h2>
          <p className="mt-5 max-w-xl text-lg leading-8 text-red-100">Birthday celebrations, office lunches, and everything in between. Gather at Redbrick or let us bring the food and staff to you.</p>
          <Link href="/events" className="mt-7 inline-flex items-center justify-center gap-3 rounded-full bg-[#f4eadc] px-7 py-4 font-bold text-red-950 transition hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">Plan your event <ArrowRight className="h-5 w-5" aria-hidden="true" /></Link>
        </div>
        <div className="rounded-3xl border border-white/20 bg-white/5 p-7 sm:p-8">
          <h3 className="font-serif text-2xl font-bold">A little planning. A lot to look forward to.</h3>
          <ul className="mt-6 space-y-6">
            <li className="flex gap-4"><Utensils className="mt-1 h-5 w-5 shrink-0 text-amber-200" aria-hidden="true" /><div><p className="font-bold">Build a menu your guests will love</p><p className="mt-1 text-sm leading-6 text-red-100">Pizza, sandwiches, salads, soup, coffee, and sweet treats.</p></div></li>
            <li className="flex gap-4"><Users className="mt-1 h-5 w-5 shrink-0 text-amber-200" aria-hidden="true" /><div><p className="font-bold">Our team is part of the plan</p><p className="mt-1 text-sm leading-6 text-red-100">All events are staffed, with a $30/hour event charge plus food and drinks.</p></div></li>
            <li className="flex gap-4"><CalendarDays className="mt-1 h-5 w-5 shrink-0 text-amber-200" aria-hidden="true" /><div><p className="font-bold">See your estimate as you go</p><p className="mt-1 text-sm leading-6 text-red-100">Choose your date and menu for a live estimate before tax. Send a request for our team to confirm.</p></div></li>
          </ul>
        </div>
      </div>
    </section>
  )
}
