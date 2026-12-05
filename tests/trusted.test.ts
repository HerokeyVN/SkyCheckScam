import { describe, it, expect } from 'vitest'
import { toTrustedEntry, findTrustedByUid, findTrustedByUsername, validStoredProfileUrl } from '../src/domain/trusted'
import type { LegitProfile } from '../src/domain/types'
const base: LegitProfile = { id: 'LG1', fbName: 'Tú Yên', fbUID: ['100011008661801', 'neyu.t2310'], bank: [], service: ['Midman', 'Seller'] }
describe('trusted directory model', () => {
  it('splits numeric UIDs from usernames and derives the profile URL from the stored UID', () => {
    const e = toTrustedEntry(base)
    expect(e.uids).toEqual(['100011008661801']); expect(e.usernames).toEqual(['neyu.t2310'])
    expect(e.profileUrl).toBe('https://www.facebook.com/profile.php?id=100011008661801')
    expect(e.lastReviewed).toBeNull(); expect(e.verificationSource).toBeNull()
  })
  it('name-only record keeps the incomplete-identity state', () => {
    const e = toTrustedEntry({ ...base, fbUID: [] })
    expect(e.hasIdentity).toBe(false); expect(e.profileUrl).toBeNull()
  })
  it('username-only record links to the stored username, never a name-derived URL', () => {
    const e = toTrustedEntry({ ...base, fbUID: ['some.user'] })
    expect(e.profileUrl).toBe('https://www.facebook.com/some.user')
  })
  it('rejects invalid or non-Facebook stored URLs', () => {
    expect(validStoredProfileUrl('https://evil.example.com/profile.php?id=100011008661801')).toBeNull()
    expect(validStoredProfileUrl('https://www.facebook.com/groups/123/')).toBeNull()
    expect(validStoredProfileUrl('https://www.facebook.com/neyu.t2310')).toContain('facebook.com')
  })
  it('exact username matching is case-insensitive but never partial', () => {
    expect(findTrustedByUsername([base], 'neyu.t2310')).toHaveLength(1)
    expect(findTrustedByUsername([base], 'NEYU.T2310')).toHaveLength(1)
    expect(findTrustedByUsername([base], 'neyu')).toHaveLength(0)
    expect(findTrustedByUsername([base], 'Tú Yên')).toHaveLength(0)
    expect(findTrustedByUsername([base], '100011008661801')).toHaveLength(0)
  })
  it('exact UID matching only matches the identical numeric UID', () => {
    expect(findTrustedByUid([base], '100011008661801')).toHaveLength(1)
    expect(findTrustedByUid([base], '100011008661802')).toHaveLength(0)
    expect(findTrustedByUid([base], 'neyu.t2310')).toHaveLength(0)
    expect(findTrustedByUid([base], '10001100866180')).toHaveLength(0)
  })
  it('long names and multiple roles pass through untouched', () => {
    const e = toTrustedEntry({ ...base, fbName: 'A Very Long Display Name For Testing Purposes Only', service: ['A', 'B', 'C'] })
    expect(e.roles).toHaveLength(3); expect(e.name.length).toBeGreaterThan(30)
  })
})
