export const EVENT_HOURLY_CENTS = 3000
export const EVENT_ITEMS = [
  { id: 'pizza', name: 'Large one-topping pizza', detail: 'Your choice of one topping', cents: 1000, unit: 'pizza' },
  { id: 'specialty', name: 'Specialty pizza', detail: 'Redbrick Special, Norm’s, and other pizzas', cents: 1200, unit: 'pizza' },
  { id: 'sandwich', name: 'Sandwiches', detail: 'Tell us your sandwich choices below', cents: 800, unit: 'sandwich' },
  { id: 'tea', name: 'Tea', detail: 'By the gallon', cents: 1400, unit: 'gallon' },
  { id: 'lemonade', name: 'Lemonade', detail: 'By the gallon', cents: 1400, unit: 'gallon' },
  { id: 'cookie', name: 'Cookies', detail: 'A little something sweet', cents: 75, unit: 'cookie' },
  { id: 'bread', name: 'Banana bread', detail: 'By the loaf', cents: 2000, unit: 'loaf' },
  { id: 'coldBrew5', name: 'Cold brew · 5 gallons', detail: 'Five-gallon package · Cups and creamer included', cents: 12500, unit: 'package' },
  { id: 'coldBrew10', name: 'Cold brew · 10 gallons', detail: 'Ten-gallon package · Cups and creamer included', cents: 23000, unit: 'package' },
  { id: 'hotCoffee', name: 'Hot coffee', detail: '$25 first gallon · $20 each additional · Cups and creamer included', cents: 2500, unit: 'gallon' },
  { id: 'tomatoSoup', name: 'Tomato soup · 4 lbs', detail: 'Four-pound portion · Serves 4–8 people', cents: 3600, unit: 'portion' },
  { id: 'potatoSoup', name: 'Potato soup · 4 lbs', detail: 'Four-pound portion · Serves 4–8 people', cents: 3600, unit: 'portion' },
  { id: 'salad', name: 'Large salad', detail: 'Without chicken', cents: 2750, unit: 'salad' },
  { id: 'chickenSalad', name: 'Large salad with chicken', detail: 'Large salad topped with chicken', cents: 3999, unit: 'salad' },
] as const
export type ItemId = typeof EVENT_ITEMS[number]['id']
export type Quantities = Record<ItemId, number>
export const EMPTY_ORDER: Quantities = { pizza: 0, specialty: 0, sandwich: 0, tea: 0, lemonade: 0, cookie: 0, bread: 0, coldBrew5: 0, coldBrew10: 0, hotCoffee: 0, tomatoSoup: 0, potatoSoup: 0, salad: 0, chickenSalad: 0 }
export const maxQuantity = (_id: ItemId) => 1000
export const money = (cents: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(cents / 100)

export function estimate(quantities: Quantities, hours: number) {
  if (!Number.isFinite(hours) || hours <= 0 || hours > 24 || !Number.isInteger(hours * 2)) throw new Error('Choose a duration in half-hour increments, up to 24 hours.')
  const lines = EVENT_ITEMS.map(item => {
    const quantity = quantities[item.id]
    if (!Number.isInteger(quantity) || quantity < 0 || quantity > maxQuantity(item.id)) throw new Error(`Use whole quantities between 0 and ${maxQuantity(item.id)} for ${item.name}.`)
    const total = item.id === 'hotCoffee' && quantity > 0 ? 2500 + (quantity - 1) * 2000 : quantity * item.cents
    return { ...item, quantity, total }
  })
  const food = lines.reduce((sum, item) => sum + item.total, 0)
  const labor = hours * EVENT_HOURLY_CENTS
  return { lines, food, labor, total: food + labor }
}

export function localToday() {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date())
  const get = (type: string) => parts.find(part => part.type === type)!.value
  return `${get('year')}-${get('month')}-${get('day')}`
}

export function validEventDate(date: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(date) && !Number.isNaN(Date.parse(date)) && new Date(`${date}T12:00:00Z`).toISOString().slice(0, 10) === date && date >= localToday()
}
