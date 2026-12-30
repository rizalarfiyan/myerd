import { openDB, type DBSchema } from 'idb'
import type { Project } from '@/domain/project/project'
interface Local extends DBSchema {
  projects: { key: string; value: Project }
  workspace: { key: string; value: string }
}
async function connect() {
  return openDB<Local>('myerd', 1, {
    upgrade(db) {
      db.createObjectStore('projects', { keyPath: 'id' })
      db.createObjectStore('workspace')
    },
  })
}
export async function load() {
  const db = await connect()
  try {
    const projects = await db.getAll('projects')
    if (projects.some((p) => p.version !== 1)) throw new Error('Unsupported project version')
    return { projects, last: await db.get('workspace', 'last') }
  } finally {
    db.close()
  }
}
export async function commit(p: Project, remove?: string) {
  const db = await connect()
  try {
    const tx = db.transaction(['projects', 'workspace'], 'readwrite')
    const projects = tx.objectStore('projects')
    await Promise.all([
      remove ? projects.delete(remove) : undefined,
      projects.put(p),
      tx.objectStore('workspace').put(p.id, 'last'),
      tx.done,
    ])
  } finally {
    db.close()
  }
}
