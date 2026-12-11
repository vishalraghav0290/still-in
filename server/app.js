import express from 'express'
import { PlanError } from './attendance.js'
import { hash, guestKey, newHostKey } from './links.js'
import { addGuest, createPlan, dinnerDemo, planView, readReply } from './plan.js'

export function createApp(plans) {
  const app = express()
  app.disable('x-powered-by')
  app.use('/api', (req, res, next) => {
    res.set('Cache-Control', 'no-store')
    next()
  }, express.json({ limit: '8kb' }))

  async function insert(plan, hostKey, res) {
    const view = planView(plan)
    await plans.insertOne(plan)
    res.status(201).json({ plan: view, hostKey })
  }

  app.post('/api/plans', (req, res) => {
    const key = newHostKey()
    return insert(createPlan(req.body ?? {}, key), key, res)
  })

  app.post('/api/demo', (req, res) => {
    const key = newHostKey()
    return insert(dinnerDemo(key, req.body?.allIn === true), key, res)
  })

  const base = '/api/plans/:planId'
  app.use(base, async (req, res, next) => {
    const key = req.get('Authorization')?.match(/^Bearer ([\w-]{43})$/)?.[1]
    const plan = key && await plans.findOne({ _id: req.params.planId })
    const digest = key && hash(key)
    if (plan && plan.hostHash === digest) req.hostKey = key
    else if (plan) req.guest = plan.guests.find(guest => guest.keyHash === digest)

    if (!req.hostKey && !req.guest) {
      return res.status(401).json({ error: 'Invalid or expired link. Ask the host for a new one.' })
    }
    req.plan = plan
    next()
  })

  app.get(base, (req, res) => {
    res.json({ plan: planView(req.plan), guestId: req.guest?.id })
  })

  async function save(plan, res) {
    const version = plan.version
    plan.version++
    const view = planView(plan)
    // A concurrent reply can make a previously valid dependency circular.
    // Only save if MongoDB still has the exact version we just checked.
    const result = await plans.replaceOne({ _id: plan._id, version }, plan)
    if (!result.matchedCount) {
      return res.status(409).json({ error: 'The plan changed. Check the latest replies and try again.' })
    }
    res.json({ plan: view })
  }

  app.post(base + '/guests', (req, res) => {
    if (!req.hostKey) return res.status(403).json({ error: 'Only the host can add guests.' })
    addGuest(req.plan, req.body?.name, req.hostKey)
    return save(req.plan, res)
  })

  const guestPath = base + '/guests/:guestId'
  app.post(guestPath + '/link', (req, res) => {
    if (!req.hostKey) return res.status(403).json({ error: 'Only the host can share links.' })
    const guest = req.plan.guests.find(g => g.id === req.params.guestId)
    if (!guest) return res.status(404).json({ error: 'Guest not found in this plan.' })
    res.json({ key: guestKey(req.hostKey, guest.id) })
  })

  app.put(guestPath + '/reply', (req, res) => {
    if (req.guest?.id !== req.params.guestId) {
      return res.status(403).json({ error: 'You can only change your own reply.' })
    }
    req.guest.reply = readReply(req.body ?? {})
    return save(req.plan, res)
  })

  app.use('/api', (req, res) => res.status(404).json({ error: 'Unknown request.' }))
  app.use((error, req, res, next) => {
    if (error instanceof PlanError) return res.status(400).json({ error: error.message })
    if (error.type === 'entity.parse.failed' || error.type === 'entity.too.large') {
      return res.status(400).json({ error: 'Check the request format and size.' })
    }
    // Raw errors may include request bodies or connection details.
    res.status(500).json({ error: 'Couldn’t reach the plan. Please try again.' })
  })

  return app
}
