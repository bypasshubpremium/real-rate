const notANumber = { problem: 'Type a number, such as 1,234.50, with no currency or percent sign.' }

const isGrouped = (text, mark) => {
  const [first, ...rest] = text.split(mark)
  return /^[1-9]\d{0,2}$/.test(first) && rest.every((group) => /^\d{3}$/.test(group))
}

function splitAtMarks(text) {
  const marks = text.match(/[.,]/g) ?? []
  const last = marks.at(-1)
  if (!last) return { whole: text, fraction: '', group: '', mark: '' }
  if (marks.indexOf(last) !== marks.length - 1) return new Set(marks).size === 1 ? { whole: text, fraction: '', group: last, mark: '' } : null
  const at = text.lastIndexOf(last)
  return { whole: text.slice(0, at), fraction: text.slice(at + 1), group: marks.length > 1 ? marks[0] : '', mark: last }
}

function partsOf(text) {
  const parts = splitAtMarks(text)
  if (!parts) return null
  const { whole, fraction, group } = parts
  const separator = group || (whole.includes(' ') ? ' ' : '')
  const isWholeValid = separator ? isGrouped(whole, separator) : /^\d*$/.test(whole)
  if (!isWholeValid || !/^\d*$/.test(fraction) || !`${whole}${fraction}`) return null
  return { ...parts, digits: separator ? whole.split(separator).join('') : whole }
}

const couldBeEither = ({ whole, fraction, group }) => !group && fraction.length === 3 && /^[1-9]\d{0,2}$/.test(whole)

function readEither({ whole, fraction, mark }, lean) {
  const joined = `${whole}${fraction}`
  if (lean === 'decimal') return { value: Number(`${whole}.${fraction}`), note: `Read "${mark}" in ${whole}${mark}${fraction} as the decimal mark. For thousands, write ${joined}.` }
  return { value: Number(joined), note: `Read as ${joined}, with "${mark}" as a thousands mark. For a decimal, write ${whole}${mark}${fraction}0.` }
}

/**
 * Reads a number typed the way people write amounts, with either decimal mark.
 * @param {string} text
 * @param {'thousands' | 'decimal'} [lean] how to read a value such as 1.234, which could be either
 * @returns {{ empty: true } | { problem: string } | { value: number, note: string }}
 */
export function readNumber(text, lean = 'thousands') {
  const tidy = text.trim().replace(/\s+/g, ' ')
  if (!tidy) return { empty: true }
  if (/^[-\u2212]/.test(tidy)) return { problem: 'This cannot be negative.' }
  const parts = partsOf(tidy)
  if (!parts) return notANumber
  if (parts.fraction.replace(/0+$/, '').length > 6) return { problem: 'Use at most 6 decimals.' }
  if (couldBeEither(parts)) return readEither(parts, lean)
  return { value: Number(`${parts.digits || '0'}.${parts.fraction || '0'}`), note: '' }
}

/**
 * Writes a number so that readNumber gives it back without having to choose.
 * @param {number} value
 */
export function writeNumber(value) {
  const text = String(value)
  return /^[1-9]\d{0,2}\.\d{3}$/.test(text) ? `${text}0` : text
}
