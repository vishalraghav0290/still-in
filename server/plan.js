import { randomUUID } from 'node:crypto'
import { calculateAttendance, PlanError } from './attendance.js'
import { guestKey, hash } from './links.js'

function text(value, label, limit) {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > limit) {
    throw new PlanError(`Enter a ${label} between 1 and ${limit} characters.`)
  }
  return value.trim()
}

export function createPlan({ title, date = '', time = '', place = '' }, hostKey) {
  if (date !== '' && !validDate(date)) throw new PlanError('Enter a valid date.')
  if (typeof time !== 'string' || (time && !/^([01]\d|2[0-3]):[0-5]\d$/.test(time))) {
    throw new PlanError('Enter a valid time.')
  }
  return {
    _id: randomUUID(),
    hostHash: hash(hostKey),
    version: 0,
    title: text(title, 'plan name', 60),
    date, time,
    place: place === '' ? '' : text(place, 'location', 80),
    guests: []
  }
}

function validDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(value)
  return !isNaN(date) && date.toISOString().startsWith(value)
}

export function addGuest(plan, name, hostKey) {
  name = text(name, 'guest name', 32)
  if (plan.guests.length >= 100) throw new PlanError('This plan has reached 100 guests.')
  if (plan.guests.some(g => g.name.toLowerCase() === name.toLowerCase())) {
    throw new PlanError('That name is taken. Try adding a last initial.')
  }
  const id = randomUUID()
  const guest = { id, name, keyHash: hash(guestKey(hostKey, id)), reply: null }
  plan.guests.push(guest)
  return guest
}

export function readReply({ choice, dependsOn }) {
  if (choice === 'in' || choice === 'out') return { choice }
  if (choice === 'if' && typeof dependsOn === 'string') return { choice, dependsOn }
  throw new PlanError('Choose a reply and, for a conditional yes, another guest.')
}

// Explicit fields keep credentials out of every plan response.
export function planView(plan) {
  const { _id, title, date, time, place, version, demo } = plan
  return { id: _id, title, date, time, place, version, demo, ...calculateAttendance(plan.guests) }
}

export function dinnerDemo(hostKey, allIn) {
  const saturday = new Date()
  saturday.setUTCDate(saturday.getUTCDate() + (6 - saturday.getUTCDay() || 7))
  const plan = createPlan({
    title: 'Pasta Night', date: saturday.toISOString().slice(0, 10),
    time: '19:00', place: 'Alex’s place'
  }, hostKey)
  plan.demo = true
  const alex = addGuest(plan, 'Alex', hostKey)
  alex.reply = { choice: allIn ? 'in' : 'out' }
  for (const name of ['Maya', 'Sam']) {
    addGuest(plan, name, hostKey).reply = { choice: 'if', dependsOn: alex.id }
  }
  addGuest(plan, 'Jamie', hostKey).reply = { choice: 'in' }
  return plan
}
