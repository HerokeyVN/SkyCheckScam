import { RULES } from './rules'
import { splitSentences, splitSegments, meaningfulLength, wordCount, extractAmounts, foldText } from './normalize'
import { guardsFor, isActionable, isConsentFramed } from './context'
import type { AnalysisOutcome, DetectionInput, InternalDetection } from './types'

// Conservative aggregation: one unguarded strong behaviour is enough for a
// warning. Weak signals must appear in at least two distinct categories AND
// at least one of them must be transactional - pure self-promotion claims
// (admin roles, middleman services, reputation boasts, external guarantees)
// are context, never evidence, no matter how many appear together.
// Duplicate screenshots never multiply evidence. Nothing here produces
// probabilities or scores for the UI.
const MIN_CHARS = 40
const MIN_WORDS = 6
const CLAIM_CATEGORIES = new Set(['authority_claim', 'reputation_claim', 'external_guarantee', 'service_offer', 'identity_impersonation'])

function evaluateText(text: string, blocks?: { text: string }[]): InternalDetection[] {
  const found = new Map<string, InternalDetection>()
  for (const segment of splitSegments(text, blocks)) {
    const segGuards = guardsFor(foldText(segment).replace(/\s+/g, ' '))
    for (const sentence of splitSentences(segment)) {
      // A segment (one message or profile line) shares its framing across its
      // sentences: a warning or recount frame guards the whole message.
      const guards = segGuards
      for (const rule of RULES) {
        if (!isActionable(guards, rule.respectNegation)) continue
        // "Change your password after buying" is standard safety advice, not
        // a credential request - unless the sentence also directs the
        // credential TO the speaker.
        if (guards.benignPassword && rule.category === 'credential_request' &&
          !/(cho|gui|dua|xin)\b[^.!?]{0,20}(toi|minh|em|anh|chi)\b/.test(sentence.folded)) continue
        if (!rule.pattern.test(sentence.folded)) continue
        if (rule.consentDowngrades && isConsentFramed(guards)) {
          found.set(rule.id + ':consent', { ruleId: rule.id + ':consent', category: 'agreement_change', strength: 'weak' })
        } else {
          found.set(rule.id, { ruleId: rule.id, category: rule.category, strength: rule.strength })
        }
      }
    }
  }
  return [...found.values()]
}

// Conversation-level consistency: an agreement whose money terms visibly
// shift mid-conversation (two distinct amounts plus explicit change
// language plus a payment demand). Consent framing anywhere in the text
// downgrades it to a weak note - renegotiation both sides agreed to is not
// treated like a unilateral change.
const CHANGE_MARKER = /(thay doi|doi sang|doi noi dung|chuyen them|them nua|phat sinh|gia moi|tinh lai|len gia|tang gia|khac voi luc dau|khong giong luc dau)/
const DEMAND = /(chuyen khoan|chuyen|ck|gui|nap|thanh toan)/
export function agreementShift(text: string): InternalDetection | null {
  const folded = foldText(text).replace(/\s+/g, ' ')
  const guards = guardsFor(folded)
  if (guards.warning || guards.victim || guards.thirdPerson) return null
  const amounts = new Set(extractAmounts(folded))
  if (amounts.size < 2) return null
  if (!CHANGE_MARKER.test(folded) || !DEMAND.test(folded)) return null
  return { ruleId: 'agreement-shift', category: 'agreement_change', strength: guards.consent ? 'weak' : 'strong' }
}

const RETURN_PROMISE = /(gui lai|hoan lai|tra lai|hoan tien|gui tra|se gui|se hoan|se tra)\b[^.!?]{0,30}\d/
// Deposit-restructure shape: a payment demand, a promise to send money back
// with an amount attached, and at least two distinct amounts in play. From
// one screenshot this cannot be told apart from every legitimate deposit,
// but the owner accepted this caution-level trade-off on 2026-12-05 after
// reviewing real cases; consent framing still downgrades it.
export function depositRestructure(text: string): InternalDetection | null {
  const folded = foldText(text).replace(/\s+/g, ' ')
  const guards = guardsFor(folded)
  if (guards.warning || guards.victim || guards.thirdPerson) return null
  if (new Set(extractAmounts(folded)).size < 2) return null
  if (!DEMAND.test(folded) || !RETURN_PROMISE.test(folded)) return null
  return { ruleId: 'deposit-restructure', category: 'agreement_change', strength: guards.consent ? 'weak' : 'strong' }
}

const MIDDLEMAN_CLAIM = /\b(toi|tui|minh|em|anh|chi)\s+(giao dich trung gian|la trung gian|lam trung gian|nhan trung gian)\b|\b(nhan|lam)\s+(giao dich\s+)?trung gian\b/
const SELLING_OFFER = /\b(toi|tui|minh|em|anh|chi)?\s*ban\s+(acc|tai khoan|\d)|\bgia\s+\d|\bban acc\b/
const OTHER_MIDDLEMAN = /(trung gian khac|nguoi trung gian khac|tim nguoi trung gian|nho ban trung gian|qua trung gian khac)/
// Role conflict: the same speaker sells something AND claims the middleman
// role for the deal. Directing the buyer to a different middleman cancels it.
export function middlemanRoleConflict(text: string): InternalDetection | null {
  const folded = foldText(text).replace(/\s+/g, ' ')
  const guards = guardsFor(folded)
  if (guards.warning || guards.victim || guards.thirdPerson) return null
  if (!MIDDLEMAN_CLAIM.test(folded) || !SELLING_OFFER.test(folded)) return null
  if (OTHER_MIDDLEMAN.test(folded)) return null
  return { ruleId: 'middleman-role-conflict', category: 'identity_impersonation', strength: 'strong' }
}

// Dense trading-profile combination (owner decision 2026-12-05: lower the
// profile threshold). A profile that simultaneously advertises middleman or
// trading services plus at least three distinct commerce/authority facets
// earns a caution. Follower and post counts are deliberately NOT facets:
// they say nothing about honesty and would punish new legitimate traders.
const PROFILE_FACETS: [string, RegExp][] = [
  ['middleman', /(gdtg|giao dich trung gian|\btrung gian\b)/],
  ['trading', /(mua ban|ban acc|ban tai khoan|ban all|ban game|ban hang|trao doi acc|tim acc|shop acc|buon ban)/],
  ['reputation', /(uy tin|\but\b)/],
  ['authority', /(admin|chu\s+\d+\s*(group|nhom)|quan tri)/],
  ['external', /[a-z0-9-]+\.(com|net|vn|store|shop)\b|\bzalo\b|\bqr\b/],
  ['extras', /(tra gop|doi tien|usdt|len doi|24\/7|ho tro\s+\d+s)/]
]
export function profileCombination(text: string): InternalDetection | null {
  const folded = foldText(text).replace(/\s+/g, ' ')
  const guards = guardsFor(folded)
  if (guards.warning || guards.victim || guards.thirdPerson) return null
  const hits = PROFILE_FACETS.filter(([, re]) => re.test(folded)).map(([k]) => k)
  const hasCommerce = hits.includes('middleman') || hits.includes('trading')
  if (!hasCommerce || hits.length < 3) return null
  return { ruleId: 'profile-claim-combination', category: 'service_offer', strength: 'strong' }
}

function evaluateInput(input: DetectionInput): InternalDetection[] {
  const out = new Map<string, InternalDetection>()
  for (const d of evaluateText(input.text, input.blocks)) out.set(d.ruleId, d)
  for (const extra of [agreementShift(input.text), depositRestructure(input.text), middlemanRoleConflict(input.text), profileCombination(input.text)]) {
    if (extra) out.set(extra.ruleId, extra)
  }
  return [...out.values()]
}

function decide(detections: InternalDetection[], totalChars: number, totalWords: number): AnalysisOutcome['public'] {
  if (totalChars < MIN_CHARS || totalWords < MIN_WORDS) return { status: 'insufficient_data' }
  if (detections.some(d => d.strength === 'strong')) return { status: 'warning' }
  const weak = detections.filter(d => d.strength === 'weak')
  const weakCategories = new Set(weak.map(d => d.category))
  const hasTransactional = weak.some(d => !CLAIM_CATEGORIES.has(d.category))
  if (weakCategories.size >= 2 && hasTransactional) return { status: 'warning' }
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
      for (const d of evaluateInput(input)) internal.set(d.ruleId, d)
    }
    // A conversation split across screenshots is evaluated as one thread
    // only in grouped mode, so an agreement shift spanning two images counts.
    const shift = agreementShift(unique.map(i => i.text).join('\n'))
    if (shift) internal.set(shift.ruleId, shift)
    return { public: decide([...internal.values()], chars, words), internal: [...internal.values()] }
  }
  // Ungrouped: screenshots are unrelated, so signals never combine across
  // images. The combined outcome is the most cautious per-image outcome.
  const perImage = unique.map(i => {
    const internal = evaluateInput(i)
    return { internal, outcome: decide(internal, meaningfulLength(i.text), wordCount(i.text)) }
  })
  const internal = perImage.flatMap(p => p.internal)
  if (perImage.some(p => p.outcome.status === 'warning')) return { public: { status: 'warning' }, internal }
  if (perImage.length === 0 || perImage.every(p => p.outcome.status === 'insufficient_data')) return { public: { status: 'insufficient_data' }, internal }
  return { public: { status: 'no_detection' }, internal }
}
