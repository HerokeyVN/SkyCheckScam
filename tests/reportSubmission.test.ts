import { describe, it, expect } from 'vitest'
import { buildPrefillUrl, REPORT_ENTRIES } from '../src/infrastructure/reportSubmission'
import { emptyDraft, validateStep } from '../src/domain/report'
function params(url: string) { return new URL(url).searchParams }
describe('google forms prefill adapter', () => {
  it('maps a linking report without disguising it as a payment scam', () => {
    const d = emptyDraft(); d.category = 'unauthorized_linking'; d.fbUid = '100011008661801'; d.linkedProvider = 'Nintendo'; d.description = 'Story'
    const p = params(buildPrefillUrl(d))
    expect(p.get(REPORT_ENTRIES.category)).toBe('Kí sinh liên kết')
    expect(p.get(REPORT_ENTRIES.scamType)).toBe('Other')
    expect(p.get(REPORT_ENTRIES.fbUid)).toBe('100011008661801')
    expect(p.get(REPORT_ENTRIES.details)).toContain('Nintendo')
    expect(p.get(REPORT_ENTRIES.contactInfo)).toContain('100011008661801')
  })
  it('preserves long UIDs exactly and joins multiple evidence URLs', () => {
    const d = emptyDraft(); d.fbUid = '100000000000001'; d.description = 'x'; d.evidenceUrls = ['https://a.example', 'https://b.example']
    const p = params(buildPrefillUrl(d))
    expect(p.get(REPORT_ENTRIES.fbUid)).toBe('100000000000001')
    expect(p.get(REPORT_ENTRIES.evidenceUrl)).toBe('https://a.example\nhttps://b.example')
  })
  it('omits empty optional fields instead of sending blanks', () => {
    const d = emptyDraft(); d.description = 'x'; d.fbName = 'A'
    const p = params(buildPrefillUrl(d))
    expect(p.has(REPORT_ENTRIES.fbUrl)).toBe(false)
    expect(p.has(REPORT_ENTRIES.reporterContact)).toBe(false)
    expect(p.get(REPORT_ENTRIES.scamType)).toBe('Other')
  })
  it('only ever sends legacy dropdown values from the historical set', () => {
    const allowed = new Set(['Account Theft', 'Payment Without Delivery', 'Fake Middleman', 'Fake Screenshots/Evidence', 'Other'])
    for (const cat of ['scam', 'unauthorized_linking', 'account_takeover', 'other'] as const) {
      const d = emptyDraft(); d.category = cat; d.description = 'x'
      expect(allowed.has(params(buildPrefillUrl(d)).get(REPORT_ENTRIES.scamType)!)).toBe(true)
    }
  })
})

import { buildFieldMap, submitReport } from '../src/infrastructure/reportSubmission'
describe('direct submission', () => {
  it('field map matches the prefill serialization field for field', () => {
    const d = emptyDraft(); d.category = 'account_takeover'; d.fbUid = '100011008661801'; d.description = 'Mất tài khoản'; d.accessHow = 'Google'
    const map = buildFieldMap(d)
    const p = params(buildPrefillUrl(d))
    for (const [k, v] of Object.entries(map)) expect(p.get(k)).toBe(v)
    expect(map[REPORT_ENTRIES.category]).toBe('Chiếm đoạt tài khoản')
    expect(map[REPORT_ENTRIES.scamType]).toBe('Account Theft')
    expect(map[REPORT_ENTRIES.description]).toContain('Mất tài khoản')
  })
  it('a completed transport yields unverified, never confirmed', async () => {
    const d = emptyDraft(); d.description = 'x'; d.fbName = 'A'
    await expect(submitReport(d, async () => {})).resolves.toBe('unverified')
  })
  it('a throwing transport yields failed', async () => {
    const d = emptyDraft(); d.description = 'x'
    await expect(submitReport(d, async () => { throw new Error('net') })).resolves.toBe('failed')
  })
  it('evidence URL validation rejects malformed links', () => {
    const d = emptyDraft(); d.evidenceUrls = ['not a url']
    expect(validateStep(d, 4)).toContain('evidence')
    d.evidenceUrls = ['https://drive.google.com/file/x']
    expect(validateStep(d, 4)).not.toContain('evidence')
  })
})
