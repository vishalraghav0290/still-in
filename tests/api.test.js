import { after, before, test } from 'node:test'
import { once } from 'node:events'
import { randomUUID } from 'node:crypto'
import assert from 'node:assert/strict'
import { createApp } from '../server/app.js'
import { connectMongo } from '../server/mongo.js'

let mongo, plans, server, origin

before(async () => {
  mongo = await connectMongo(process.env.TEST_MONGODB_URI)
  plans = mongo.db.collection('test_' + randomUUID())
  server = createApp(plans).listen(0, '127.0.0.1')
  await once(server, 'listening')
  origin = `http://127.0.0.1:${server.address().port}/api`
})

after(async () => {
  server?.close()
  await plans?.drop()
  await mongo?.close()
})

async function request(method, path, key, data, status = 200) {
  const headers = { 'Content-Type': 'application/json' }
  if (key) headers.Authorization = 'Bearer ' + key
  const response = await fetch(origin + path, { method, headers, body: JSON.stringify(data) })
  const body = await response.json()
  if (status) assert.equal(response.status, status, body.error)
  assert.equal(response.headers.get('cache-control'), 'no-store')
  return { ...body, status: response.status }
}

async function setupDemo() {
  const { plan, hostKey } = await request('POST', '/demo', null, { allIn: true }, 201)
  const path = '/plans/' + plan.id
  const guests = {}
  for (const guest of plan.guests) {
    const url = path + '/guests/' + guest.id
    const { key } = await request('POST', url + '/link', hostKey)
    guests[guest.name] = { id: guest.id, url, key }
  }
  return { plan, hostKey, path, ...guests }
}

function reply(guest, choice, dependsOn, status) {
  return request('PUT', guest.url + '/reply', guest.key, { choice, dependsOn }, status)
}

test('dinner cancellation and recovery persist in one MongoDB document', async () => {
  const { plan, path, hostKey, Alex, Maya, Sam } = await setupDemo()
  assert.deepEqual(plan.counts, { confirmed: 4, waiting: 0, declined: 0 })
  const cancelled = await reply(Alex, 'out')
  assert.deepEqual(cancelled.plan.counts, { confirmed: 1, waiting: 2, declined: 1 })
  assert.deepEqual(cancelled.plan.guests.slice(1, 3).map(g => g.reason), ['Waiting on Alex', 'Waiting on Alex'])

  await reply(Maya, 'in')
  const refreshed = await request('GET', path, hostKey)
  assert.deepEqual(refreshed.plan.counts, { confirmed: 2, waiting: 1, declined: 1 })
  const doc = await plans.findOne({ _id: plan.id })
  assert.equal(doc.version, 2)
  assert.deepEqual(doc.guests.find(g => g.id === Sam.id).reply, { choice: 'if', dependsOn: Alex.id })
  assert.ok(doc.guests.every(g => !('status' in g)))
  assert.ok(!('counts' in doc))
})

test('host creates a plan and adds a guest who can reuse a private link', async () => {
  const { plan, hostKey } = await request('POST', '/plans', null, { title: 'Dinner' }, 201)
  const path = '/plans/' + plan.id
  const added = await request('POST', path + '/guests', hostKey, { name: 'June' })
  const [june] = added.plan.guests
  assert.equal(june.reason, 'No reply yet')
  const url = path + '/guests/' + june.id
  const { key } = await request('POST', url + '/link', hostKey)
  const second = await request('POST', url + '/link', hostKey)
  assert.ok(key && key === second.key && key !== hostKey)
  const saved = await reply({ url, key }, 'in')
  const fromGuest = await request('GET', path, key)
  assert.equal(fromGuest.guestId, june.id)
  assert.equal(fromGuest.plan.counts.confirmed, 1)
  const doc = await plans.findOne({ _id: plan.id })
  for (const value of [plan, added, saved, fromGuest]) {
    assert.doesNotMatch(JSON.stringify(value), /hostHash|keyHash|hostKey/)
    assert.ok(!JSON.stringify(value).includes(doc.hostHash))
    assert.ok(!JSON.stringify(value).includes(doc.guests[0].keyHash))
  }
  const contents = JSON.stringify([plan, added, saved, fromGuest, doc])
  assert.ok(!contents.includes(hostKey) && !contents.includes(key))
})

test('a guest cannot change another reply, invite people, or obtain a link', async () => {
  const { hostKey, path, Alex, Maya } = await setupDemo()
  await reply({ ...Alex, key: Maya.key }, 'out', null, 403)
  await reply({ ...Alex, key: hostKey }, 'out', null, 403)
  await request('POST', Alex.url + '/link', Maya.key, {}, 403)
  await request('POST', path + '/guests', Maya.key, { name: 'Eve' }, 403)
  await request('GET', path, 'a'.repeat(43), undefined, 401)
  await request('GET', path, null, undefined, 401)
  const { plan } = await request('GET', path, hostKey)
  assert.equal(plan.version, 0)
  assert.equal(plan.counts.confirmed, 4)
})

test('self-links, another plan, circles and invalid replies leave the plan unchanged', async () => {
  const { hostKey, path, Alex, Maya } = await setupDemo()
  const other = await setupDemo()
  await reply(Alex, 'if', Alex.id, 400)
  await reply(Alex, 'if', other.Alex.id, 400)
  await reply(Alex, 'if', undefined, 400)
  await reply(Alex, 'maybe', undefined, 400)
  await reply(Alex, 'if', Maya.id, 400)
  await request('GET', path, other.Alex.key, undefined, 401)
  const { plan } = await request('GET', path, hostKey)
  assert.equal(plan.version, 0)
  assert.equal(plan.counts.confirmed, 4)
})

test('two valid edits based on one version cannot make a circle together', { timeout: 10000 }, async t => {
  const { Alex, Jamie, hostKey, path } = await setupDemo()

  // Hold the first write until BOTH requests have validated version 0.
  const replace = plans.replaceOne.bind(plans)
  const ready = Promise.withResolvers()
  let arrivals = 0
  t.mock.method(plans, 'replaceOne', async (...args) => {
    if (++arrivals === 2) ready.resolve()
    await ready.promise
    return replace(...args)
  })
  const edits = await Promise.all([
    reply(Alex, 'if', Jamie.id, null),
    reply(Jamie, 'if', Alex.id, null)
  ])
  assert.deepEqual(edits.map(r => r.status).sort(), [200, 409])
  const { plan } = await request('GET', path, hostKey)
  assert.equal(plan.version, 1)
  assert.equal(plan.counts.confirmed, 4)
  const [loser, winner] = edits[0].status === 409 ? [Alex, Jamie] : [Jamie, Alex]
  await reply(loser, 'if', winner.id, 400)
})

test('invalid plan details and ambiguous guest names produce useful errors', async () => {
  await request('POST', '/plans', null, { title: '  ' }, 400)
  await request('POST', '/plans', null, { title: 'Day trip', date: '2027-02-29' }, 400)
  const { path, hostKey } = await setupDemo()
  await request('POST', path + '/guests', hostKey, { name: ' ' }, 400)
  const duplicate = await request('POST', path + '/guests', hostKey, { name: ' aLex ' }, 400)
  assert.match(duplicate.error, /last initial/)
  const { plan } = await request('GET', path, hostKey)
  assert.equal(plan.version, 0)
  assert.equal(plan.guests.length, 4)
})

test('a caller cannot override the guest or counts through the reply body', async () => {
  const { Alex, Maya } = await setupDemo()
  const { plan } = await request('PUT', Maya.url + '/reply', Maya.key, {
    guestId: Alex.id, choice: 'out', status: 'confirmed', counts: { confirmed: 100 }
  })
  assert.equal(plan.guests.find(g => g.id === Alex.id).status, 'confirmed')
  assert.equal(plan.guests.find(g => g.id === Maya.id).status, 'declined')
  assert.deepEqual(plan.counts, { confirmed: 3, waiting: 0, declined: 1 })
})
