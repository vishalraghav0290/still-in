import express from 'express'
import { createApp } from './app.js'
import { connectMongo } from './mongo.js'

const port = Number(process.env.PORT || 3000)
const mongo = await connectMongo(process.env.MONGODB_URI, '.data').catch(() => {
  console.error('Could not start MongoDB. Check MONGODB_URI, or check the local download and .data directory.')
  process.exit(1)
})
const app = createApp(mongo.db.collection('plans'))

if (process.argv.includes('--dev')) {
  const { createServer } = await import('vite')
  const vite = await createServer({ root: 'client', server: { middlewareMode: true } })
  app.use(vite.middlewares)
} else {
  app.use(express.static('dist'))
}

const server = app.listen(port, () => console.log(`Still In? running at http://localhost:${port}`))
async function stop() {
  server.close()
  await mongo.close()
  process.exit()
}

process.once('SIGINT', stop)
process.once('SIGTERM', stop)
