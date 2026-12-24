import test from 'node:test'
import assert from 'node:assert/strict'
import { readNumber, writeNumber } from '../number.js'

const valueOf = (text, lean) => readNumber(text, lean).value

test('both ways of writing a number are read the same, with no note', () => {
  for (const text of ['1,234.56', '1.234,56', '1234,56', '1234.56', '1 234,56', '1 234.56', ' 1234.56 ', '1\u00a0234,56', '1\u202f234.56']) assert.deepEqual(readNumber(text), { value: 1234.56, note: '' }, text)
})

test('repeated marks can only be thousands marks', () => {
  for (const text of ['1,234,567', '1.234.567', '1 234 567', '1,234,567.00', '1.234.567,00']) assert.deepEqual(readNumber(text), { value: 1234567, note: '' }, text)
})

test('plain whole and decimal numbers', () => {
  const cases = [['0', 0], ['12', 12], ['12.5', 12.5], ['12,5', 12.5], ['12.', 12], [',5', 0.5], ['0.125', 0.125], ['0,125', 0.125], ['1234,567', 1234.567], ['1 234,567', 1234.567], ['1.2340', 1.234], ['007', 7]]
  for (const [text, value] of cases) assert.deepEqual(readNumber(text), { value, note: '' }, text)
})

test('a value that could be either is read as thousands for amounts, and says so', () => {
  assert.deepEqual(readNumber('1.234'), { value: 1234, note: 'Read as 1234, with "." as a thousands mark. For a decimal, write 1.2340.' })
  assert.deepEqual(readNumber('12,500'), { value: 12500, note: 'Read as 12500, with "," as a thousands mark. For a decimal, write 12,5000.' })
})

test('a value that could be either is read as a decimal for a percentage, and says so', () => {
  assert.deepEqual(readNumber('3.125', 'decimal'), { value: 3.125, note: 'Read "." in 3.125 as the decimal mark. For thousands, write 3125.' })
})

test('what a note suggests reads without a note', () => {
  assert.deepEqual(readNumber('12,5000'), { value: 12.5, note: '' })
  assert.deepEqual(readNumber('3125', 'decimal'), { value: 3125, note: '' })
})

test('an empty field is empty, not zero', () => {
  assert.deepEqual(readNumber(''), { empty: true })
  assert.deepEqual(readNumber('   '), { empty: true })
})

test('negative numbers are refused', () => {
  for (const text of ['-1', '-0.5', '\u22125']) assert.equal(readNumber(text).problem, 'This cannot be negative.', text)
})

test('things that are not a number are refused, never half read', () => {
  const bad = ['abc', 'NaN', 'Infinity', '1e5', '$100', '100%', '+5', '.', ',', '1,23.4', '1.2,3', '1.234,567.8', '1,234.567,8', '12 34', '1 00', '1.234 567', '1 234.567,8', '0.123.456', '1,,000', '1..5', '12,34,567']
  for (const text of bad) assert.ok(readNumber(text).problem, text)
})

test('more than six decimals is refused', () => {
  assert.equal(readNumber('1.1234567').problem, 'Use at most 6 decimals.')
  assert.equal(valueOf('1.1234560'), 1.123456)
})

test('a written number reads back as the same number', () => {
  assert.equal(writeNumber(1.234), '1.2340')
  assert.equal(writeNumber(1234), '1234')
  assert.equal(writeNumber(0.125), '0.125')
  for (let step = 0; step < 4000; step++) {
    const value = Math.round(step * step * step * 7.919 + step) / 1000
    for (const lean of ['thousands', 'decimal']) assert.deepEqual(readNumber(writeNumber(value), lean), { value, note: '' }, String(value))
  }
})
