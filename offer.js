import { effectiveYearly, monthlyFromEffective, monthlyRate, nominalYearly, presentValue, roundingNoise } from './rate.js'

const smallestShown = 0.005
const smallestShownRate = 0.00005

const settle = (difference, scale) => Math.abs(difference) <= scale * roundingNoise ? 0 : difference

function whyNoRate({ cash, down }, borrowed, later) {
  if (down >= cash) return 'down'
  if (later === 0) return 'nothing-later'
  return borrowed <= 0 ? 'today' : ''
}

const withRate = (sums, monthly) => ({ ...sums, reason: '', monthly, nominal: nominalYearly(monthly), effective: effectiveYearly(monthly) })

/**
 * @param {{ cash: number, count: number, payment: number, down: number, fee: number, firstToday: boolean }} values
 */
export function assess(values) {
  const { cash, count, payment, down, fee, firstToday } = values
  const total = down + fee + count * payment
  const borrowed = settle(cash - down - fee - (firstToday ? payment : 0), cash)
  const later = count - (firstToday ? 1 : 0)
  const sums = { total, extra: settle(total - cash, cash), borrowed, later }
  const reason = whyNoRate(values, borrowed, later)
  if (reason) return { ...sums, reason, monthly: null, nominal: null, effective: null }
  const monthly = sums.extra === 0 ? 0 : monthlyRate(borrowed, payment, later)
  const isLevel = Math.abs(sums.extra) < smallestShown && Math.abs(effectiveYearly(monthly)) < smallestShownRate
  return isLevel ? withRate({ ...sums, extra: 0 }, 0) : withRate(sums, monthly)
}

/**
 * Today's value of the plan for someone whose money earns a given effective yearly percentage.
 * @param {Parameters<typeof assess>[0]} values
 * @param {number} earn percent a year, zero or more
 */
export function compare({ cash, count, payment, down, fee, firstToday }, earn) {
  const today = down + fee + presentValue(monthlyFromEffective(earn / 100), payment, count, firstToday)
  const gap = today - cash
  if (Math.abs(gap) < smallestShown) return { today, cheaper: 'same', by: 0 }
  return { today, cheaper: gap < 0 ? 'plan' : 'cash', by: Math.abs(gap) }
}
