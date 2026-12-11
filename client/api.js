async function request(path, method, key, data) {
  const headers = { 'Content-Type': 'application/json' }
  if (key) headers.Authorization = 'Bearer ' + key
  let response
  try {
    response = await fetch('/api' + path, { method, headers, body: JSON.stringify(data) })
  } catch {
    throw new Error('Can’t reach the server. Check your connection and try again.')
  }
  const body = await response.json().catch(() => ({}))
  if (!response.ok || !body.plan && !body.key) {
    const error = new Error(body.error || 'Something went wrong. Please try again.')
    error.status = response.status
    throw error
  }
  return body
}

export function createPlan(details) {
  return request('/plans', 'POST', null, details)
}

export function createDemo(allIn) {
  return request('/demo', 'POST', null, { allIn })
}

export function getPlan({ id, key }) {
  return request('/plans/' + id, 'GET', key)
}

export function addGuest({ id, key }, name) {
  return request(`/plans/${id}/guests`, 'POST', key, { name })
}

export function saveReply({ id, key }, guestId, reply) {
  return request(`/plans/${id}/guests/${guestId}/reply`, 'PUT', key, reply)
}

export async function replyLink({ id, key }, guestId) {
  const result = await request(`/plans/${id}/guests/${guestId}/link`, 'POST', key)
  // Everything after # stays out of the HTTP request URL and access logs.
  return `${location.origin}/#reply/${id}/${result.key}`
}
