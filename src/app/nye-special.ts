// One-time promotion, using Salem's Central Standard Time.
const promoStart = Date.parse('2026-12-30T00:00:00-06:00')
const specialStart = Date.parse('2026-12-31T00:00:00-06:00')
const specialEnd = Date.parse('2026-12-31T20:00:00-06:00')

export const isNyePromo = (now = Date.now()) => now >= promoStart && now < specialEnd
export const isNyeSpecialDay = (now = Date.now()) => now >= specialStart && now < specialEnd

const reopenDay = Date.parse('2027-01-02T00:00:00-06:00')
export const isNewYearClosure = (now = Date.now()) => now >= specialEnd && now < reopenDay
export const closureNotice = 'Closed New Year’s Day, Friday, Jan. 1. We reopen Saturday, Jan. 2 at 7am.'
