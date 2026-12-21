export type Category = 'scam' | 'unauthorized_linking' | 'account_compromise'
export type ReviewStatus = 'legacy_published' | 'pending' | 'under_review' | 'evidence_reviewed' | 'disputed' | 'retracted' | 'archived'
export interface BankInfo { bankName: string; bankNumber: string; name: string }
export interface LinkIdentifier { provider: string; identifier: string | null; controlledBy: 'owner' | 'other' | 'shared' | 'unknown'; authorization: 'authorized' | 'unauthorized' | 'unknown' | 'not_applicable' }
export interface PublicProfile {
  id: string
  fbName: string
  realName: string | null
  fbUID: string[]
  phone: string | null
  bank: BankInfo[]
  mailMasked: string | null
  linkWarn: string | null
  categories: Category[]
  status: ReviewStatus
  reportIds: string[]
  reportCount: number
  eventDate: string | null
  method: { vi_VN: string; en_US: string } | null
  links?: LinkIdentifier[]
  /** Further warning posts about the same person, after the primary linkWarn. */
  extraWarnLinks?: string[]
}
export interface LegitProfile {
  id: string; fbName: string; fbUID: string[]; bank: BankInfo[]; service: string[]
  fbLink?: string; verificationSource?: string; lastReviewed?: string
}
export interface Manifest { version: string; generatedFrom: string; profileCount: number; legitCount: number; chunks: string[]; categories: Record<string, number> }
export interface Stats { totalProfiles: number; totalLegit: number; withFbUID: number; withPhone: number; withBank: number; withLinkWarn: number; categories: Record<string, number> }
export type MatchKind = 'exact-identifier' | 'exact-name' | 'token' | 'substring' | 'fuzzy'
export interface SearchHit { profile: PublicProfile; score: number; kind: MatchKind; matchedField: string }
