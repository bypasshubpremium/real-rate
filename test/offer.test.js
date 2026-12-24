import test from 'node:test'
import assert from 'node:assert/strict'
import { assess, compare } from '../offer.js'
import { presentValue } from '../rate.js'

const offer = (changes = {}) => Object.freeze({ cash: 1000, count: 12, payment: 100, down: 0, fee: 0, firstToday: false, ...changes })
const close = (actual, expected, within = 1e-9) => assert.ok(Math.abs(actual - expected) <= within * Math.max(1, Math.abs(expected)), `${actual} is not ${expected}`)

test('1000 today or 12 payments of 100', () => {
  const result = assess(offer())
  assert.equal(result.total, 1200)
  assert.equal(result.extra, 200)
  assert.equal(result.borrowed, 1000)
  assert.equal(result.later, 12)
  assert.equal(result.reason, '')
  close(result.monthly, 0.0292285, 1e-6)
  close(result.nominal, 12 * result.monthly)
  close(result.effective, (1 + result.monthly) ** 12 - 1)
})

test('a first payment today lowers the loan and the number of later payments', () => {
  const result = assess(offer({ firstToday: true }))
  assert.equal(result.borrowed, 900)
  assert.equal(result.later, 11)
  close(presentValue(result.monthly, 100, 11), 900)
  assert.ok(result.monthly > assess(offer()).monthly)
})

test('a down payment and a fee both come off what is borrowed', () => {
  const result = assess(offer({ cash: 3310, count: 2, payment: 1210, down: 1000, fee: 210 }))
  assert.equal(result.total, 3630)
  assert.equal(result.borrowed, 2100)
  close(result.monthly, 0.1, 1e-12)
})

test('three payments of 1210 with the first today', () => {
  close(assess(offer({ cash: 3310, count: 3, payment: 1210, firstToday: true })).monthly, 0.1, 1e-12)
})

test('no interest is exactly zero', () => {
  const result = assess(offer({ cash: 1200 }))
  assert.deepEqual([result.extra, result.monthly, result.nominal, result.effective], [0, 0, 0, 0])
  assert.equal(assess(offer({ cash: 0.3, count: 3, payment: 0.1 })).extra, 0)
})

test('a plan cheaper than cash has a negative extra and a negative rate', () => {
  const result = assess(offer({ count: 10, payment: 90 }))
  assert.equal(result.extra, -100)
  assert.ok(result.monthly < 0 && result.effective < 0)
})

test('one payment in a month', () => {
  close(assess(offer({ count: 1, payment: 1100 })).monthly, 0.1, 1e-12)
})

test('one payment today borrows nothing, so there is no rate', () => {
  const result = assess(offer({ count: 1, payment: 1100, firstToday: true }))
  assert.deepEqual([result.reason, result.monthly, result.total, result.extra], ['nothing-later', null, 1100, 100])
})

test('a down payment that covers the price leaves no loan', () => {
  for (const down of [1000, 1500]) assert.deepEqual([assess(offer({ down })).reason, assess(offer({ down })).monthly], ['down', null])
})

test('when what is paid today covers the price there is no loan', () => {
  assert.equal(assess(offer({ fee: 1000 })).reason, 'today')
  assert.equal(assess(offer({ down: 900, firstToday: true })).reason, 'today')
  assert.equal(assess(offer({ cash: 100.1, down: 100, fee: 0.1 })).reason, 'today')
})

test('a small loan next to a very large price keeps its rate', () => {
  const result = assess(offer({ cash: 1e12, down: 1e12 - 1, count: 1, payment: 2 }))
  assert.deepEqual([result.extra, result.borrowed], [1, 1])
  close(result.monthly, 1, 1e-12)
})

test('120 payments', () => {
  const result = assess(offer({ count: 120, payment: 20 }))
  close(presentValue(result.monthly, 20, 120), 1000)
})

test('at no earnings the plan is worth what it adds up to', () => {
  assert.deepEqual(compare(offer(), 0), { today: 1200, cheaper: 'cash', by: 200 })
})

test('earnings above the plan rate make the plan the cheaper one, below it cash is', () => {
  const { effective } = assess(offer())
  assert.equal(compare(offer(), effective * 100 + 1).cheaper, 'plan')
  assert.equal(compare(offer(), effective * 100 - 1).cheaper, 'cash')
  assert.equal(compare(offer(), effective * 100).cheaper, 'same')
})

test('today’s value counts the down payment, the fee and a first payment today', () => {
  const result = compare(offer({ cash: 3600, count: 3, payment: 1210, down: 200, fee: 100, firstToday: true }), 213.8428376721)
  close(result.today, 200 + 100 + 3310)
  assert.equal(result.cheaper, 'cash')
  close(result.by, 10)
})

test('the comparison agrees with the rate over many offers', () => {
  for (const count of [2, 3, 12, 36, 120]) for (const payment of [5, 50, 120, 700]) for (const firstToday of [false, true]) for (const down of [0, 150]) {
    const values = offer({ cash: 1000, count, payment, down, fee: 10, firstToday })
    const result = assess(values)
    if (result.reason) continue
    close(down + 10 + presentValue(result.monthly, payment, count, firstToday), 1000, 1e-8)
    for (const earn of [0, 5, 30, 200]) {
      if (Math.abs(result.effective * 100 - earn) < 0.01) continue
      assert.equal(compare(values, earn).cheaper, earn > result.effective * 100 ? 'plan' : 'cash', `${count} ${payment} ${firstToday} ${down} ${earn}`)
    }
  }
})

test('a fraction of a cent counts only when it moves the rate', () => {
  assert.equal(assess(offer({ count: 3, payment: 333.333333 })).extra, 0)
  assert.ok(assess(offer({ cash: 0.004, count: 1, payment: 0.008 })).monthly > 0.9)
})

test('a thousandth still owed on a trillion is a loan', () => {
  assert.equal(assess(offer({ cash: 1e12, down: 999999999999.999, count: 1, payment: 0.001 })).reason, '')
})
