import type { PublicProfile } from './types'
import { safeExternalUrl } from './url'

// Presentation model: derives a safe, scannable display shape from a stored
// profile WITHOUT mutating the record. Legacy data is messy - names can be
// masked emails, multi-line bank dumps or lists of people - so a raw fbName is
// only used as the primary identity when it passes conservative checks.
// Audit of the 482 legacy records (2026-12-04): 7 names contain '@', 32 are
// longer than 48 chars, 24 contain long digit runs, 6 mention banking terms,
// 1 record has no name at all, and 91 records carry no identifier.

export type IdentityKind = 'name' | 'email' | 'uid' | 'record'

export interface IdentifierPart {
  type: 'uid' | 'phone' | 'bank' | 'mail'
  /** Short public value for uid/phone/mail; empty for bank (count only). */
  value: string
  /** Total number of identifiers of this type on the record. */
  count: number
}

export interface DisplayProfile {
  id: string
  /** Clean primary identity, or null when nothing reliable exists (use the localized record fallback). */
  primaryName: string | null
  identityKind: IdentityKind
  /** True when the stored fbName was rejected as a display name. */
  nameRejected: boolean
  categories: PublicProfile['categories']
  status: PublicProfile['status']
  identifiers: IdentifierPart[]
  hasEvidence: boolean
  reportCount: number
}

const BANKISH = /(bank|momo|zalo\s?pay|viettel\s?money|\bstk\b|account\s*(no|number))/i

export function cleanDisplayName(raw: string | null | undefined): string | null {
  if (!raw) return null
  const collapsed = raw.replace(/\s+/g, ' ').trim()
  if (!collapsed) return null
  if (collapsed.includes('@')) return null // an email address, masked or not, is not a name
  if (collapsed.length > 48) return null // long strings are dumps or lists, not names
  if (/\d{7,}/.test(collapsed)) return null // long digit runs mean account/phone data
  if (BANKISH.test(collapsed)) return null // banking vocabulary means concatenated bank data
  return collapsed
}

/** Every safe warning-post URL on a record, primary first. */
export function warnLinks(p: PublicProfile): string[] {
  const all = [p.linkWarn, ...(p.extraWarnLinks ?? [])]
  const safe: string[] = []

  for (const url of all) {
    const ok = safeExternalUrl(url)
    if (ok && !safe.includes(ok)) safe.push(ok)
  }

  return safe
}

export function toDisplayProfile(p: PublicProfile): DisplayProfile {
  const fromFb = cleanDisplayName(p.fbName)
  const fromReal = fromFb ? null : cleanDisplayName(p.realName)
  let primaryName: string | null = fromFb ?? fromReal
  let identityKind: IdentityKind = primaryName ? 'name' : 'record'
  if (!primaryName && p.mailMasked) { primaryName = p.mailMasked; identityKind = 'email' }
  if (!primaryName && p.fbUID.length) { primaryName = p.fbUID[0]; identityKind = 'uid' }

  const identifiers: IdentifierPart[] = []
  if (p.fbUID.length) identifiers.push({ type: 'uid', value: p.fbUID[0], count: p.fbUID.length })
  if (p.phone) identifiers.push({ type: 'phone', value: p.phone, count: 1 })
  if (p.bank.length) identifiers.push({ type: 'bank', value: '', count: p.bank.length })
  if (p.mailMasked) identifiers.push({ type: 'mail', value: p.mailMasked, count: 1 })

  return {
    id: p.id,
    primaryName,
    identityKind,
    nameRejected: !!p.fbName && !fromFb,
    categories: p.categories,
    status: p.status,
    identifiers,
    hasEvidence: warnLinks(p).length > 0,
    reportCount: p.reportCount
  }
}
