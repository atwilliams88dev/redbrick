import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import Header from '../header'
import Footer from '../footer'
import MobileOrderBar from '../mobile-order-bar'
import { ADDRESS, DIRECTIONS_URL, DOORDASH_URL, PHONE_DISPLAY, PHONE_HREF, LARGE_PIZZA_URL } from '../site-data'

const title = 'Thin-crust pizza in Salem, IL | Redbrick Coffee & Deli'
const description = 'Choose an 8-inch personal pizza or a 14-inch large at Redbrick in downtown Salem. Dine in, order pickup on Washington Street or get delivery through DoorDash.'
const photo = '/google-ads/doordash-large-pizza-1200.jpg'

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: '/pizza' },
  openGraph: { title, description, url: '/pizza', images: [photo] },
  twitter: { card: 'summary_large_image', title, description, images: [photo] },
}

export default function PizzaPage() {
  return (
    <>
      <Header />
      <main className="bg-[#f4eadc] text-red-950">
        <section className="mx-auto grid max-w-7xl items-center gap-10 px-6 py-14 lg:grid-cols-2 lg:py-20">
          <div>
            <p className="font-bold uppercase tracking-widest text-red-800">Redbrick Coffee &amp; Deli</p>
            <h1 className="my-6 font-serif text-5xl font-bold tracking-tight sm:text-6xl">Thin-crust pizza in Salem, IL</h1>
            <p className="text-lg leading-8 text-stone-700">Grab an 8-inch pizza for lunch or split a 14-inch large. We top our crisp crust with mozzarella, Parmesan and your choice of Italian or house seasoning.</p>
            <div className="my-7 flex flex-wrap gap-3">
              <a href={LARGE_PIZZA_URL} className="rounded-full bg-red-900 px-6 py-4 font-bold text-white hover:bg-red-800">Order a large pizza</a>
              <a href={DOORDASH_URL} className="rounded-full border-2 border-red-900 px-6 py-4 font-bold hover:bg-white">DoorDash delivery</a>
            </div>
            <a href={PHONE_HREF} className="font-bold underline">Call for pickup at {PHONE_DISPLAY}</a>
          </div>
          <Image src={photo} alt="Redbrick’s large thin-crust pepperoni pizza" width={1200} height={1200} priority className="aspect-square w-full rounded-3xl object-cover" />
        </section>
        <section className="bg-white/70">
          <div className="mx-auto grid max-w-7xl gap-10 px-6 py-14 md:grid-cols-2">
            <div>
              <h2 className="font-serif text-3xl font-bold">What’s on the Red Brick Special?</h2>
              <p className="my-4 leading-7">Bacon, pepperoni, sausage, mushrooms, onions and peppers. For something different, try Norm’s Pizza with chicken, bacon and ranch.</p>
              <Link href={LARGE_PIZZA_URL} className="font-bold underline">See large pizza options and current prices</Link>
            </div>
            <div>
              <h2 className="font-serif text-3xl font-bold">Dine in or take it home</h2>
              <p className="my-4 leading-7">Find us at the corner of Main and Washington in downtown Salem. Check <Link href="/visit#hours" className="underline">kitchen hours</Link> before you head over. Feeding a group? Ask about <Link href="/events" className="underline">pizza for events</Link>.</p>
              <a href={DIRECTIONS_URL} className="font-bold underline">{ADDRESS}</a>
            </div>
          </div>
        </section>
      </main>
      <Footer />
      <MobileOrderBar />
    </>
  )
}
