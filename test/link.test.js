import test from 'node:test'
import assert from 'node:assert/strict'
import { readForm } from '../fields.js'
import { readHash, writeHash } from '../link.js'

const offer = (changes = {}) => Object.freeze({ cash: 1000, count: 12, payment: 100, down: 0, fee: 0, firstToday: false, ...changes })

test('a link holds the values that were typed', () => {
  assert.equal(writeHash(offer(), null), '#cash=1000&count=12&payment=100&first=month')
  assert.equal(writeHash(offer({ down: 50.5, fee: 2, firstToday: true }), 0), '#cash=1000&count=12&payment=100&down=50.5&fee=2&earn=0&first=today')
})

test('opening a link gives back the same form', () => {
  for (const cash of [0.001, 1.234, 999.999, 1234.5, 1e12]) for (const firstToday of [false, true]) for (const earn of [null, 0, 3.125]) {
    const values = offer({ cash, down: 1.5, fee: cash, firstToday })
    const link = readHash(writeHash(values, earn))
    assert.deepEqual(link.dropped, [])
    const again = readForm(link.texts, link.firstToday)
    assert.deepEqual(again.values, values)
    assert.equal(again.earn, earn)
    assert.ok(Object.values(again.readings).every((reading) => !reading.note))
  }
})

test('no values, no form', () => {
  for (const hash of ['', '#', '#top', '#a=1&b=2', '#first=today', '#__proto__=1&constructor=2']) assert.equal(readHash(hash), null, hash)
})

test('every value from a link is checked, and bad ones are left out', () => {
  const link = readHash('#cash=1000&count=500&payment=-5&down=1e9&fee=%3Cimg%3E&earn=1,5&first=sometime')
  assert.deepEqual(link.texts, { cash: '1000', count: '', payment: '', down: '', fee: '', earn: '' })
  assert.deepEqual(link.dropped, ['count', 'payment', 'down', 'fee', 'earn', 'first'])
  assert.equal(link.firstToday, false)
})

test('a link is read with a decimal point only, so nothing in it is ambiguous', () => {
  assert.equal(readHash('#cash=1.234').texts.cash, '1.2340')
  assert.deepEqual(readHash('#cash=1%20000').dropped, ['cash'])
})

test('a very long link is not read', () => {
  assert.equal(readHash(`#cash=1&${'x'.repeat(5000)}`), null)
})
