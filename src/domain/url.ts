export function safeExternalUrl(input: unknown): string | null {
  if (!input || typeof input !== 'string') return null
  try {
    const u = new URL(input.trim())
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return null
    return u.toString()
  } catch { return null }
}
export function maskEmail(input: string): string {
  return input.replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, (m) => {
    const [local, domain] = m.split('@')
    return (local[0] || '*') + '***@' + domain
  })
}
