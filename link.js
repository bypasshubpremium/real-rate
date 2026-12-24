import { fieldNames, readField } from './fields.js'
import { writeNumber } from './number.js'

const longestHash = 500
const plainNumber = /^\d{1,13}(\.\d{1,6})?$/
const firstChoices = ['today', 'month']

/**
 * @param {Parameters<typeof import('./offer.js').assess>[0]} values
 * @param {number | null} earn
 * @returns {string} the part of the address from # on
 */
export function writeHash({ cash, count, payment, down, fee, firstToday }, earn) {
  const optional = Object.entries({ down: down || null, fee: fee || null, earn }).filter(([, value]) => value !== null)
  const entries = [['cash', cash], ['count', count], ['payment', payment], ...optional, ['first', firstToday ? 'today' : 'month']]
  return `#${new URLSearchParams(entries)}`
}

function textFromLink(name, raw) {
  if (!plainNumber.test(raw)) return null
  const text = writeNumber(Number(raw))
  return readField(name, text).problem ? null : text
}

/**
 * Reads a link's values as if they were typed, leaving out any that do not pass.
 * @param {string} hash
 * @returns {null | { texts: Record<string, string>, firstToday: boolean, dropped: string[] }}
 */
export function readHash(hash) {
  if (hash.length > longestHash) return null
  const given = new URLSearchParams(hash.replace(/^#/, ''))
  if (!fieldNames.some((name) => given.has(name))) return null
  const read = fieldNames.map((name) => [name, given.has(name) ? textFromLink(name, given.get(name)) : ''])
  const first = given.get('first') ?? 'month'
  const dropped = read.filter(([, text]) => text === null).map(([name]) => name)
  return {
    texts: Object.fromEntries(read.map(([name, text]) => [name, text ?? ''])),
    firstToday: first === 'today',
    dropped: firstChoices.includes(first) ? dropped : [...dropped, 'first'],
  }
}
