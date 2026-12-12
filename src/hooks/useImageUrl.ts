
import { useEffect, useState } from 'react'
import { storageProvider } from '../services/storage/storageProvider'

export function useImageUrl(path: string | null) {
  const [url, setUrl] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    let objectUrl: string | null = null

    setUrl(null)

    if (!path) return

    storageProvider.getImageUrl(path)
      .then((resolved) => {
        if (!active) return

        objectUrl = resolved?.startsWith('blob:')
          ? resolved
          : null

        setUrl(resolved)
      })
      .catch((error) => {
        console.error('Failed to resolve image URL:', error)
        if (active) setUrl(null)
      })

    return () => {
      active = false

      if (objectUrl) {
        URL.revokeObjectURL(objectUrl)
      }
    }
  }, [path])

  return url
}
