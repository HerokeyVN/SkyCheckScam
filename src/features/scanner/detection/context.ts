// Context guards. A pattern only counts when the sentence reads as the speaker
// doing or requesting the thing - not warning about it, not quoting or
// reporting someone else, and not a victim recounting what happened to them.
export interface SentenceGuards { negated: boolean; warning: boolean; thirdPerson: boolean; victim: boolean; infoQuestion: boolean; consent: boolean; benignPassword: boolean }
const WARNING = /(dung tin|can than|coi chung|canh bao|de phong|tranh xa|bao moi nguoi|nhac moi nguoi)/
const NEGATED_REQUEST = /(^|\s)(dung|khong duoc|khong bao gio|tuyet doi khong|khong nen|dung bao gio)\s+(gui|dua|chia se|cho|nhap|cung cap|de lo|noi|lam theo)/
const THIRD_PERSON = /(tu nhan|tu xung|ke do|doi tuong do|nguoi do|nguoi ta)|\b(no|ho)\s+(keu|bao|yeu cau|noi|ru|bat|doa)\b/
const VICTIM = /\b(toi|minh|em|anh|chi)\s+bi\s|\b(vua bi|da bi|bi lua|bi mat|bi chiem)\b/
const INFO_QUESTION = /(lam sao|the nao|co ai|ai biet|cho minh hoi|hoi moi nguoi|can tu van|muon hoi|xin hoi|o dau| cach )/
const BENIGN_PASSWORD = /(doi|thay|dat lai|cap nhat|quen)\s+(mat khau|mk|password)/
const CONSENT = /(duoc khong|ok khong|oke khong|dong y|thong nhat|ca hai ben|hai ben cung|nhu da thoa thuan|nhu thoa thuan|theo thoa thuan|ban thay sao|neu ban dong y)/
export function guardsFor(foldedSentence: string): SentenceGuards {
  return {
    negated: NEGATED_REQUEST.test(foldedSentence),
    warning: WARNING.test(foldedSentence),
    thirdPerson: THIRD_PERSON.test(foldedSentence),
    victim: VICTIM.test(foldedSentence),
    infoQuestion: INFO_QUESTION.test(foldedSentence),
    consent: CONSENT.test(foldedSentence),
    benignPassword: BENIGN_PASSWORD.test(foldedSentence)
  }
}
export function isActionable(g: SentenceGuards, respectNegation: boolean): boolean {
  if (g.warning || g.thirdPerson || g.victim || g.infoQuestion) return false
  if (respectNegation && g.negated) return false
  return true
}
export function isConsentFramed(g: SentenceGuards): boolean { return g.consent }
