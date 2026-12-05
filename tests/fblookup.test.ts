import { describe, it, expect } from 'vitest'
import { performFbLookup, performUidLookup, shouldUseFbFlow } from '../src/domain/fbLookup'
import type { LegitProfile, PublicProfile } from '../src/domain/types'
const profiles: PublicProfile[] = [
  { id: 'SCS1', category: 'scam', status: 'legacy_published', fbName: 'Ya Adi', realName: '', mail: '', fbUID: ['neyuu.t2310', '61557639897212'], linkWarn: [], reportCount: 1, phone: [], bank: [] } as unknown as PublicProfile,
]
const legit: LegitProfile[] = [{ id: 'LG1', fbName: 'Tu Yen', fbUID: ['100011008661801', 'neyu.t2310'], bank: [], service: ['Midman'] }]
const data = { profiles, legit }
describe('shared facebook lookup workflow', () => {
  it('acceptance URL: username with fragment requires a UID', () => {
    const r = performFbLookup(data, 'https://www.facebook.com/monglan.van.5832#')
    expect(r.status).toBe('uid_required'); expect(r.username).toBe('monglan.van.5832'); expect(r.exactHits).toHaveLength(0)
  })
  it('username URL with a dataset match stays an unverified reference', () => {
    const r = performFbLookup(data, 'https://www.facebook.com/neyuu.t2310')
    expect(r.status).toBe('uid_required'); expect(r.usernameHits).toHaveLength(1); expect(r.exactHits).toHaveLength(0)
  })
  it('profile.php URL performs an exact UID lookup', () => {
    const r = performFbLookup(data, 'https://www.facebook.com/profile.php?id=61557639897212')
    expect(r.status).toBe('exact_match'); expect(r.uid).toBe('61557639897212')
  })
  it('direct numeric UID performs an exact lookup; unknown UID is a no-match, not an error', () => {
    expect(performUidLookup(data, '61557639897212').status).toBe('exact_match')
    expect(performUidLookup(data, '100099999999999').status).toBe('no_exact_match')
  })
  it('exact username lookup surfaces trusted hits but stays uid_required', () => {
    const r = performFbLookup(data, 'neyu.t2310')
    expect(r.status).toBe('uid_required')
    expect(r.trustedHits).toHaveLength(1)
    expect(performFbLookup(data, 'neyu').trustedHits).toHaveLength(0)
  })
  it('exact UID lookup also surfaces trusted-directory hits', () => {
    expect(performUidLookup(data, '100011008661801').trustedHits).toHaveLength(1)
  })
  it('unsupported and malformed inputs are invalid', () => {
    expect(performFbLookup(data, 'https://www.facebook.com/groups/123/').status).toBe('invalid_input')
    expect(performFbLookup(data, 'https://www.facebook.com/share/p/abc/').status).toBe('invalid_input')
    expect(performFbLookup(data, ':::').status).toBe('invalid_input')
  })
  it('homepage gate keeps generic searches out of the UID flow', () => {
    expect(shouldUseFbFlow('Nguyen Van A')).toBe(false)
    expect(shouldUseFbFlow('0901234567')).toBe(false)
    expect(shouldUseFbFlow('1234567890123')).toBe(false)
    expect(shouldUseFbFlow('https://www.facebook.com/monglan.van.5832#')).toBe(true)
    expect(shouldUseFbFlow('61557639897212')).toBe(true)
  })
})
