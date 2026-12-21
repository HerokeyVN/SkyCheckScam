import { describe, it, expect } from 'vitest'
import { normalizeText, tokensOf } from '../src/domain/normalize'
import { parseFacebookUrl } from '../src/domain/facebook'
import { searchProfiles, queryDatabase } from '../src/domain/search'
import { checkRules } from '../src/domain/rules'
import { maskEmail, safeExternalUrl } from '../src/domain/url'
import type { PublicProfile } from '../src/domain/types'

const P = (over: Partial<PublicProfile>): PublicProfile => ({ id: 'SCS1', fbName: 'Trần Tuệ Lam', realName: null, fbUID: ['100077349803102'], phone: '0329293110', bank: [], mailMasked: null, linkWarn: null, categories: ['scam'], status: 'legacy_published', reportIds: ['SCS1'], reportCount: 1, eventDate: null, method: null, ...over })

describe('normalize', () => {
  it('strips Vietnamese accents and case', () => { expect(normalizeText('Trần Tuệ Lam')).toBe('tran tue lam'); expect(normalizeText('Đặng')).toBe('dang') })
  it('tokenizes', () => { expect(tokensOf('Nguyễn Văn A!')).toEqual(['nguyen', 'van', 'a']) })
})
describe('facebook parser', () => {
  it('profile.php id', () => { expect(parseFacebookUrl('https://www.facebook.com/profile.php?id=100077349803102').value).toBe('100077349803102') })
  it('username url', () => { expect(parseFacebookUrl('https://m.facebook.com/neyu.t2310/').value).toBe('neyu.t2310') })
  it('share link yields no id and does not pretend', () => { const r = parseFacebookUrl('https://www.facebook.com/share/p/abc123/'); expect(r.kind).toBe('share'); expect(r.value).toBeNull() })
  it('rejects non-facebook', () => { expect(parseFacebookUrl('https://example.com/profile.php?id=123').kind).toBe('unknown') })
  it('bare numeric id', () => { expect(parseFacebookUrl('100077349803102').kind).toBe('numeric-id') })
  it('fb.me username link', () => { const r = parseFacebookUrl('https://fb.me/neyu.t2310'); expect(r.kind).toBe('username'); expect(r.value).toBe('neyu.t2310') })
  it('profile.php id wins over query noise and fragments', () => { expect(parseFacebookUrl('https://www.facebook.com/profile.php?id=100077349803102&sk=about#photos').value).toBe('100077349803102') })
  it('username with tracking query', () => { expect(parseFacebookUrl('https://www.facebook.com/neyu.t2310?mibextid=abc').value).toBe('neyu.t2310') })
})
describe('search ranking', () => {
  const list = [P({}), P({ id: 'SCS2', fbName: 'Tran Tue', fbUID: [], phone: null })]
  it('exact identifier outranks name', () => { const h = searchProfiles(list, '100077349803102'); expect(h[0].kind).toBe('exact-identifier') })
  it('accent-insensitive name match', () => { const h = searchProfiles(list, 'tran tue lam'); expect(h.length).toBeGreaterThan(0); expect(h[0].profile.id).toBe('SCS1') })
  it('short query returns nothing', () => { expect(searchProfiles(list, 'a')).toEqual([]) })
  it('xss query is inert text', () => { expect(searchProfiles(list, '<script>alert(1)</script>')).toEqual([]) })
})
describe('database query', () => {
  const list = [P({}), P({ id: 'SCS2', fbName: 'B', categories: ['unauthorized_linking'] as never })]
  it('category filter separates categories', () => { expect(queryDatabase(list, { category: 'unauthorized_linking', status: 'all', query: '', sort: 'newest', page: 1, pageSize: 10 }).total).toBe(1); expect(queryDatabase(list, { category: 'account_compromise', status: 'all', query: '', sort: 'newest', page: 1, pageSize: 10 }).total).toBe(0) })
  it('pagination', () => { const r = queryDatabase(list, { category: 'all', status: 'all', query: '', sort: 'newest', page: 2, pageSize: 1 }); expect(r.items.length).toBe(1); expect(r.pages).toBe(2) })
  it('status filter', () => { expect(queryDatabase(list, { category: 'all', status: 'evidence_reviewed', query: '', sort: 'newest', page: 1, pageSize: 10 }).total).toBe(0) })
  it('newest first is the code-descending order', () => { const many = [P({ id: 'SCS2' }), P({ id: 'SCS502' }), P({ id: 'SCS10' })]; const ids = (sort: never) => queryDatabase(many, { category: 'all', status: 'all', query: '', sort, page: 1, pageSize: 10 }).items.map(p => p.id); expect(ids('newest' as never)).toEqual(['SCS502', 'SCS10', 'SCS2']); expect(ids('id_desc' as never)).toEqual(['SCS502', 'SCS10', 'SCS2']) })
  it('oldest first is the code-ascending order', () => { const many = [P({ id: 'SCS2' }), P({ id: 'SCS502' }), P({ id: 'SCS10' })]; const ids = (sort: never) => queryDatabase(many, { category: 'all', status: 'all', query: '', sort, page: 1, pageSize: 10 }).items.map(p => p.id); expect(ids('oldest' as never)).toEqual(['SCS2', 'SCS10', 'SCS502']); expect(ids('id_asc' as never)).toEqual(['SCS2', 'SCS10', 'SCS502']) })
})
describe('rules and url safety', () => {
  it('flags otp request without a probability', () => { const h = checkRules('gui ma OTP cho minh voi'); expect(h.some(x => x.rule === 'otp_request')).toBe(true) })
  it('no hits on benign text', () => { expect(checkRules('chao ban, mai giao dich nhe')).toEqual([]) })
  it('masks email', () => { expect(maskEmail('lien he abc123@gmail.com nhe')).toBe('lien he a***@gmail.com nhe') })
  it('rejects javascript urls', () => { expect(safeExternalUrl('javascript:alert(1)')).toBeNull(); expect(safeExternalUrl('https://facebook.com/x')).toBeTruthy() })
})

import { classifyFbInput, profileUrlForUid } from '../src/domain/facebook'
describe('facebook lookup classification', () => {
  it('profile.php URL is a uid lookup', () => { expect(classifyFbInput('https://www.facebook.com/profile.php?id=100012345678901')).toEqual({ type: 'uid', uid: '100012345678901' }) })
  it('username URL is never a uid lookup', () => { expect(classifyFbInput('https://www.facebook.com/example.username')).toEqual({ type: 'username', username: 'example.username' }) })
  it('bare numeric input is a uid lookup', () => { expect(classifyFbInput('100012345678901').type).toBe('uid') })
  it('mobile URL with query and fragment', () => { expect(classifyFbInput('https://m.facebook.com/example.username?mibextid=x#y')).toEqual({ type: 'username', username: 'example.username' }) })
  it('share and group URLs are invalid for lookup', () => { expect(classifyFbInput('https://www.facebook.com/share/p/abc/').type).toBe('invalid'); expect(classifyFbInput('https://www.facebook.com/groups/123456/').type).toBe('invalid') })
  it('malformed input is invalid', () => { expect(classifyFbInput('not a url !!').type).toBe('invalid'); expect(classifyFbInput('').type).toBe('invalid') })
  it('derives a manual-confirmation profile URL from a uid', () => { expect(profileUrlForUid('100012345678901')).toBe('https://www.facebook.com/profile.php?id=100012345678901') })
})

describe('search by account-link identifiers', () => {
  const profiles = [
    P({ id: 'SCS490', fbName: 'nghiaphamminh123', fbUID: [], categories: ['unauthorized_linking'], status: 'evidence_reviewed', links: [{ provider: 'google', identifier: 'nghiaphamminh123@gmail.com', controlledBy: 'other', authorization: 'unauthorized' }] }),
    P({ id: 'SCS491', fbName: 'Người chơi_3', fbUID: [], categories: ['unauthorized_linking'], status: 'evidence_reviewed', links: [{ provider: 'twitch', identifier: 'lemanh86', controlledBy: 'other', authorization: 'unauthorized' }] })
  ]
  it('finds a profile by its full Google link identifier', () => {
    expect(searchProfiles(profiles, 'nghiaphamminh123@gmail.com').map(h => h.profile.id)).toContain('SCS490')
  })
  it('finds a profile by its Twitch link identifier', () => {
    expect(searchProfiles(profiles, 'lemanh86').map(h => h.profile.id)).toContain('SCS491')
  })
})
