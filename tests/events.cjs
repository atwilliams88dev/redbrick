const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const ts = require('typescript')
require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText, filename)
const { EMPTY_ORDER, estimate, validEventDate } = require('../src/app/events/pricing.ts')
const { dateIsBooked, saveEventRequest } = require('../src/lib/event-notion.ts')
const { GET, POST } = require('../src/app/api/events/route.ts')
const payload = { name: 'Test event', email: 'test@example.com', phone: '', date: '2099-01-15', type: 'At Redbrick', guests: 20, hours: 2, location: '', notes: '', quantities: { ...EMPTY_ORDER, pizza: 4, cookie: 20 } }
const json = data => new Response(JSON.stringify(data), { headers: { 'Content-Type': 'application/json' } })
const post = data => new Request('http://localhost/api/events', { method: 'POST', headers: { origin: 'http://localhost' }, body: JSON.stringify(data) })

test('development origin aliases accept the local form but reject other sites and ports', async () => {
  const originalEnv = process.env.NODE_ENV
  const request = origin => new Request('http://0.0.0.0:3001/api/events', { method: 'POST', headers: { origin }, body: '{}' })
  try {
    process.env.NODE_ENV = 'development'
    for (const origin of ['http://localhost:3001', 'http://127.0.0.1:3001', 'http://[::1]:3001']) {
      assert.equal((await POST(request(origin))).status, 400)
    }
    for (const origin of ['http://localhost:3002', 'https://example.com', 'null']) {
      assert.equal((await POST(request(origin))).status, 403)
    }
    process.env.NODE_ENV = 'production'
    assert.equal((await POST(request('http://localhost:3001'))).status, 403)
  } finally {
    if (originalEnv === undefined) delete process.env.NODE_ENV
    else process.env.NODE_ENV = originalEnv
  }
})

test('mixed menu preserves cents and half-hour labor', () => {
  const result = estimate({ ...EMPTY_ORDER, pizza: 2, specialty: 1, sandwich: 3, tea: 1, lemonade: 1, cookie: 5, bread: 1 }, 2.5)
  assert.equal(result.food, 10775)
  assert.equal(result.labor, 7500)
  assert.equal(result.total, 18275)
  for (const hours of [0, -1, NaN, Infinity, 2.25, 25]) assert.throws(() => estimate(EMPTY_ORDER, hours))
  for (const quantity of [-1, 1.5, 1001, NaN]) assert.throws(() => estimate({ ...EMPTY_ORDER, cookie: quantity }, 2))
  assert.equal(validEventDate('2099-02-30'), false)
  assert.equal(validEventDate('2000-01-01'), false)
  assert.equal(validEventDate('2099-01-15'), true)
})

test('Notion integration and request validation', async t => {
  const originalFetch = global.fetch
  const originalToken = process.env.NOTION_EVENTS_TOKEN
  process.env.NOTION_EVENTS_TOKEN = 'test-only-token'
  t.after(() => { global.fetch = originalFetch; if (originalToken === undefined) delete process.env.NOTION_EVENTS_TOKEN; else process.env.NOTION_EVENTS_TOKEN = originalToken })
  let calls = []
  global.fetch = async (url, options) => {
    calls.push({ url, body: JSON.parse(options.body) })
    if (calls.length === 1) return json({ results: [], has_more: true, next_cursor: 'next' })
    return json({ results: [{ properties: { 'Event Date': { date: { start: '2099-01-14', end: '2099-01-16' } } } }], has_more: false })
  }
  assert.equal(await dateIsBooked('2099-01-15'), true)
  assert.equal(calls[1].body.start_cursor, 'next')
  assert.deepEqual(calls[0].body.filter, { property: 'Status', select: { equals: 'Approved' } })
  calls = []
  global.fetch = async (url, options) => { calls.push({ url, body: JSON.parse(options.body) }); return json({ id: 'test' }) }
  await saveEventRequest(payload)
  assert.equal(calls[0].body.properties.Estimate.number, 115)
  assert.equal(calls[0].body.properties.Status.select.name, 'Pending')
  assert.equal((await POST(post({ ...payload, hours: -2 }))).status, 400)
  assert.equal((await POST(post({ ...payload, type: 'Off-site catering', location: '' }))).status, 400)
  assert.equal((await POST(post({ ...payload, quantities: {} }))).status, 400)
  assert.equal((await POST(new Request('http://localhost/api/events', { method: 'POST', body: JSON.stringify(payload) }))).status, 403)
  calls = []
  global.fetch = async (url, options) => {
    calls.push(url)
    return json({ results: [{ properties: { 'Event Date': { date: { start: payload.date } } } }], has_more: false })
  }
  for (const type of ['At Redbrick', 'Off-site catering']) assert.equal((await POST(post({ ...payload, type, location: 'Test location' }))).status, 409)
  assert.ok(calls.every(url => url.endsWith('/query')))
  global.fetch = async url => url.endsWith('/query') ? json({ results: [], has_more: false }) : json({ id: 'test' })
  assert.equal((await POST(post({ ...payload, total: 1, status: 'Approved' }))).status, 201)
  delete process.env.NOTION_EVENTS_TOKEN
  assert.equal((await GET(new Request('http://localhost/api/events?date=2099-01-15'))).status, 503)
  assert.equal((await POST(post(payload))).status, 503)
})

 test('new catering options and tiered hot coffee', () => {
  for (const [gallons, cents] of [[0, 0], [1, 2500], [2, 4500], [3, 6500], [4, 8500], [5, 10500], [10, 20500]]) {
    assert.equal(estimate({ ...EMPTY_ORDER, hotCoffee: gallons }, 1).food, cents)
  }
  for (const gallons of [1001, -1, 1.5]) assert.throws(() => estimate({ ...EMPTY_ORDER, hotCoffee: gallons }, 1))
  const result = estimate({ ...EMPTY_ORDER, coldBrew5: 1, coldBrew10: 1, hotCoffee: 4, tomatoSoup: 1, potatoSoup: 1, salad: 1, chickenSalad: 1 }, 2)
  assert.equal(result.food, 57949)
  assert.equal(result.total, 63949)
})

test('email alerts use the owner address, correct totals, and safe retries', async t => {
  const { sendEventAlert } = require('../src/lib/event-email.ts')
  const oldFetch = global.fetch
  const oldKey = process.env.RESEND_API_KEY
  const oldFrom = process.env.EVENTS_EMAIL_FROM
  t.after(() => {
    global.fetch = oldFetch
    for (const [key, value] of [['RESEND_API_KEY', oldKey], ['EVENTS_EMAIL_FROM', oldFrom]]) {
      if (value === undefined) delete process.env[key]; else process.env[key] = value
    }
  })
  delete process.env.RESEND_API_KEY
  assert.equal(await sendEventAlert(payload, 'test-id'), 'not_configured')
  process.env.RESEND_API_KEY = 'test-key'
  process.env.EVENTS_EMAIL_FROM = 'Redbrick <events@example.com>'
  const calls = []
  global.fetch = async (url, options) => {
    calls.push({ url, options, body: JSON.parse(options.body) })
    return calls.length === 1 ? new Response('', { status: 503 }) : json({ id: 'email-id' })
  }
  assert.equal(await sendEventAlert(payload, 'test-id'), 'sent')
  assert.equal(calls.length, 2)
  assert.deepEqual(calls[0].body.to, ['info@redbrick618.com'])
  assert.equal(calls[0].body.reply_to, payload.email)
  assert.match(calls[0].body.text, /Estimated total before tax: \$115\.00/)
  assert.equal(calls[0].options.headers['Idempotency-Key'], calls[1].options.headers['Idempotency-Key'])
  global.fetch = async url => url.includes('api.resend.com') ? new Response('', { status: 403 }) : url.endsWith('/query') ? json({ results: [], has_more: false }) : json({ id: 'saved-page' })
  process.env.NOTION_EVENTS_TOKEN = 'test-token'
  const oldError = console.error
  console.error = () => {}
  try { assert.equal((await POST(post(payload))).status, 201) }
  finally { console.error = oldError; delete process.env.NOTION_EVENTS_TOKEN }
})
