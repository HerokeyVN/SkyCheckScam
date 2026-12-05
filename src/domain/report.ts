// Smart Report domain model. Pure logic: validation, narrative building and
// Google Forms value mapping. No entry IDs live here - the adapter owns them.
import { emptyLinking, serializeLinking, validateLinking, type LinkingDetails } from './linking'
export type ReportCategory = 'scam' | 'unauthorized_linking' | 'account_takeover' | 'other'
export type LegacyScamType = 'Account Theft' | 'Payment Without Delivery' | 'Fake Middleman' | 'Fake Screenshots/Evidence' | 'Other'

export interface ReportDraft {
  category: ReportCategory
  fbUrl: string
  fbUid: string
  fbName: string
  otherId: string
  scamSubtype: LegacyScamType | ''
  transactionType: string
  agreed: string
  amount: string
  transferred: string // yes | no | unknown
  delivered: string // yes | no | partial | unknown
  originalProvider: string
  linkedProvider: string
  accessHow: string
  linkAuthorized: string // yes | no | unknown
  linkRemains: string // yes | no | unknown
  canLogin: string // yes | no | unknown
  supportContacted: string // yes | no | unknown
  changesObserved: string
  recoveryAttempts: string
  incidentDate: string
  timelineStart: string
  timelineAgreed: string
  timelineHappened: string
  timelineOutcome: string
  description: string
  evidenceUrls: string[]
  warningLinks: string
  reporterContact: string
  confirmAccurate: boolean
  // Structured multi-provider linking data (unauthorized_linking only).
  linking: LinkingDetails
}

export function emptyDraft(): ReportDraft {
  return {
    category: 'scam', fbUrl: '', fbUid: '', fbName: '', otherId: '',
    scamSubtype: '', transactionType: '', agreed: '', amount: '', transferred: 'unknown', delivered: 'unknown',
    originalProvider: '', linkedProvider: '', accessHow: '', linkAuthorized: 'unknown', linkRemains: 'unknown',
    canLogin: 'unknown', supportContacted: 'unknown', changesObserved: '', recoveryAttempts: '',
    incidentDate: '', timelineStart: '', timelineAgreed: '', timelineHappened: '', timelineOutcome: '',
    description: '', evidenceUrls: [''], warningLinks: '', reporterContact: '', confirmAccurate: false,
    linking: emptyLinking(),
  }
}

// The legacy "Type of scam" dropdown only accepts its five historical
// values. The accurate new category travels in its own form field; the
// legacy field gets the closest compatible value and unauthorized linking
// is never disguised as a payment scam.
export function legacyScamType(d: ReportDraft): LegacyScamType {
  if (d.category === 'scam') return d.scamSubtype || 'Other'
  if (d.category === 'account_takeover') return 'Account Theft'
  return 'Other'
}

export const CATEGORY_LABEL_VI: Record<ReportCategory, string> = {
  scam: 'Lừa đảo giao dịch',
  unauthorized_linking: 'Kí sinh liên kết',
  account_takeover: 'Chiếm đoạt tài khoản',
  other: 'Sự việc khác',
}

// Legacy question 1 (Contact Information of Scammer) is required by the
// form, so the identity block is composed from whatever the reporter gave.
export function composeContactInfo(d: ReportDraft): string {
  const parts: string[] = []
  if (d.fbUrl.trim()) parts.push(d.fbUrl.trim())
  if (d.fbUid.trim()) parts.push('UID: ' + d.fbUid.trim())
  if (d.fbName.trim()) parts.push('Name: ' + d.fbName.trim())
  if (d.otherId.trim()) parts.push(d.otherId.trim())
  return parts.join(' | ')
}

// Structured category details, serialized into the dedicated
// "Chi tiết bổ sung" paragraph field so nothing the user entered is lost.
export function buildDetailsBlock(d: ReportDraft): string {
  const lines: string[] = []
  const yn = (v: string) => v
  if (d.category === 'scam') {
    if (d.transactionType) lines.push('Transaction type: ' + d.transactionType)
    if (d.agreed) lines.push('Agreed: ' + d.agreed)
    if (d.amount) lines.push('Amount/item: ' + d.amount)
    lines.push('Transferred: ' + yn(d.transferred))
    lines.push('Delivered: ' + yn(d.delivered))
  } else if (d.category === 'unauthorized_linking') {
    // The structured per-provider data travels in its own form field
    // (see buildLinkingBlock); only the account-level facts stay here.
    // Legacy free-text fields are still honoured if present.
    if (d.originalProvider) lines.push('Original provider: ' + d.originalProvider)
    if (d.linkedProvider) lines.push('Linked provider (legacy free text): ' + d.linkedProvider)
    if (d.accessHow) lines.push('Access obtained via: ' + d.accessHow)
    lines.push('Owner can still log in: ' + yn(d.canLogin))
    lines.push('Official support contacted: ' + yn(d.supportContacted))
  } else if (d.category === 'account_takeover') {
    if (d.accessHow) lines.push('Affected login method: ' + d.accessHow)
    lines.push('Owner can still log in: ' + yn(d.canLogin))
    if (d.changesObserved) lines.push('Unauthorized changes: ' + d.changesObserved)
    if (d.recoveryAttempts) lines.push('Recovery attempts: ' + d.recoveryAttempts)
    lines.push('Official support contacted: ' + yn(d.supportContacted))
  }
  return lines.join('\n')
}

// The main description: the guided timeline (when used) followed by the
// reporter's own narrative. Built only from user-entered text.
export function buildDescription(d: ReportDraft): string {
  const tl: string[] = []
  if (d.timelineStart.trim()) tl.push('1. ' + d.timelineStart.trim())
  if (d.timelineAgreed.trim()) tl.push('2. ' + d.timelineAgreed.trim())
  if (d.timelineHappened.trim()) tl.push('3. ' + d.timelineHappened.trim())
  if (d.timelineOutcome.trim()) tl.push('4. ' + d.timelineOutcome.trim())
  const parts: string[] = []
  if (tl.length) parts.push(tl.join('\n'))
  if (d.description.trim()) parts.push(d.description.trim())
  return parts.join('\n\n')
}

// The serialized linking block sent to its dedicated form field. Empty
// for every other category and for a linking report with nothing declared.
export function buildLinkingBlock(d: ReportDraft): string {
  return d.category === 'unauthorized_linking' ? serializeLinking(d.linking) : ''
}

export function validateStep(d: ReportDraft, step: number): string[] {
  const errs: string[] = []
  if (step === 2) {
    if (!d.fbUrl.trim() && !d.fbUid.trim() && !d.fbName.trim() && !d.otherId.trim()) errs.push('identity')
    if (d.fbUid.trim() && !/^\d{5,20}$/.test(d.fbUid.trim())) errs.push('uidFormat')
  }
  if (step === 3) {
    if (!buildDescription(d)) errs.push('description')
    if (d.category === 'scam' && !d.scamSubtype) errs.push('subtype')
    if (d.category === 'unauthorized_linking') errs.push(...validateLinking(d.linking))
  }
  if (step === 4 || step === 5) {
    for (const u of cleanEvidenceUrls(d)) { try { const url = new URL(u); if (url.protocol !== 'http:' && url.protocol !== 'https:') errs.push('evidence') } catch { errs.push('evidence') } }
  }
  if (step === 5) {
    if (!composeContactInfo(d)) errs.push('identity')
    if (!buildDescription(d)) errs.push('description')
    if (d.category === 'unauthorized_linking') errs.push(...validateLinking(d.linking))
    if (!d.confirmAccurate) errs.push('confirm')
  }
  return errs
}

export function cleanEvidenceUrls(d: ReportDraft): string[] {
  return d.evidenceUrls.map(u => u.trim()).filter(Boolean)
}
