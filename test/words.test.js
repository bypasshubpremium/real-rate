import test from 'node:test'
import assert from 'node:assert/strict'
import { describe } from '../words.js'

const offer = (changes = {}) => Object.freeze({ cash: 1000, count: 12, payment: 100, down: 0, fee: 0, firstToday: false, ...changes })
const told = (changes, earn = null, locale = 'en-US') => describe(offer(changes), earn, locale)

test('the example offer', () => {
  const answer = told()
  assert.equal(answer.headline, '41.30%')
  assert.equal(answer.nominal, '35.07%')
  assert.equal(answer.summary, 'You pay 200.00 more than the cash price.')
  assert.deepEqual(answer.rows, [['Total you pay', '1,200.00'], ['Extra over the cash price', '200.00'], ['Monthly rate', '2.92%']])
  assert.deepEqual(answer.comparison, ['At about 41.30% a year the two cost the same. With a savings rate or inflation above that, the payments cost less in today’s money. Below it, cash does.'])
})

test('earnings give today’s value and which costs less', () => {
  assert.equal(told({}, 0).comparison[0], 'At 0.00% a year, the plan costs 1,200.00 in today’s money and cash costs 1,000.00. Cash costs less, by 200.00.')
  assert.match(told({}, 100).comparison[0], /The payments cost less, by [\d,.]+\.$/)
  assert.equal(told({ cash: 1200 }, 0).comparison[0], 'At 0.00% a year, the plan costs 1,200.00 in today’s money and cash costs 1,200.00. They cost the same.')
})

test('a plan cheaper than cash says so plainly', () => {
  const answer = told({ count: 10, payment: 90 })
  assert.match(answer.headline, /^-\d+\.\d\d%$/)
  assert.equal(answer.summary, 'This plan costs less than paying cash, by 100.00. That is why the rate is below zero.')
  assert.deepEqual(answer.rows[1], ['Saved against the cash price', '100.00'])
  assert.deepEqual(answer.comparison, ['At any savings rate or inflation of zero or more, the payments cost less than cash.'])
})

test('no interest', () => {
  const answer = told({ cash: 1200 })
  assert.deepEqual([answer.headline, answer.nominal], ['0.00%', '0.00%'])
  assert.equal(answer.summary, 'The plan adds up to the cash price, so the rate is zero.')
  assert.match(answer.comparison[0], /^At 0% the two cost the same\./)
})

test('each case without a rate says why', () => {
  assert.equal(told({ count: 1, firstToday: true }).summary, 'The only payment is made today, so nothing is borrowed and there is no rate. You pay 900.00 less than the cash price.')
  assert.equal(told({ down: 1000 }).summary, 'The down payment covers the cash price, so there is no loan to put a rate on. You pay 1,200.00 more than the cash price.')
  assert.equal(told({ fee: 1000 }).summary, 'What you pay today already covers the cash price, so there is no loan to put a rate on. You pay 1,200.00 more than the cash price.')
  const none = told({ down: 1000 })
  assert.deepEqual([none.headline, none.nominal, none.comparison.length, none.rows.length], ['No rate', '', 0, 2])
  assert.equal(told({ down: 1000 }, 5).comparison.length, 1)
})

test('very high rates are capped in words instead of running to hundreds of digits', () => {
  const answer = told({ cash: 0.001, count: 1, payment: 1e12 })
  assert.equal(answer.headline, 'Over 1,000,000%')
  assert.equal(answer.nominal, 'Over 1,000,000%')
  assert.deepEqual(answer.rows[2], ['Monthly rate', 'Over 1,000,000%'])
  assert.doesNotMatch(answer.comparison.join(' '), /Infinity|NaN|e\+/)
})

test('numbers follow the reader’s own format', () => {
  assert.equal(told({}, null, 'de-DE').rows[0][1], '1.200,00')
  assert.match(told({}, null, 'de-DE').headline, /^41,30\s%$/)
})

test('a plan within rounding of the cash price is not called cheaper or dearer', () => {
  for (const payment of [333.333333, 333.333334]) {
    const answer = told({ count: 3, payment }, 0)
    assert.equal(answer.summary, 'The plan adds up to the cash price, so the rate is zero.')
    assert.match(answer.comparison[0], /They cost the same\.$/)
    assert.match(answer.comparison[1], /^At 0% the two cost the same\./)
  }
})

test('the comparison never takes the other side from the summary', () => {
  const answer = told({ cash: 1e12, count: 99, payment: 10101010101.01 }, 0)
  assert.match(answer.summary, /costs less than paying cash/)
  assert.match(answer.comparison[1], /payments cost less than cash/)
})
