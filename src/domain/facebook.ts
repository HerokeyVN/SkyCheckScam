export interface FbParse { kind: 'numeric-id' | 'username' | 'share' | 'unknown'; value: string | null; raw: string }
const RESERVED = new Set(['profile.php','share','groups','watch','reel','reels','stories','events','pages','photo.php','permalink.php','login','help'])
export function parseFacebookUrl(input: string): FbParse {
  const raw = (input || '').trim()
  if (!raw) return { kind: 'unknown', value: null, raw }
  // bare numeric id or username
  if (/^\d{5,20}$/.test(raw)) return { kind: 'numeric-id', value: raw, raw }
  if (/^[a-zA-Z0-9.]{3,50}$/.test(raw) && !raw.includes('/')) return { kind: 'username', value: raw, raw }
  let url: URL
  try { url = new URL(/^https?:\/\//i.test(raw) ? raw : 'https://' + raw) } catch { return { kind: 'unknown', value: null, raw } }
  const host = url.hostname.replace(/^(www\.|m\.|mbasic\.)/, '')
  if (host !== 'facebook.com' && host !== 'fb.com' && host !== 'fb.me') return { kind: 'unknown', value: null, raw }
  const idParam = url.searchParams.get('id')
  if (url.pathname.replace(/\/$/, '') === '/profile.php' && idParam && /^\d+$/.test(idParam)) {
    return { kind: 'numeric-id', value: idParam, raw }
  }
  const seg = url.pathname.split('/').filter(Boolean)
  if (seg[0] === 'share' && seg.length >= 2) return { kind: 'share', value: null, raw }
  if (seg.length >= 1 && !RESERVED.has(seg[0].toLowerCase())) {
    const candidate = seg[0]
    if (/^\d{5,20}$/.test(candidate)) return { kind: 'numeric-id', value: candidate, raw }
    if (/^[a-zA-Z0-9.]{3,50}$/.test(candidate)) return { kind: 'username', value: candidate, raw }
  }
  return { kind: 'unknown', value: null, raw }
}
export function isFacebookUrl(input: string): boolean {
  return /(^|\.)facebook\.com\//i.test(input || '') || /^https?:\/\/fb\.com\//i.test(input || '')
}

// Lookup classification for the Smart Checker: the UI's result semantics are
// driven by this, so a username can never be presented as an exact UID match.
export type FbLookup =
  | { type: 'uid'; uid: string }
  | { type: 'username'; username: string }
  | { type: 'invalid' }
export function classifyFbInput(input: string): FbLookup {
  const p = parseFacebookUrl(input)
  if (p.kind === 'numeric-id' && p.value) return { type: 'uid', uid: p.value }
  if (p.kind === 'username' && p.value) return { type: 'username', username: p.value }
  return { type: 'invalid' }
}
export function profileUrlForUid(uid: string): string { return 'https://www.facebook.com/profile.php?id=' + uid }
