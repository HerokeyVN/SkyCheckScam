import { describe, expect, it } from 'vitest'
import {
  SKY_PROVIDERS, emptyLinking, emptyEntry, toggleProvider, isSelected, validateLinking,
  serializeLinking, detectProvidersInText, sensitiveWarnings, type LinkingDetails,
} from '../src/domain/linking'
import { emptyDraft, validateStep, buildLinkingBlock } from '../src/domain/report'
import { buildFieldMap, REPORT_ENTRIES } from '../src/infrastructure/reportSubmission'

function withEntries(...providers: Parameters<typeof emptyEntry>[0][]): LinkingDetails {
  const d = emptyLinking()
  for (const p of providers) toggleProvider(d, p)
  return d
}

describe('provider catalogue', () => {
  it('has exactly the nine official providers with unique stable ids', () => {
    expect(SKY_PROVIDERS).toHaveLength(9)
    expect(new Set(SKY_PROVIDERS.map(p => p.id)).size).toBe(9)
    expect(SKY_PROVIDERS.map(p => p.id)).toEqual(['google', 'game_center', 'apple', 'facebook', 'nintendo', 'playstation', 'steam', 'huawei', 'twitch'])
  })
  it('keeps Google, Game Center and Apple ID distinct, and includes Huawei and Twitch', () => {
    const ids = SKY_PROVIDERS.map(p => p.id)
    expect(ids).toContain('huawei'); expect(ids).toContain('twitch')
    expect(ids.indexOf('google')).not.toBe(ids.indexOf('game_center'))
    expect(ids.indexOf('game_center')).not.toBe(ids.indexOf('apple'))
  })
})

describe('provider selection', () => {
  it('selects one provider with honest unknown defaults', () => {
    const d = withEntries('google')
    expect(d.entries).toHaveLength(1)
    expect(d.entries[0]).toMatchObject({ provider: 'google', status: 'unknown', controlledBy: 'unknown', authorization: 'unknown' })
  })
  it('selects three providers in catalogue order regardless of click order', () => {
    const d = withEntries('nintendo', 'google', 'game_center')
    expect(d.entries.map(e => e.provider)).toEqual(['google', 'game_center', 'nintendo'])
  })
  it('selects all nine without duplicates', () => {
    const d = emptyLinking()
    for (const p of SKY_PROVIDERS) toggleProvider(d, p.id)
    expect(d.entries).toHaveLength(9)
    expect(new Set(d.entries.map(e => e.provider)).size).toBe(9)
  })
  it('deselecting preserves filled data and reselecting restores it', () => {
    const d = withEntries('google')
    d.entries[0].identifier = 'ten***@gmail.com'
    d.entries[0].status = 'linked'
    toggleProvider(d, 'google')
    expect(isSelected(d, 'google')).toBe(false)
    expect(d.entries).toHaveLength(0)
    toggleProvider(d, 'google')
    expect(d.entries[0].identifier).toBe('ten***@gmail.com')
    expect(d.entries[0].status).toBe('linked')
  })
  it('no provider selected fails validation unless the unknown option is set', () => {
    const d = emptyLinking()
    expect(validateLinking(d)).toContain('linkingEmpty')
    d.unknownProvider = true
    expect(validateLinking(d)).toEqual([])
  })
})

describe('entry states', () => {
  it('covers owner / other / shared control and the authorization spectrum', () => {
    const d = withEntries('google', 'nintendo', 'steam')
    Object.assign(d.entries[0], { status: 'linked', controlledBy: 'owner', authorization: 'authorized' })
    Object.assign(d.entries[1], { status: 'linked', controlledBy: 'other', authorization: 'unauthorized' })
    Object.assign(d.entries[2], { status: 'previously_linked', controlledBy: 'shared', authorization: 'unknown', identifier: '' })
    const out = serializeLinking(d)
    expect(out).toContain('Người kiểm soát: Chủ tài khoản')
    expect(out).toContain('Người kiểm soát: Người khác')
    expect(out).toContain('Quyền cho phép: Không')
    expect(out).toContain('Đã từng liên kết, hiện đã gỡ')
    expect(out).not.toContain('Định danh')
  })
  it('an unlinked provider serializes without a controller line', () => {
    const d = withEntries('apple')
    d.entries[0].status = 'not_linked'
    const out = serializeLinking(d)
    expect(out).toContain('Tình trạng: Chưa liên kết')
    expect(out).not.toContain('Người kiểm soát')
  })
  it('third-party control never auto-implies unauthorized', () => {
    const e = emptyEntry('google')
    e.controlledBy = 'other'
    expect(e.authorization).toBe('unknown')
  })
})

describe('serialization to the form', () => {
  it('serializes a single provider completely', () => {
    const d = withEntries('google')
    Object.assign(d.entries[0], { status: 'linked', controlledBy: 'owner', authorization: 'authorized', identifier: 'ten***@gmail.com' })
    const out = serializeLinking(d)
    expect(out).toContain('Tổng số phương thức được khai báo: 1')
    expect(out).toContain('[1] GOOGLE (GG)')
    expect(out).toContain('Định danh: ten***@gmail.com')
  })
  it('serializes many providers, keeps Vietnamese unicode and notes, lists incident types', () => {
    const d = withEntries('google', 'game_center', 'nintendo')
    d.entries[2].notes = 'Liên kết được thêm trong thời gian cho mượn tài khoản'
    d.incidentTypes = ['added_without_permission', 'cannot_remove']
    const out = serializeLinking(d)
    expect(out).toContain('[3] NINTENDO')
    expect(out).toContain('Ghi chú: Liên kết được thêm trong thời gian cho mượn tài khoản')
    expect(out).toContain('TÌNH TRẠNG SỰ VIỆC')
    expect(out).toContain('- Không thể gỡ liên kết không mong muốn')
  })
  it('an empty declaration serializes to an empty string', () => {
    expect(serializeLinking(emptyLinking())).toBe('')
  })
  it('the field map carries the full block and leaves other categories untouched', () => {
    const draft = emptyDraft()
    draft.category = 'unauthorized_linking'
    draft.fbName = 'Người Báo Cáo'
    draft.description = 'Mô tả sự việc'
    toggleProvider(draft.linking, 'nintendo')
    draft.linking.entries[0].status = 'linked'
    draft.linking.entries[0].controlledBy = 'other'
    draft.linking.entries[0].authorization = 'unauthorized'
    const fields = buildFieldMap(draft)
    const carrier = REPORT_ENTRIES.linking ? fields[REPORT_ENTRIES.linking] : fields[REPORT_ENTRIES.details]
    expect(carrier).toContain('[1] NINTENDO')
    expect(carrier).toContain('Người kiểm soát: Người khác')
    const scam = emptyDraft()
    scam.fbName = 'A'; scam.description = 'B'; scam.scamSubtype = 'Other'
    expect(buildLinkingBlock(scam)).toBe('')
    expect(Object.values(buildFieldMap(scam)).join(' ')).not.toContain('THÔNG TIN LIÊN KẾT')
  })
  it('wizard validation requires a selection or the unknown flag at step 3', () => {
    const draft = emptyDraft()
    draft.category = 'unauthorized_linking'
    draft.description = 'Có liên kết lạ trong tài khoản'
    expect(validateStep(draft, 3)).toContain('linkingEmpty')
    draft.linking.unknownProvider = true
    expect(validateStep(draft, 3)).not.toContain('linkingEmpty')
  })
  it('flags credential-like identifiers as a soft warning only', () => {
    const d = withEntries('google')
    d.entries[0].identifier = 'password cua toi la abc'
    expect(sensitiveWarnings(d)).toEqual(['google'])
  })
})

describe('OCR provider suggestions', () => {
  it('recognises provider names and abbreviations in screenshot text', () => {
    expect(detectProvidersInText('Google Game Center Nintendo Account Steam')).toEqual(['google', 'game_center', 'nintendo', 'steam'])
    expect(detectProvidersInText('PSN va FB, Huawei ID, Twitch')).toEqual(['facebook', 'playstation', 'huawei', 'twitch'])
  })
  it('returns nothing for unrelated text and never implies a link state', () => {
    expect(detectProvidersInText('bầu trời hôm nay thật đẹp')).toEqual([])
    const found = detectProvidersInText('Google')
    expect(found).toEqual(['google'])
  })
})
