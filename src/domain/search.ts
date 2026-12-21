import type { PublicProfile, SearchHit, MatchKind } from './types'
import { normalizeText, tokensOf, digitsOnly, levenshtein } from './normalize'

function fieldsOf(p: PublicProfile): { field: string; value: string; identifier: boolean }[] {
  const out: { field: string; value: string; identifier: boolean }[] = [
    { field: 'fbName', value: p.fbName, identifier: false },
    { field: 'id', value: p.id, identifier: true }
  ]
  if (p.realName) out.push({ field: 'realName', value: p.realName, identifier: false })
  if (p.phone) out.push({ field: 'phone', value: p.phone, identifier: true })
  for (const u of p.fbUID) out.push({ field: 'fbUID', value: u, identifier: true })
  for (const l of p.links ?? []) if (l.identifier) out.push({ field: 'link', value: l.identifier, identifier: true })
  for (const b of p.bank) {
    out.push({ field: 'bankNumber', value: b.bankNumber, identifier: true })
    out.push({ field: 'bankName', value: b.name, identifier: false })
  }
  return out
}

export function searchProfiles(profiles: PublicProfile[], query: string, limit = 100): SearchHit[] {
  const q = normalizeText(query)
  if (q.length < 2) return []
  const qDigits = digitsOnly(query)
  const qTokens = tokensOf(query)
  const hits: SearchHit[] = []
  for (const p of profiles) {
    let best: { score: number; kind: MatchKind; field: string } | null = null
    const consider = (score: number, kind: MatchKind, field: string) => {
      if (!best || score > best.score) best = { score, kind, field }
    }
    for (const f of fieldsOf(p)) {
      const v = normalizeText(f.value)
      if (!v) continue
      if (f.identifier && (v === q || (qDigits.length >= 5 && digitsOnly(f.value) === qDigits))) consider(100, 'exact-identifier', f.field)
      else if (v === q) consider(90, 'exact-name', f.field)
      else if (qTokens.length > 0 && qTokens.every(t => tokensOf(f.value).some(ft => ft.startsWith(t)))) consider(70, 'token', f.field)
      else if (v.includes(q)) consider(50, 'substring', f.field)
      else if (q.length >= 4) {
        for (const ft of tokensOf(f.value)) {
          if (Math.abs(ft.length - q.length) <= 2 && levenshtein(ft, q) <= 2) { consider(20, 'fuzzy', f.field); break }
        }
      }
    }
    if (best) hits.push({ profile: p, score: (best as { score: number }).score, kind: (best as { kind: MatchKind }).kind, matchedField: (best as { field: string }).field })
  }
  return hits.sort((a, b) => b.score - a.score || a.profile.id.localeCompare(b.profile.id, undefined, { numeric: true })).slice(0, limit)
}

export type DbSort = 'newest' | 'oldest' | 'id_desc' | 'id_asc' | 'name' | 'reports'
// SCS codes are issued in the order cases are added, so the numeric code is
// also the recency order: newest first and code high to low sort the same way.
function codeOf(p: PublicProfile): number { const n = Number(p.id.replace(/\D/g, '')); return Number.isFinite(n) ? n : 0 }
export interface DbQuery { category: string; status: string; query: string; sort: DbSort; page: number; pageSize: number }
export function queryDatabase(profiles: PublicProfile[], q: DbQuery): { items: PublicProfile[]; total: number; pages: number } {
  let list = profiles.slice()
  if (q.category !== 'all') list = list.filter(p => p.categories.includes(q.category as never))
  if (q.status !== 'all') list = list.filter(p => p.status === q.status)
  if (q.query.trim()) {
    const matched = new Set(searchProfiles(list, q.query, 100000).map(h => h.profile.id))
    list = list.filter(p => matched.has(p.id))
  }
  if (q.sort === 'name') list.sort((a, b) => normalizeText(a.fbName).localeCompare(normalizeText(b.fbName)))
  else if (q.sort === 'reports') list.sort((a, b) => b.reportCount - a.reportCount || codeOf(b) - codeOf(a))
  else if (q.sort === 'oldest' || q.sort === 'id_asc') list.sort((a, b) => codeOf(a) - codeOf(b))
  else list.sort((a, b) => codeOf(b) - codeOf(a))
  const total = list.length
  const pages = Math.max(1, Math.ceil(total / q.pageSize))
  const page = Math.min(Math.max(1, q.page), pages)
  return { items: list.slice((page - 1) * q.pageSize, page * q.pageSize), total, pages }
}
