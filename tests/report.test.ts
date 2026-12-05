import { describe, it, expect } from 'vitest'
import { emptyDraft, legacyScamType, composeContactInfo, buildDetailsBlock, buildDescription, validateStep, cleanEvidenceUrls } from '../src/domain/report'
describe('smart report domain', () => {
  it('legacy mapping never disguises linking as a payment scam', () => {
    const d = emptyDraft(); d.category = 'unauthorized_linking'
    expect(legacyScamType(d)).toBe('Other')
    d.category = 'account_takeover'; expect(legacyScamType(d)).toBe('Account Theft')
    d.category = 'scam'; d.scamSubtype = 'Fake Middleman'; expect(legacyScamType(d)).toBe('Fake Middleman')
    d.category = 'other'; expect(legacyScamType(d)).toBe('Other')
  })
  it('contact info composes every supplied identifier', () => {
    const d = emptyDraft(); d.fbUrl = 'https://www.facebook.com/x.y'; d.fbUid = '100012345678901'; d.fbName = 'X Y'
    expect(composeContactInfo(d)).toContain('UID: 100012345678901')
    expect(composeContactInfo(emptyDraft())).toBe('')
  })
  it('details block keeps category-specific facts and skips other categories', () => {
    const d = emptyDraft(); d.category = 'unauthorized_linking'; d.linkedProvider = 'Nintendo'; d.linkAuthorized = 'no'
    const block = buildDetailsBlock(d)
    // Legacy free-text provider is still honoured; per-provider structured
    // data now travels in buildLinkingBlock instead of this block.
    expect(block).toContain('Linked provider (legacy free text): Nintendo')
    expect(block).not.toContain('Transaction type')
  })
  it('description is built only from user text', () => {
    const d = emptyDraft(); d.timelineStart = 'Met in a group'; d.description = 'Full story'
    expect(buildDescription(d)).toBe('1. Met in a group\n\nFull story')
    expect(buildDescription(emptyDraft())).toBe('')
  })
  it('validation requires an identity, a description and confirmation', () => {
    const d = emptyDraft()
    expect(validateStep(d, 2)).toContain('identity')
    expect(validateStep(d, 5)).toContain('confirm')
    d.fbUid = 'abc'; expect(validateStep(d, 2)).toContain('uidFormat')
    d.fbUid = '100012345678901'; d.description = 'x'; d.confirmAccurate = true
    expect(validateStep(d, 5)).toEqual([])
  })
  it('evidence URLs are trimmed and empties dropped', () => {
    const d = emptyDraft(); d.evidenceUrls = [' https://a.example ', '', 'https://b.example']
    expect(cleanEvidenceUrls(d)).toEqual(['https://a.example', 'https://b.example'])
  })
})
