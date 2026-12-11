import { mkdir } from 'node:fs/promises'
import { MongoClient } from 'mongodb'

export async function connectMongo(uri, dataPath) {
  let local
  if (!uri) {
    const { MongoMemoryServer } = await import('mongodb-memory-server-core')
    if (dataPath) await mkdir(dataPath, { recursive: true })
    local = await MongoMemoryServer.create({ instance: { dbPath: dataPath } })
    uri = local.getUri('still_in')
  }

  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 5000 })
  await client.connect()
  return {
    db: client.db(),
    async close() {
      await client.close()
      await local?.stop()
    }
  }
}
