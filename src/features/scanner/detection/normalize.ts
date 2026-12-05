// Vietnamese-aware text folding for rule matching. The original text is kept
// untouched for context analysis; rules only ever see the folded form.
export function foldText(input: string): string {
  return input
    .replace(/đ/g, 'd').replace(/Đ/g, 'D')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
}
export interface FoldedSentence { raw: string; folded: string }
export function splitSentences(text: string): FoldedSentence[] {
  const parts = text.split(/[.!?\n;]+/).map(s => s.trim()).filter(s => s.length > 0)
  return parts.map(raw => ({ raw, folded: foldText(raw).replace(/\s+/g, ' ') }))
}
export function meaningfulLength(text: string): number { return foldText(text).replace(/[^a-z0-9 ]/g, '').trim().length }
export function wordCount(text: string): number { const f = foldText(text).trim(); return f ? f.split(/\s+/).length : 0 }

// A segment is one message-like unit: an OCR layout line when blocks are
// available, otherwise one raw text line. Guards are evaluated per segment so
// a warning or recount framing covers every sentence of the same message.
export function splitSegments(text: string, blocks?: { text: string }[]): string[] {
  if (blocks && blocks.length) return blocks.map(b => b.text).map(t => t.trim()).filter(Boolean)
  return text.split(/\r?\n+/).map(t => t.trim()).filter(Boolean)
}
// Money amounts in folded text, normalized to raw VND numbers where the unit
// is explicit (k = thousand, tr/trieu = million). Used only by the internal
// agreement-consistency analysis, never displayed.
export function extractAmounts(folded: string): number[] {
  const out: number[] = []
  // Gaming-slang millions: 3m = 3,000,000 and 3m3 = 3,300,000.
  for (const m of folded.matchAll(/\b(\d{1,2})m(\d)?\b/g)) {
    out.push(parseInt(m[1], 10) * 1000000 + (m[2] ? parseInt(m[2], 10) * 100000 : 0))
  }
  for (const m of folded.matchAll(/(\d{1,3}(?:[.\s]\d{3})+|\d+)\s*(k|trieu|tr|nghin|ngan|dong|vnd|d)\b/g)) {
    const base = parseInt(m[1].replace(/[.\s]/g, ''), 10)
    if (Number.isNaN(base)) continue
    const unit = m[2]
    const mult = unit === 'k' || unit === 'nghin' || unit === 'ngan' ? 1000 : unit === 'trieu' || unit === 'tr' ? 1000000 : 1
    out.push(base * mult)
  }
  return out
}
