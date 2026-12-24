import test from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { fieldNames } from '../fields.js'

const read = (name) => readFileSync(new URL(`../${name}`, import.meta.url), 'utf8')
const html = read('index.html')
const app = read('app.js')
const scripts = readdirSync(new URL('..', import.meta.url)).filter((name) => name.endsWith('.js'))

test('the page allows only its own files and no connections', () => {
  assert.ok(html.includes(`content="default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'none'; base-uri 'none'; form-action 'none'"`))
  assert.doesNotMatch(html, /\sstyle=|<style|\son[a-z]+=|https?:|(?:src|href)="\//)
})

test('every field has a label, a place for its note and one for its problem', () => {
  for (const name of fieldNames) {
    const field = html.match(new RegExp(`<input[^>]*id="${name}"[^>]*>`))?.[0]
    assert.ok(field, name)
    assert.ok(field.includes('autocomplete="off"'), name)
    assert.ok(field.includes('type="text"'), name)
    assert.doesNotMatch(field, /maxlength|\sname=/)
    assert.ok(html.includes(`for="${name}"`), name)
    assert.match(field, new RegExp(`aria-describedby="[^"]*${name}-note ${name}-problem`), name)
    assert.ok(html.includes(`id="${name}-note"`) && html.includes(`id="${name}-problem"`), name)
  }
})

test('every id the script asks for is on the page', () => {
  for (const [, id] of app.matchAll(/(?:byId|write)\('([\w-]+)'/g)) assert.ok(html.includes(`id="${id}"`), id)
})

test('nothing can put the numbers in storage or send them, and nothing writes markup', () => {
  assert.ok(scripts.includes('app.js'))
  for (const name of scripts) assert.doesNotMatch(read(name), /localStorage|sessionStorage|indexedDB|cookie|history\.|fetch\(|XMLHttpRequest|sendBeacon|WebSocket|console\.|innerHTML|insertAdjacentHTML/, name)
})

test('the address is read, never written', () => {
  for (const name of scripts) assert.doesNotMatch(read(name), /location(\.\w+)?\s*=[^=]|location\.(assign|replace)/, name)
  for (const name of scripts.filter((each) => each !== 'app.js')) assert.doesNotMatch(read(name), /location/, name)
})
