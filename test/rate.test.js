import test from 'node:test'
import assert from 'node:assert/strict'
import { effectiveYearly, monthlyFromEffective, monthlyRate, nominalYearly, presentValue } from '../rate.js'

const close = (actual, expected, within = 1e-9) => assert.ok(Math.abs(actual - expected) <= within * Math.max(1, Math.abs(expected)), `${actual} is not ${expected}`)

test('one payment: 100 now against 110 in a month is 10% a month', () => {
  close(monthlyRate(100, 110, 1), 0.1, 1e-12)
})

test('two payments of 1210 for 2100 is 10% a month', () => {
  close(monthlyRate(2100, 1210, 2), 0.1, 1e-12)
})

test('three payments of 1000 for 875 is 100% a month', () => {
  close(monthlyRate(875, 1000, 3), 1, 1e-12)
})

test('a plan that returns less than was borrowed has a rate below zero', () => {
  close(monthlyRate(100, 90, 1), -0.1, 1e-12)
  close(monthlyRate(600, 100, 2), -0.5, 1e-12)
})

test('no interest is exactly zero, even when the payments do not add up exactly in binary', () => {
  assert.equal(monthlyRate(1200, 100, 12), 0)
  assert.equal(monthlyRate(0.3, 0.1, 3), 0)
  assert.equal(monthlyRate(1000, 1000 / 3, 3), 0)
  assert.equal(monthlyRate(50, 50, 1), 0)
})

test('very high and very low rates are still found', () => {
  close(monthlyRate(1, 1000, 1), 999, 1e-12)
  close(monthlyRate(0.001, 1e12, 1) / 1e15, 1, 1e-12)
  close(monthlyRate(1e12, 0.001, 1), -1, 1e-12)
})

test('1000 against 12 payments of 100 agrees with the closed annuity formula', () => {
  const monthly = monthlyRate(1000, 100, 12)
  close(monthly, 0.0292285, 1e-6)
  close((1 - (1 + monthly) ** -12) / monthly, 10, 1e-9)
})

test('present value starts today or in a month', () => {
  close(presentValue(0.1, 1210, 2), 2100, 1e-12)
  close(presentValue(0.1, 1210, 3, true), 3310, 1e-12)
  assert.equal(presentValue(0, 100, 12), 1200)
  assert.equal(presentValue(0.5, 100, 0), 0)
})

test('yearly rates', () => {
  close(effectiveYearly(0.1), 2.138428376721, 1e-12)
  close(nominalYearly(0.1), 1.2, 1e-12)
  assert.equal(effectiveYearly(0), 0)
  close(monthlyFromEffective(2.138428376721), 0.1, 1e-12)
  close(effectiveYearly(-0.1), 0.9 ** 12 - 1, 1e-12)
})

test('discounting at the found rate gives back what was borrowed', () => {
  const rates = [-0.5, -0.1, -0.01, -0.0001, 0.00001, 0.001, 0.01, 0.0292, 0.1, 0.5, 1, 5, 50]
  for (const rate of rates) for (let count = 1; count <= 120; count++) for (const payment of [0.01, 1, 99.99, 1e6]) {
    const borrowed = presentValue(rate, payment, count)
    const found = monthlyRate(borrowed, payment, count)
    close(found, rate, 1e-8)
    close(presentValue(found, payment, count) / borrowed, 1, 1e-9)
  }
})

test('paying more for the same loan is always a higher rate', () => {
  for (const count of [1, 2, 12, 120]) {
    let previous = -1
    for (let payment = 1; payment <= 3000; payment += 7) {
      const found = monthlyRate(1000, payment, count)
      assert.ok(found > previous, `${payment} x ${count}`)
      previous = found
    }
  }
})
