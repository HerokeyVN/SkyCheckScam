// Numbered pagination window. Desktop keeps the first and last pages, one
// neighbour on each side of the current page, and extends the window at the
// edges so page 1 of 21 renders "1 2 3 ... 20 21" and page 21 renders
// "1 2 ... 19 20 21". Compact (mobile) keeps only first, current and last.
export type PageItem = number | 'ellipsis'

export function pageItems(current: number, total: number, compact = false): PageItem[] {
  if (total <= 0) return []
  const cur = Math.min(Math.max(1, current), total)
  if (total <= (compact ? 5 : 7)) return Array.from({ length: total }, (_, i) => i + 1)
  const pages = new Set<number>([1, total, cur])
  if (!compact) {
    if (cur - 1 >= 1) pages.add(cur - 1)
    if (cur + 1 <= total) pages.add(cur + 1)
    if (cur <= 2) { pages.add(2); pages.add(3); pages.add(total - 1) }
    if (cur >= total - 1) { pages.add(total - 2); pages.add(total - 1); pages.add(2) }
  }
  const sorted = [...pages].filter(p => p >= 1 && p <= total).sort((a, b) => a - b)
  const out: PageItem[] = []
  let prev = 0
  for (const p of sorted) { if (prev && p - prev > 1) out.push('ellipsis'); out.push(p); prev = p }
  return out
}
