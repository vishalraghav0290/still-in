import test from 'node:test'
import assert from 'node:assert/strict'
import { calculateAttendance } from '../server/attendance.js'

const chain = [
  { id: 'a', name: 'Ava', reply: { choice: 'if', dependsOn: 'b' } },
  { id: 'b', name: 'Ben', reply: { choice: 'if', dependsOn: 'c' } },
  { id: 'c', name: 'Cal', reply: { choice: 'in' } }
]

test('two steps follow the last reply without overwriting the chain', () => {
  const guests = structuredClone(chain)
  assert.equal(calculateAttendance(guests).counts.confirmed, 3)
  guests[2].reply = { choice: 'out' }
  const view = calculateAttendance(guests)
  assert.deepEqual(view.counts, { confirmed: 0, waiting: 2, declined: 1 })
  assert.deepEqual(view.guests.map(g => g.reason), ['Waiting on Ben', 'Waiting on Cal', ''])
  guests[2].reply = { choice: 'in' }
  assert.equal(calculateAttendance(guests).counts.confirmed, 3)
  assert.deepEqual(guests, chain)
})

test('a missing reply leaves everyone up the chain waiting', () => {
  const guests = structuredClone(chain)
  guests[2].reply = null
  const view = calculateAttendance(guests)
  assert.equal(view.counts.waiting, 3)
  assert.equal(view.guests[2].reason, 'No reply yet')
})

test('rejects a three-person circle even if the last guest is visited first', () => {
  const guests = structuredClone(chain)
  guests[2].reply = { choice: 'if', dependsOn: 'a' }
  assert.throws(() => calculateAttendance(guests.reverse()), /circle/)
})
