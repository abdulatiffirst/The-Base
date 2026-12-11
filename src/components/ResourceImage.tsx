import { useEffect, useState } from 'react'
import { ImageOff } from 'lucide-react'
import { useImageUrl } from '../hooks/useImageUrl'

export function ResourceImage({ path, alt, compact = false }: { path: string | null; alt: string; compact?: boolean }) {
  const url = useImageUrl(path)
  const [broken, setBroken] = useState(false)
  useEffect(() => setBroken(false), [path])
  const showImage = Boolean(url) && !broken
  return <div className={`resource-image ${compact ? 'resource-image-compact' : ''}`}>
    {showImage ? <img src={url ?? undefined} alt={alt} onError={() => setBroken(true)} /> : <div className="image-placeholder"><ImageOff size={18} /><span>No image</span></div>}
  </div>
}
