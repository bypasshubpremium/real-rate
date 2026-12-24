import { fieldNames, readForm } from './fields.js'
import { readHash, writeHash } from './link.js'
import { describe } from './words.js'

const longHeadline = 7
const byId = (id) => document.getElementById(id)
const firstChoices = document.querySelectorAll('input[name="first"]')

function element(tag, ...children) {
  const node = document.createElement(tag)
  node.append(...children)
  return node
}

function write(id, text) {
  if (byId(id).textContent !== text) byId(id).textContent = text
}

const readPage = () => readForm(Object.fromEntries(fieldNames.map((name) => [name, byId(name).value])), byId('first-today').checked)

function showField(name, { note = '', problem = '' }) {
  write(`${name}-note`, note)
  write(`${name}-problem`, problem)
  byId(name).setAttribute('aria-invalid', String(Boolean(problem)))
}

function waitingText(readings) {
  const isWrong = fieldNames.some((name) => name !== 'earn' && readings[name].problem)
  if (isWrong) return 'Fix what is marked to see the rate.'
  return 'Fill in the cash price, how many payments there are and how much each one is. The yearly rate shows up here.'
}

function showAnswer({ headline, nominal, summary, rows, comparison }) {
  write('headline', headline)
  byId('headline').classList.toggle('long', headline.length > longHeadline)
  write('nominal', nominal)
  byId('headline-note').hidden = !nominal
  byId('nominal-block').hidden = !nominal
  write('summary', summary)
  byId('rows').replaceChildren(...rows.map(([label, value]) => element('div', element('dt', label), element('dd', value))))
  byId('comparison').replaceChildren(...comparison.map((text) => element('p', text)))
}

function render() {
  const { readings, values, earn } = readPage()
  for (const name of fieldNames) showField(name, readings[name])
  write('waiting', values ? '' : waitingText(readings))
  byId('result').hidden = !values
  if (values) showAnswer(describe(values, earn))
}

function showLink(link, status) {
  write('copy-status', status)
  byId('link').value = link
  byId('link').hidden = !link
}

async function copyLink() {
  const { readings, values, earn } = readPage()
  const isReady = values && Object.values(readings).every((reading) => !reading.problem)
  if (!isReady) return showLink('', 'Fill in the offer and fix any marked field first.')
  const link = `${location.href.split('#')[0]}${writeHash(values, earn)}`
  try {
    await navigator.clipboard.writeText(link)
    showLink(link, 'Link copied. Anyone who has it can see these numbers.')
  } catch {
    showLink(link, 'The browser did not allow copying. Copy the link below by hand.')
  }
}

const labelOf = (name) => document.querySelector(`label[for="${name}"]`)?.textContent ?? 'First payment'

function fillFromAddress() {
  const link = readHash(location.hash)
  if (!link) return
  for (const name of fieldNames) byId(name).value = link.texts[name]
  byId(link.firstToday ? 'first-today' : 'first-month').checked = true
  write('link-problem', link.dropped.length ? `Left out of the link because it could not be read: ${link.dropped.map(labelOf).join(', ')}.` : '')
  showLink('', '')
}

function onEdit() {
  write('link-problem', '')
  showLink('', '')
  render()
}

for (const name of fieldNames) byId(name).addEventListener('input', onEdit)
for (const choice of firstChoices) choice.addEventListener('change', onEdit)
byId('copy').addEventListener('click', copyLink)
byId('link').addEventListener('focus', (event) => event.target.select())
addEventListener('hashchange', () => {
  fillFromAddress()
  render()
})

fillFromAddress()
render()
