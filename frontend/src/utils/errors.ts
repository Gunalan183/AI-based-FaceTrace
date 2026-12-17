import axios from 'axios'

/** Extract a human-readable message from an API error, including 422 validation arrays. */
export function errMsg(e: unknown, fallback: string): string {
  if (axios.isAxiosError(e)) {
    const d = e.response?.data?.detail
    if (typeof d === 'string') return d
    if (Array.isArray(d)) {
      const msgs = d
        .map((item) => {
          const loc = Array.isArray(item?.loc) ? item.loc.filter((p: unknown) => p !== 'body').join('.') : ''
          const msg = item?.msg ?? 'invalid value'
          return loc ? `${loc}: ${msg}` : msg
        })
        .filter(Boolean)
      if (msgs.length) return msgs.join('; ')
    }
  }
  return fallback
}
