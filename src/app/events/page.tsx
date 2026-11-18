import type { Metadata } from 'next'
import Header from '../header'
import Footer from '../footer'
import EventPlanner from './planner'

export const metadata: Metadata = {
  title: 'Events & Catering | Redbrick Coffee & Deli',
  description: 'Plan a private event or off-site catering with Redbrick. Build your menu, see an estimate, and request your date.',
  alternates: { canonical: '/events' },
}

export default function EventsPage() {
  return <div className="min-h-screen bg-[#f8f3eb] text-stone-900">
    <Header />
    <main>
      <section className="border-b border-red-900/10 bg-[#f4eadc] px-6 py-14 lg:py-20">
        <div className="mx-auto max-w-6xl">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-red-800">Gather with Redbrick</p>
          <h1 className="mt-4 max-w-3xl font-serif text-5xl font-bold tracking-tight text-red-950 sm:text-6xl">Good food.<br />Your kind of gathering.</h1>
          <p className="mt-6 max-w-xl text-lg leading-8 text-stone-600">Celebrate at our place or bring Redbrick to yours. Our team staffs every event, at Redbrick or off-site. Build your menu, explore the price, and send us your event request.</p>
          <p className="mt-5 text-sm font-semibold text-red-900">Staffed private events &amp; off-site catering · One event per day</p>
        </div>
      </section>
      <EventPlanner />
    </main>
    <Footer />
  </div>
}
