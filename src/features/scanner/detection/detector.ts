import { RULES } from './rules'
import { splitSentences, meaningfulLength, wordCount } from './normalize'
import { guardsFor, isActionable } from './context'
import type { AnalysisOutcome, DetectionInput, InternalDetection } from './types'

// Conservative aggregation (spec sections 10 and 17): one unguarded strong
// behaviour is enough for a warning; weak reputation or pressure signals must
// appear in at least two distinct categories. Duplicate screenshots never
// multiply evidence. Nothing here produces probabilities or scores for the UI.
const MIN_CHARS = 40
const MIN_WORDS = 6

function evaluateText(text: string): InternalDetection[] {
  const found = new Map<string, InternalDetection>()
  for (const sentence of splitSentences(text)) {
    const guards = guardsFor(sentence.folded)
    for (const rule of RULES) {
      if (!isActionable(guards, rule.respectNegation)) continue
      if (rule.pattern.test(sentence.folded)) {
        found.set(rule.id, { ruleId: rule.id, category: rule.category, strength: rule.strength })
      }
    }
  }
  return [...found.values()]
}

function decide(detections: InternalDetection[], totalChars: number, totalWords: number): AnalysisOutcome['public'] {
  if (totalChars < MIN_CHARS || totalWords < MIN_WORDS) return { status: 'insufficient_data' }
  if (detections.some(d => d.strength === 'strong')) return { status: 'warning' }
  const weakCategories = new Set(detections.filter(d => d.strength === 'weak').map(d => d.category))
  if (weakCategories.size >= 2) return { status: 'warning' }
  return { status: 'no_detection' }
}

export function analyzeScreenshots(inputs: DetectionInput[], opts: { grouped?: boolean } = {}): AnalysisOutcome {
  const grouped = opts.grouped !== false
  // Deduplicate identical OCR output so the same screenshot added twice (or a
  // repost inside the set) cannot stack signals.
  const seen = new Set<string>()
  const unique = inputs.filter(i => { const k = i.text.trim(); if (!k || seen.has(k)) return false; seen.add(k); return true })
  if (grouped) {
    const internal = new Map<string, InternalDetection>()
    let chars = 0; let words = 0
    for (const input of unique) {
      chars += meaningfulLength(input.text); words += wordCount(input.text)
      for (const d of evaluateText(input.text)) internal.set(d.ruleId, d)
    }
    return { public: decide([...internal.values()], chars, words), internal: [...internal.values()] }
  }
  // Ungrouped: screenshots are unrelated, so signals never combine across
  // images. The combined outcome is the most cautious per-image outcome.
  const perImage = unique.map(i => {
    const internal = evaluateText(i.text)
    return { internal, outcome: decide(internal, meaningfulLength(i.text), wordCount(i.text)) }
  })
  const internal = perImage.flatMap(p => p.internal)
  if (perImage.some(p => p.outcome.status === 'warning')) return { public: { status: 'warning' }, internal }
  if (perImage.length === 0 || perImage.every(p => p.outcome.status === 'insufficient_data')) return { public: { status: 'insufficient_data' }, internal }
  return { public: { status: 'no_detection' }, internal }
}
