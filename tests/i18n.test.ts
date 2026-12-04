import { describe, it, expect } from 'vitest'
import guideViewSrc from '../src/features/GuideView.vue?raw'
import vi from '../src/locales/vi'
import en from '../src/locales/en'

function keySet(obj: unknown, prefix = ''): string[] {
  if (obj === null || typeof obj !== 'object') return [prefix]
  return Object.entries(obj as Record<string, unknown>).flatMap(([k, v]) => keySet(v, prefix ? prefix + '.' + k : k))
}
describe('localization integrity', () => {
  it('VI and EN expose exactly the same key set - no silent fallback is possible', () => {
    const a = keySet(vi).sort(); const b = keySet(en).sort()
    expect(a).toEqual(b)
  })
  it('every value is a non-empty string in both languages', () => {
    for (const [name, dict] of [['vi', vi], ['en', en]] as const) {
      const walk = (o: unknown, path: string): void => {
        if (typeof o === 'string') { expect(o.trim().length, name + ':' + path).toBeGreaterThan(0); return }
        for (const [k, v] of Object.entries(o as Record<string, unknown>)) walk(v, path + '.' + k)
      }
      walk(dict, name)
    }
  })
  it('guide content is fully localized and differs between languages', () => {
    const g = (d: typeof vi | typeof en) => (d as typeof vi).guide2
    expect(g(vi).s1Title).not.toBe(g(en).s1Title)
    expect(g(vi).s4Post).toContain('nhà cung cấp')
    expect(g(en).s4Post).toContain('Provider unlink rules')
  })
  it('GuideView contains no hardcoded guide prose', () => {
    const src = guideViewSrc
    for (const stale of ['Trading safety', 'Account sharing and linking safety', 'Evidence and privacy', 'Official support', 'Never pay first']) {
      expect(src).not.toContain(stale)
    }
    expect(src).toContain("t('guide2.s1Title')")
  })
})
