import { readNumber } from './number.js'

const amount = { least: 0.001, most: 1e12 }
const extraAmount = { least: 0, most: 1e12 }

const rules = {
  cash: amount,
  count: { least: 1, most: 120, whole: true },
  payment: amount,
  down: extraAmount,
  fee: extraAmount,
  earn: { least: 0, most: 1000, lean: 'decimal' },
}

export const fieldNames = Object.keys(rules)

function limitProblem(value, { least, most, whole }) {
  if (whole) return Number.isInteger(value) && value >= least && value <= most ? '' : `Type a whole number from ${least} to ${most}.`
  if (value > most) return `Too large. The most this page takes here is ${most.toLocaleString('en-US')}.`
  return value < least ? `Type an amount of at least ${least}.` : ''
}

/**
 * @param {string} name one of fieldNames
 * @param {string} text what is in the field
 * @returns {{ empty: true } | { problem: string } | { value: number, note: string }}
 */
export function readField(name, text) {
  const reading = readNumber(text, rules[name].lean)
  if (reading.empty || reading.problem) return reading
  const problem = limitProblem(reading.value, rules[name])
  return problem ? { problem } : reading
}

function offerValues(readings, firstToday) {
  const { cash, count, payment, down, fee } = readings
  const isMissing = [cash, count, payment].some((reading) => reading.empty)
  if (isMissing || [cash, count, payment, down, fee].some((reading) => reading.problem)) return null
  return { cash: cash.value, count: count.value, payment: payment.value, down: down.value ?? 0, fee: fee.value ?? 0, firstToday }
}

/**
 * @param {Record<string, string>} texts field name to typed text
 * @param {boolean} firstToday
 */
export function readForm(texts, firstToday) {
  const readings = Object.fromEntries(fieldNames.map((name) => [name, readField(name, texts[name] ?? '')]))
  return { readings, values: offerValues(readings, firstToday), earn: readings.earn.value ?? null }
}
