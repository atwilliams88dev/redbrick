// One-time promotion, using Salem's Central Standard Time.
const promoStart = Date.parse('2026-12-13T00:00:00-06:00')
const specialStart = Date.parse('2026-12-19T00:00:00-06:00')
const specialEnd = Date.parse('2026-12-20T00:00:00-06:00')

export const isSaturdayPromo = (now = Date.now()) => now >= promoStart && now < specialEnd
export const isSaturdaySpecialDay = (now = Date.now()) => now >= specialStart && now < specialEnd
