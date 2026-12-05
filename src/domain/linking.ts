// Structured account-linking model for Unauthorized Linking reports.
// The wizard keeps this structured end to end; only the Google Forms
// adapter receives a serialized, moderator-readable rendering, because
// Google Forms has no repeatable group field. Provider names and the
// incident catalogue follow Thatgamecompany's official Sky help article
// (options vary by device, so no account is assumed to have all nine).
export type SkyProviderId = 'google' | 'game_center' | 'apple' | 'facebook' | 'nintendo' | 'playstation' | 'steam' | 'huawei' | 'twitch'
export type LinkStatus = 'linked' | 'not_linked' | 'previously_linked' | 'unknown'
export type ControlledBy = 'owner' | 'other' | 'shared' | 'unknown'
export type LinkAuthorization = 'authorized' | 'unauthorized' | 'unknown' | 'not_applicable'

export interface SkyProvider {
  id: SkyProviderId
  name: string // display name, language-neutral brand form
  short: string // common abbreviation, shown as a hint only
  identifierLabel: { vi: string; en: string }
  identifierHint: { vi: string; en: string }
}

// One catalogue for the whole app: add a provider here and the selector,
// detail forms, review and serializer pick it up. Identifier hints use
// invented examples only, never real people's data.
export const SKY_PROVIDERS: SkyProvider[] = [
  { id: 'google', name: 'Google', short: 'GG', identifierLabel: { vi: 'Email Google (nên che một phần)', en: 'Google email (mask part of it)' }, identifierHint: { vi: 'Ví dụ: ten***@gmail.com', en: 'Example: na***@gmail.com' } },
  { id: 'game_center', name: 'Game Center', short: 'GC', identifierLabel: { vi: 'Tên hiển thị Game Center', en: 'Game Center display name' }, identifierHint: { vi: 'Ví dụ: TenGameCenter', en: 'Example: GameCenterName' } },
  { id: 'apple', name: 'Apple ID', short: '', identifierLabel: { vi: 'Apple ID (nên che một phần)', en: 'Apple ID (mask part of it)' }, identifierHint: { vi: 'Ví dụ: ten***@icloud.com', en: 'Example: na***@icloud.com' } },
  { id: 'facebook', name: 'Facebook', short: 'FB', identifierLabel: { vi: 'Tên hoặc liên kết Facebook', en: 'Facebook name or profile link' }, identifierHint: { vi: 'Ví dụ: facebook.com/ten.nguoi.dung', en: 'Example: facebook.com/user.name' } },
  { id: 'nintendo', name: 'Nintendo', short: '', identifierLabel: { vi: 'Tên hoặc email Nintendo Account', en: 'Nintendo Account name or email' }, identifierHint: { vi: 'Ví dụ: TenNintendo', en: 'Example: NintendoName' } },
  { id: 'playstation', name: 'PlayStation', short: 'PSN', identifierLabel: { vi: 'Online ID PlayStation', en: 'PlayStation Online ID' }, identifierHint: { vi: 'Ví dụ: TenNguoiDung', en: 'Example: UserName' } },
  { id: 'steam', name: 'Steam', short: '', identifierLabel: { vi: 'Tên hồ sơ Steam', en: 'Steam profile name' }, identifierHint: { vi: 'Ví dụ: TenSteam', en: 'Example: SteamName' } },
  { id: 'huawei', name: 'Huawei', short: '', identifierLabel: { vi: 'Huawei ID (nên che một phần)', en: 'Huawei ID (mask part of it)' }, identifierHint: { vi: 'Ví dụ: 09xx***xxx', en: 'Example: 09xx***xxx' } },
  { id: 'twitch', name: 'Twitch', short: '', identifierLabel: { vi: 'Tên người dùng Twitch', en: 'Twitch username' }, identifierHint: { vi: 'Ví dụ: ten_twitch', en: 'Example: twitch_name' } },
]
export const providerById = (id: SkyProviderId): SkyProvider => SKY_PROVIDERS.find(p => p.id === id)!

export type IncidentTypeId = 'added_without_permission' | 'other_still_can_login' | 'cannot_remove' | 'lost_access' | 'reporting_for_other' | 'other'
export const INCIDENT_TYPES: IncidentTypeId[] = ['added_without_permission', 'other_still_can_login', 'cannot_remove', 'lost_access', 'reporting_for_other', 'other']

export interface LinkedAccountEntry {
  provider: SkyProviderId
  status: LinkStatus
  controlledBy: ControlledBy
  authorization: LinkAuthorization
  identifier: string
  notes: string
}

export interface LinkingDetails {
  unknownProvider: boolean
  incidentTypes: IncidentTypeId[]
  entries: LinkedAccountEntry[]
  // Entries the user filled in and then deselected. Kept (never sent) so
  // re-selecting the provider restores the data instead of deleting it.
  preserved: Partial<Record<SkyProviderId, LinkedAccountEntry>>
}

export function emptyLinking(): LinkingDetails {
  return { unknownProvider: false, incidentTypes: [], entries: [], preserved: {} }
}

export function emptyEntry(provider: SkyProviderId): LinkedAccountEntry {
  // Every judgement field starts at "unknown": nothing is pre-judged, in
  // particular control by another person never implies "unauthorized".
  return { provider, status: 'unknown', controlledBy: 'unknown', authorization: 'unknown', identifier: '', notes: '' }
}

export function isSelected(d: LinkingDetails, id: SkyProviderId): boolean {
  return d.entries.some(e => e.provider === id)
}

// Toggle a provider. Deselecting preserves the filled entry; selecting
// restores it when present. Selection order follows the catalogue order
// so the detail forms and the review stay stable.
export function toggleProvider(d: LinkingDetails, id: SkyProviderId): void {
  const i = d.entries.findIndex(e => e.provider === id)
  if (i >= 0) {
    d.preserved[id] = d.entries[i]
    d.entries.splice(i, 1)
    return
  }
  const restored = d.preserved[id] ?? emptyEntry(id)
  delete d.preserved[id]
  const order = SKY_PROVIDERS.map(p => p.id)
  const at = d.entries.findIndex(e => order.indexOf(e.provider) > order.indexOf(id))
  if (at < 0) d.entries.push(restored); else d.entries.splice(at, 0, restored)
}

export function validateLinking(d: LinkingDetails): string[] {
  const errs: string[] = []
  if (!d.entries.length && !d.unknownProvider) errs.push('linkingEmpty')
  const seen = new Set<string>()
  for (const e of d.entries) {
    if (!providerById(e.provider)) errs.push('linkingProvider')
    if (seen.has(e.provider)) errs.push('linkingDuplicate')
    seen.add(e.provider)
  }
  return errs
}

// The controller question only applies when a link exists or existed.
export const showsController = (e: LinkedAccountEntry): boolean => e.status === 'linked' || e.status === 'previously_linked'

// Soft privacy check: identifiers or notes that look like credentials the
// moderation process never needs. Surfaced as a warning, never a block.
const SENSITIVE = /(mat khau|password|passwd|\botp\b|\btoken\b|recovery code|ma xac minh|secret key|sky id)/i
export function sensitiveWarnings(d: LinkingDetails): SkyProviderId[] {
  return d.entries.filter(e => SENSITIVE.test(e.identifier) || SENSITIVE.test(e.notes)).map(e => e.provider)
}

// ---- Moderator serialization (Vietnamese, per the form convention) -----
export const LINK_STATUS_VI: Record<LinkStatus, string> = {
  linked: 'Đang liên kết', not_linked: 'Chưa liên kết', previously_linked: 'Đã từng liên kết, hiện đã gỡ', unknown: 'Chưa xác định',
}
export const CONTROLLED_BY_VI: Record<ControlledBy, string> = {
  owner: 'Chủ tài khoản', other: 'Người khác', shared: 'Cả hai bên / đang chia sẻ', unknown: 'Chưa xác định',
}
export const AUTHORIZATION_VI: Record<LinkAuthorization, string> = {
  authorized: 'Có', unauthorized: 'Không', unknown: 'Chưa xác định', not_applicable: 'Không áp dụng',
}
export const INCIDENT_VI: Record<IncidentTypeId, string> = {
  added_without_permission: 'Có người tự ý thêm liên kết vào tài khoản',
  other_still_can_login: 'Người khác vẫn còn khả năng đăng nhập qua liên kết của họ',
  cannot_remove: 'Không thể gỡ liên kết không mong muốn',
  lost_access: 'Đã mất quyền truy cập tài khoản',
  reporting_for_other: 'Đang báo cáo sự việc thay người khác',
  other: 'Khác',
}

export function serializeLinking(d: LinkingDetails): string {
  if (!d.entries.length && !d.incidentTypes.length && !d.unknownProvider) return ''
  const lines: string[] = ['THÔNG TIN LIÊN KẾT TÀI KHOẢN', '']
  lines.push('Tổng số phương thức được khai báo: ' + d.entries.length)
  if (d.unknownProvider) lines.push('Người báo cáo chưa xác định được phương thức liên kết.')
  d.entries.forEach((e, i) => {
    const p = providerById(e.provider)
    lines.push('', `[${i + 1}] ${p.name.toUpperCase()}${p.short ? ' (' + p.short + ')' : ''}`)
    lines.push('Tình trạng: ' + LINK_STATUS_VI[e.status])
    if (showsController(e)) lines.push('Người kiểm soát: ' + CONTROLLED_BY_VI[e.controlledBy])
    if (e.authorization !== 'not_applicable') lines.push('Quyền cho phép: ' + AUTHORIZATION_VI[e.authorization])
    if (e.identifier.trim()) lines.push('Định danh: ' + e.identifier.trim())
    if (e.notes.trim()) lines.push('Ghi chú: ' + e.notes.trim())
  })
  if (d.incidentTypes.length) {
    lines.push('', 'TÌNH TRẠNG SỰ VIỆC')
    for (const t of d.incidentTypes) lines.push('- ' + INCIDENT_VI[t])
  }
  return lines.join('\n')
}

// ---- OCR assistance ------------------------------------------------------
// Recognising a provider NAME in a screenshot is not evidence about the
// link state. This only suggests providers for the user to confirm; it
// never selects, never sets a status and never marks anything unauthorized.
const PROVIDER_PATTERNS: [SkyProviderId, RegExp][] = [
  ['google', /\bgoogle\b|\bgmail\b|\bgg\b/],
  ['game_center', /game ?center|\bgc\b/],
  ['apple', /\bapple\b|\bicloud\b/],
  ['facebook', /\bfacebook\b|\bfb\b/],
  ['nintendo', /\bnintendo\b|\bswitch\b/],
  ['playstation', /playstation|\bpsn\b|\bps[45]\b/],
  ['steam', /\bsteam\b/],
  ['huawei', /\bhuawei\b/],
  ['twitch', /\btwitch\b/],
]
function fold(s: string): string {
  return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase()
}
export function detectProvidersInText(text: string): SkyProviderId[] {
  const f = fold(text)
  return PROVIDER_PATTERNS.filter(([, re]) => re.test(f)).map(([id]) => id)
}
