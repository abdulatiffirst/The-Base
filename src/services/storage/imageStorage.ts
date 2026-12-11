const DB_NAME = 'the-base-images'
const STORE_NAME = 'images'
const DB_VERSION = 1

const openDb = (): Promise<IDBDatabase> => new Promise((resolve, reject) => {
  const request = indexedDB.open(DB_NAME, DB_VERSION)
  request.onupgradeneeded = () => request.result.createObjectStore(STORE_NAME)
  request.onsuccess = () => resolve(request.result)
  request.onerror = () => reject(request.error)
})

export const imageStorage = {
  async uploadImage(file: File): Promise<string> {
    const id = `local-image:${crypto.randomUUID()}`
    const db = await openDb()
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, 'readwrite')
      transaction.objectStore(STORE_NAME).put(file, id)
      transaction.oncomplete = () => resolve()
      transaction.onerror = () => reject(transaction.error)
    })
    db.close()
    return id
  },
  async getImageUrl(path: string | null): Promise<string | null> {
    if (!path) return null
    if (!path.startsWith('local-image:')) return path
    try {
      const db = await openDb()
      const file = await new Promise<Blob | undefined>((resolve, reject) => {
        const request = db.transaction(STORE_NAME, 'readonly').objectStore(STORE_NAME).get(path)
        request.onsuccess = () => resolve(request.result as Blob | undefined)
        request.onerror = () => reject(request.error)
      })
      db.close()
      return file ? URL.createObjectURL(file) : null
    } catch {
      return null
    }
  },
  async deleteImage(path: string | null) {
    if (!path?.startsWith('local-image:')) return
    const db = await openDb()
    await new Promise<void>((resolve) => {
      const transaction = db.transaction(STORE_NAME, 'readwrite')
      transaction.objectStore(STORE_NAME).delete(path)
      transaction.oncomplete = () => resolve()
      transaction.onerror = () => resolve()
    })
    db.close()
  },
}
