import { describe, expect, it } from 'vitest'
import { cleanDisplayName, toDisplayProfile, warnLinks } from '../src/domain/presentation'
import type { PublicProfile } from '../src/domain/types'

function profile(partial: Partial<PublicProfile>): PublicProfile {
  return {
    id: 'SCS1', fbName: '', realName: null, fbUID: [], phone: null, bank: [],
    mailMasked: null, linkWarn: null, categories: ['scam'], status: 'legacy_published',
    reportIds: ['SCS1'], reportCount: 1, eventDate: null, method: null, ...partial
  }
}

describe('cleanDisplayName', () => {
  it('keeps an ordinary name', () => {
    expect(cleanDisplayName('Nguyen Van A')).toBe('Nguyen Van A')
  })
  it('rejects masked emails used as names', () => {
    expect(cleanDisplayName('h***@gmail.com\nc***@gmail.com')).toBeNull()
  })
  it('rejects multi-line bank dumps', () => {
    expect(cleanDisplayName('31100101389264 vp bank VU THI HUE\nNguyen Xuan Duy tp bank 00001486523')).toBeNull()
  })
  it('rejects long digit runs', () => {
    expect(cleanDisplayName('Shop 0904363309')).toBeNull()
  })
  it('rejects overlong lists of names', () => {
    expect(cleanDisplayName('A / B / C / D / E / F / G / H / I / J / K / L / M')).toBeNull()
  })
  it('collapses whitespace', () => {
    expect(cleanDisplayName('  Le   Thi  B  ')).toBe('Le Thi B')
  })
})

describe('toDisplayProfile', () => {
  it('falls back to realName when fbName is a masked email', () => {
    const d = toDisplayProfile(profile({ fbName: 'h***@gmail.com', realName: 'Manh Manh' }))
    expect(d.primaryName).toBe('Manh Manh')
    expect(d.identityKind).toBe('name')
    expect(d.nameRejected).toBe(true)
  })
  it('falls back to masked mail, then UID, then record', () => {
    expect(toDisplayProfile(profile({ mailMasked: 'a***@gmail.com' })).identityKind).toBe('email')
    expect(toDisplayProfile(profile({ fbUID: ['6157'] })).identityKind).toBe('uid')
    const bare = toDisplayProfile(profile({}))
    expect(bare.primaryName).toBeNull()
    expect(bare.identityKind).toBe('record')
    expect(bare.identifiers).toEqual([])
  })
  it('summarizes identifiers by type with counts, bank by count only', () => {
    const d = toDisplayProfile(profile({
      fbUID: ['1', '2'], phone: '0909',
      bank: [{ bankName: 'MB', bankNumber: '123', name: 'A' }, { bankName: 'ACB', bankNumber: '456', name: 'A' }]
    }))
    expect(d.identifiers).toEqual([
      { type: 'uid', value: '1', count: 2 },
      { type: 'phone', value: '0909', count: 1 },
      { type: 'bank', value: '', count: 2 }
    ])
  })
  it('flags evidence only for safe external URLs', () => {
    expect(toDisplayProfile(profile({ linkWarn: 'https://www.facebook.com/share/p/x/' })).hasEvidence).toBe(true)
    expect(toDisplayProfile(profile({ linkWarn: 'javascript:alert(1)' })).hasEvidence).toBe(false)
  })
  it('lists every safe warning link, primary first, without duplicates', () => {
    const p = profile({
      linkWarn: 'https://www.facebook.com/groups/a/permalink/1/',
      extraWarnLinks: [
        'https://www.facebook.com/groups/b/permalink/2/',
        'javascript:alert(1)',
        'https://www.facebook.com/groups/a/permalink/1/'
      ]
    })
    expect(warnLinks(p)).toEqual([
      'https://www.facebook.com/groups/a/permalink/1/',
      'https://www.facebook.com/groups/b/permalink/2/'
    ])
    expect(warnLinks(profile({}))).toEqual([])
  })
})
