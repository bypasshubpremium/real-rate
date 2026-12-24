import { assess, compare } from './offer.js'

const ceiling = 10000

const whyNoRate = {
  down: 'The down payment covers the cash price, so there is no loan to put a rate on.',
  'nothing-later': 'The only payment is made today, so nothing is borrowed and there is no rate.',
  today: 'What you pay today already covers the cash price, so there is no loan to put a rate on.',
}

function formatters(locale) {
  const amount = new Intl.NumberFormat(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  const percent = new Intl.NumberFormat(locale, { style: 'percent', minimumFractionDigits: 2, maximumFractionDigits: 2, signDisplay: 'negative' })
  const top = new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 0 }).format(ceiling)
  return {
    amount: (value) => amount.format(value),
    percent: (value) => value > ceiling ? `Over ${top}` : percent.format(value),
    top,
  }
}

function againstCash(extra, format) {
  if (extra === 0) return 'You pay exactly the cash price.'
  return `You pay ${format.amount(Math.abs(extra))} ${extra > 0 ? 'more' : 'less'} than the cash price.`
}

function summaryOf({ reason, extra }, format) {
  if (reason) return `${whyNoRate[reason]} ${againstCash(extra, format)}`
  if (extra === 0) return 'The plan adds up to the cash price, so the rate is zero.'
  if (extra < 0) return `This plan costs less than paying cash, by ${format.amount(-extra)}. That is why the rate is below zero.`
  return againstCash(extra, format)
}

function rowsOf({ total, extra, monthly, reason }, format) {
  const difference = [extra < 0 ? 'Saved against the cash price' : 'Extra over the cash price', format.amount(Math.abs(extra))]
  const rows = [['Total you pay', format.amount(total)], difference]
  return reason ? rows : [...rows, ['Monthly rate', format.percent(monthly)]]
}

function earningsSentence(values, earn, format) {
  const { today, cheaper, by } = compare(values, earn)
  const verdicts = { plan: `The payments cost less, by ${format.amount(by)}.`, cash: `Cash costs less, by ${format.amount(by)}.`, same: 'They cost the same.' }
  return `At ${format.percent(earn / 100)} a year, the plan costs ${format.amount(today)} in today’s money and cash costs ${format.amount(values.cash)}. ${verdicts[cheaper]}`
}

function breakEvenSentence({ reason, extra, effective }, format) {
  if (reason) return ''
  if (extra < 0) return 'At any savings rate or inflation of zero or more, the payments cost less than cash.'
  if (extra === 0) return 'At 0% the two cost the same. With a savings rate or inflation above that, the payments cost less in today’s money.'
  if (effective > ceiling) return `The two would cost the same only above ${format.top} a year. Below that, cash costs less.`
  return `At about ${format.percent(effective)} a year the two cost the same. With a savings rate or inflation above that, the payments cost less in today’s money. Below it, cash does.`
}

/**
 * Everything the page says about an offer.
 * @param {Parameters<typeof assess>[0]} values
 * @param {number | null} earn percent a year, or null when not given
 * @param {string} [locale] the reader's own when left out
 */
export function describe(values, earn, locale) {
  const format = formatters(locale)
  const offer = assess(values)
  const earnings = earn === null ? '' : earningsSentence(values, earn, format)
  return {
    headline: offer.reason ? 'No rate' : format.percent(offer.effective),
    nominal: offer.reason ? '' : format.percent(offer.nominal),
    summary: summaryOf(offer, format),
    rows: rowsOf(offer, format),
    comparison: [earnings, breakEvenSentence(offer, format)].filter(Boolean),
  }
}
