import { useEffect, useState } from 'react'
import { api } from '../../services/api'

/**
 * Renders an image from an authenticated API endpoint.
 * Fetches with the Bearer token and converts to an object URL —
 * photos are never exposed via public URLs.
 */
export function AuthImage({
  path,
  alt = 'Photo',
  className = '',
}: {
  path: string
  alt?: string
  className?: string
}) {
  const [src, setSrc] = useState<string | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let objectUrl: string | null = null
    let cancelled = false
    api
      .get(path, { responseType: 'blob' })
      .then((res) => {
        if (cancelled) return
        objectUrl = URL.createObjectURL(res.data)
        setSrc(objectUrl)
      })
      .catch(() => !cancelled && setFailed(true))
    return () => {
      cancelled = true
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [path])

  if (failed) {
    return (
      <div className={`bg-slate-200 flex items-center justify-center text-slate-400 ${className}`}>
        <span className="text-xs">No image</span>
      </div>
    )
  }
  if (!src) {
    return <div className={`bg-slate-100 animate-pulse ${className}`} />
  }
  return <img src={src} alt={alt} className={className} />
}
