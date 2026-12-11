import { useEffect, useState } from 'react'
import { imageStorage } from '../services/storage/imageStorage'

export function useImageUrl(path: string | null) {
  const [url, setUrl] = useState<string | null>(null)
  useEffect(() => {
    let active = true
    let objectUrl: string | null = null
    imageStorage.getImageUrl(path).then((resolved) => {
      if (!active) return
      objectUrl = resolved?.startsWith('blob:') ? resolved : null
      setUrl(resolved)
    })
    return () => {
      active = false
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [path])
  return url
}
