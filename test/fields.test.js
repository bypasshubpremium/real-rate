import test from 'node:test'
import assert from 'node:assert/strict'
import { fieldNames, readField, readForm } from '../fields.js'

const texts = (changes = {}) => Object.freeze({ cash: '1000', count: '12', payment: '100', down: '', fee: '', earn: '', ...changes })

test('each field has its own limits', () => {
  assert.equal(readField('cash', '0').problem, 'Type an amount of at least 0.001.')
  assert.equal(readField('payment', '0.0001').problem, 'Type an amount of at least 0.001.')
  assert.equal(readField('down', '0').value, 0)
  assert.equal(readField('fee', '0').value, 0)
  assert.equal(readField('earn', '0').value, 0)
})

test('absurdly large values are refused', () => {
  for (const name of ['cash', 'payment', 'down', 'fee']) assert.equal(readField(name, '1000000000001').problem, 'Too large. The most this page takes here is 1,000,000,000,000.', name)
  assert.equal(readField('earn', '1001').problem, 'Too large. The most this page takes here is 1,000.')
  assert.ok(readField('cash', '9'.repeat(400)).problem)
})

test('the number of payments is a whole number from 1 to 120', () => {
  for (const text of ['0', '121', '12,5', '1.234']) assert.equal(readField('count', text).problem, 'Type a whole number from 1 to 120.', text)
  assert.equal(readField('count', '1').value, 1)
  assert.equal(readField('count', '120').value, 120)
})

test('the earnings field leans to a decimal', () => {
  assert.equal(readField('earn', '3.125').value, 3.125)
  assert.equal(readField('cash', '3.125').value, 3125)
})

test('a full form gives values, with blank extras as zero', () => {
  const { values, earn } = readForm(texts(), false)
  assert.deepEqual(values, { cash: 1000, count: 12, payment: 100, down: 0, fee: 0, firstToday: false })
  assert.equal(earn, null)
  assert.equal(readForm(texts({ earn: '5' }), true).earn, 5)
  assert.equal(readForm(texts(), true).values.firstToday, true)
})

test('a missing or wrong offer field gives no values', () => {
  for (const name of ['cash', 'count', 'payment']) assert.equal(readForm(texts({ [name]: '' }), false).values, null, name)
  for (const name of ['cash', 'count', 'payment', 'down', 'fee']) assert.equal(readForm(texts({ [name]: 'x' }), false).values, null, name)
})

test('a wrong earnings figure does not hide the rate', () => {
  const { values, earn, readings } = readForm(texts({ earn: '-3' }), false)
  assert.ok(values)
  assert.equal(earn, null)
  assert.ok(readings.earn.problem)
})

test('every field is read', () => {
  assert.deepEqual(fieldNames, ['cash', 'count', 'payment', 'down', 'fee', 'earn'])
  assert.deepEqual(Object.keys(readForm(texts(), false).readings), fieldNames)
})
