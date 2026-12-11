import { createHash, createHmac, randomBytes } from 'node:crypto'

export function newHostKey() {
  return randomBytes(32).toString('base64url')
}

export function hash(key) {
  return createHash('sha256').update(key).digest('hex')
}

// The host can copy the same private link again without storing a usable key in MongoDB.
export function guestKey(hostKey, guestId) {
  return createHmac('sha256', hostKey).update(guestId).digest('base64url')
}
