import { useEffect, useState } from 'react'
import { createDemo, getPlan } from './api.js'

// Only announce which plan changed. Each tab fetches it with its own key.
const changes = window.BroadcastChannel && new BroadcastChannel('still-in')

export function savedPlans() {
  try {
    return JSON.parse(localStorage.getItem('still-in-plans')) || []
  } catch {
    return []
  }
}

export function openPlan({ plan, hostKey }, replace = false) {
  const hash = `#host/${plan.id}/${hostKey}`
  // Keep one recent demo. Old links still work and keep their saved replies.
  const others = savedPlans().filter(p => !plan.demo || !p.demo)
  const entry = { title: plan.title, hash, demo: plan.demo }
  try {
    localStorage.setItem('still-in-plans', JSON.stringify([entry, ...others]))
  } catch {
    // The host can still bookmark the private address when storage is disabled.
  }
  if (replace) location.replace(hash)
  else location.hash = hash
}

function readLink(hash) {
  const match = /^#(host|reply)\/([0-9a-f-]{36})\/([\w-]{43})$/.exec(hash)
  if (!match) return null
  return { host: match[1] === 'host', id: match[2], key: match[3] }
}

export function usePlan(hash) {
  const access = readLink(hash)
  const [plan, setPlan] = useState(null)
  const [guestId, setGuestId] = useState(null)
  const [error, setError] = useState('')
  const host = access?.host

  function showPlan(next) {
    // A refresh started before an edit may finish after its response.
    setPlan(current => !current || next.version > current.version ? next : current)
    setError('')
  }

  function onSave(next) {
    showPlan(next)
    changes?.postMessage(next.id)
  }

  async function refresh() {
    try {
      if (!hash) {
        const recent = savedPlans()[0]
        if (recent) location.replace(recent.hash)
        else openPlan(await createDemo(false), true)
        return
      }
      if (!access) throw new Error('This link is incomplete. Ask the host for a new one.')
      const result = await getPlan(access)
      const isHostKey = !result.guestId
      if (host !== isHostKey) throw new Error('This link is invalid. Check the original link.')
      setGuestId(result.guestId)
      showPlan(result.plan)
    } catch (error) {
      setError(error.message)
    }
  }

  useEffect(() => {
    refresh()
    if (!access) return
    const check = () => { if (!document.hidden) refresh() }
    const fromTab = event => { if (event.data === access.id) refresh() }
    changes?.addEventListener('message', fromTab)
    const timer = setInterval(check, 8000)
    window.addEventListener('focus', check)
    return () => {
      changes?.removeEventListener('message', fromTab)
      clearInterval(timer)
      window.removeEventListener('focus', check)
    }
  }, [hash])

  useEffect(() => {
    document.title = plan ? plan.title + ' · Still In?' : 'Still In?'
  }, [plan])

  return { plan, guestId, access, host, error, setError, refresh, onSave }
}
