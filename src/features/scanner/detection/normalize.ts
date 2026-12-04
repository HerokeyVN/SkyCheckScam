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
