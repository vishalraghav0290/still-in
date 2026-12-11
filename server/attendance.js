export class PlanError extends Error {}

// Only the original replies live in MongoDB. Recalculate the whole plan on each read or edit.
export function calculateAttendance(guests) {
  const byId = new Map(guests.map(guest => [guest.id, guest]))
  const visiting = new Set()
  const statuses = new Map()

  function statusOf(guest) {
    if (statuses.has(guest.id)) return statuses.get(guest.id)
    if (visiting.has(guest.id)) {
      throw new PlanError('That would create a circle. Choose another guest or reply directly.')
    }

    const reply = guest.reply
    let status = 'waiting'
    if (reply?.choice === 'in') status = 'confirmed'
    if (reply?.choice === 'out') status = 'declined'

    if (reply?.choice === 'if') {
      const other = byId.get(reply.dependsOn)
      if (!other) throw new PlanError('Choose a guest from this plan.')
      if (other === guest) throw new PlanError('You can’t depend on yourself.')

      visiting.add(guest.id)
      // A decline stops the chain. It doesn't turn the rider's reply into a decline.
      if (statusOf(other) === 'confirmed') status = 'confirmed'
      visiting.delete(guest.id)
    }

    statuses.set(guest.id, status)
    return status
  }

  const counts = { confirmed: 0, waiting: 0, declined: 0 }
  const results = guests.map(guest => {
    const { id, name, reply } = guest
    const status = statusOf(guest)
    counts[status]++
    const other = byId.get(reply?.dependsOn)
    let reason = ''
    if (!reply) reason = 'No reply yet'
    if (other) reason = status === 'waiting' ? `Waiting on ${other.name}` : `If ${other.name} is in`
    return { id, name, reply, status, reason }
  })

  return { counts, guests: results }
}
