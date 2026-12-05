import type { LegitProfile } from './types'
import { parseFacebookUrl, profileUrlForUid } from './facebook'

// Presentation model for the trusted community directory. Identity and
// reputation stay separate: an entry proves only that a specific Facebook
// identifier was listed by the community. Nothing here upgrades a legacy
// record to "verified" - that requires verificationSource + lastReviewed
// fields in the data, which current records do not carry.
export interface TrustedEntry {
  id: string
  name: string
  roles: string[]
  uids: string[]
  usernames: string[]
  profileUrl: string | null
  hasIdentity: boolean
  verificationSource: string | null
  lastReviewed: string | null
}

const NUMERIC = /^\d{5,20}$/

export function validStoredProfileUrl(raw: string | undefined): string | null {
  if (!raw) return null
  const p = parseFacebookUrl(raw)
  if ((p.kind === 'numeric-id' || p.kind === 'username') && p.value) return raw
  return null
}

export function toTrustedEntry(l: LegitProfile): TrustedEntry {
  const uids: string[] = []
  const usernames: string[] = []
  for (const v of l.fbUID || []) {
    const s = String(v).trim()
    if (NUMERIC.test(s)) { if (!uids.includes(s)) uids.push(s) }
    else if (s && !usernames.includes(s)) usernames.push(s)
  }
  // Prefer an explicitly stored profile URL (validated); otherwise derive
  // the canonical profile address from the stored identifier itself - never
  // from the display name.
  let profileUrl = validStoredProfileUrl(l.fbLink)
  if (!profileUrl && uids.length) profileUrl = profileUrlForUid(uids[0])
  if (!profileUrl && usernames.length) profileUrl = 'https://www.facebook.com/' + usernames[0]
  return {
    id: l.id, name: l.fbName, roles: [...(l.service || [])],
    uids, usernames, profileUrl,
    hasIdentity: uids.length > 0 || usernames.length > 0,
    verificationSource: l.verificationSource || null,
    lastReviewed: l.lastReviewed || null,
  }
}

// Exact numeric UID matching against the directory. Usernames and similar
// names are never treated as the same account.
export function findTrustedByUid(list: LegitProfile[], uid: string): TrustedEntry[] {
  if (!NUMERIC.test(uid)) return []
  return list.filter(l => (l.fbUID || []).some(v => String(v).trim() === uid)).map(toTrustedEntry)
}

// Exact username match only (case-insensitive). A stored username is an
// identifier the directory itself recorded, so an exact hit may surface
// the entry; partial or name searches never surface trusted entries.
export function findTrustedByUsername(list: LegitProfile[], username: string): TrustedEntry[] {
  const needle = (username || '').trim().toLowerCase()
  if (!needle) return []
  return list.map(toTrustedEntry).filter(e => e.usernames.some(u => u.toLowerCase() === needle))
}
