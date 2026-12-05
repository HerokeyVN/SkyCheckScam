import { classifyFbInput } from './facebook'
import { findTrustedByUid, findTrustedByUsername, type TrustedEntry } from './trusted'
import { searchProfiles } from './search'
import type { LegitProfile, PublicProfile, SearchHit } from './types'

// Shared Facebook lookup workflow used by BOTH the Homepage and the Smart
// Checker, so the same input always produces the same result semantics.
// A username-only input ends in uid_required and is never reported as a
// completed UID check; its matches stay labelled unverified references.
export type FacebookLookupStatus = 'uid_required' | 'exact_match' | 'no_exact_match' | 'invalid_input' | 'lookup_error'
export interface FbLookupResult {
  status: FacebookLookupStatus
  uid: string | null
  username: string | null
  exactHits: SearchHit[]
  usernameHits: SearchHit[]
  trustedHits: TrustedEntry[]
}
export interface LookupData { profiles: PublicProfile[]; legit: LegitProfile[] }

const EMPTY: FbLookupResult = { status: 'invalid_input', uid: null, username: null, exactHits: [], usernameHits: [], trustedHits: [] }

export function performUidLookup(data: LookupData, uidRaw: string): FbLookupResult {
  const c = classifyFbInput(uidRaw)
  if (c.type === 'username') return { ...EMPTY, status: 'uid_required', username: c.username, usernameHits: searchProfiles(data.profiles, c.username, 20), trustedHits: findTrustedByUsername(data.legit, c.username) }
  if (c.type !== 'uid') return { ...EMPTY }
  const exactHits = searchProfiles(data.profiles, c.uid, 20)
  return {
    status: exactHits.length ? 'exact_match' : 'no_exact_match',
    uid: c.uid, username: null,
    exactHits, usernameHits: [], trustedHits: findTrustedByUid(data.legit, c.uid),
  }
}

export function performFbLookup(data: LookupData, input: string): FbLookupResult {
  const c = classifyFbInput(input)
  if (c.type === 'uid') return performUidLookup(data, c.uid)
  if (c.type === 'username') return { ...EMPTY, status: 'uid_required', username: c.username, usernameHits: searchProfiles(data.profiles, c.username, 20), trustedHits: findTrustedByUsername(data.legit, c.username) }
  return { ...EMPTY }
}

// Homepage gate: the UID flow only activates for input that is recognisably
// a Facebook profile identifier or URL. Generic name, phone and bank
// searches keep their existing behaviour. Bare numbers count only in the
// realistic Facebook UID length range (14-17 digits in the published dataset), so phone and bank numbers are not
// hijacked into the UID flow.
export function shouldUseFbFlow(input: string): boolean {
  const s = (input || '').trim()
  if (/facebook\.com|fb\.com|fb\.me/i.test(s)) return true
  if (/^profile\.php\?/i.test(s)) return true
  if (/^\d{14,17}$/.test(s)) return true
  return false
}
