export const roundingNoise = Number.EPSILON * 4

function sumOfFactors(factor, count) {
  let term = 1
  let sum = 0
  for (let month = 0; month < count; month++) {
    term *= factor
    sum += term
  }
  return sum
}

/**
 * What equal monthly payments are worth today at a monthly rate.
 * @param {boolean} [firstToday] otherwise the first payment is in one month
 */
export function presentValue(monthly, payment, count, firstToday = false) {
  if (count === 0) return 0
  const inOneMonth = payment * sumOfFactors(1 / (1 + monthly), count)
  return firstToday ? inOneMonth * (1 + monthly) : inOneMonth
}

/**
 * The monthly rate at which payments in months 1 to count are worth what was borrowed.
 * Bisects on the discount factor 1 / (1 + rate), where the worth only ever rises.
 * @param {number} borrowed above zero
 * @param {number} payment above zero
 * @param {number} count at least 1
 */
export function monthlyRate(borrowed, payment, count) {
  const target = borrowed / payment
  if (Math.abs(target - count) <= count * roundingNoise) return 0
  let low = target < count ? 0 : 1
  let high = target < count ? Math.min(target, 1) : target ** (1 / count)
  for (;;) {
    const middle = (low + high) / 2
    if (middle <= low || middle >= high) return 1 / middle - 1
    if (sumOfFactors(middle, count) < target) low = middle
    else high = middle
  }
}

export const nominalYearly = (monthly) => 12 * monthly

export const effectiveYearly = (monthly) => Math.expm1(12 * Math.log1p(monthly))

export const monthlyFromEffective = (yearly) => Math.expm1(Math.log1p(yearly) / 12)
