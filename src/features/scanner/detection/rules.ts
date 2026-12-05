// Detection rule families (spec section 8). Patterns run on folded Vietnamese
// (diacritics stripped) inside a single sentence, and only when the sentence
// passes the context guards. 'strong' families describe behaviour that is
// dangerous on its own (asking for credentials, taking over an account,
// inserting a foreign login provider, hiding a payment trail). 'weak'
// families are reputation or pressure signals that only matter in
// combination - never alone.
export interface Rule {
  id: string
  category: import('./types').PatternCategory
  strength: 'strong' | 'weak'
  respectNegation: boolean
  // When the surrounding message frames the act as mutually agreed (asking
  // consent, citing a prior agreement), a strong payment rule is downgraded
  // to a weak agreement_change note instead of firing on its own.
  consentDowngrades?: boolean
  pattern: RegExp
}
const R = (id: string, category: Rule['category'], strength: Rule['strength'], pattern: RegExp, respectNegation = true, consentDowngrades = false): Rule =>
  ({ id, category, strength, respectNegation, consentDowngrades, pattern })
export const RULES: Rule[] = [
  // --- strong ---
  R('credential-request', 'credential_request', 'strong',
    /(gui|dua|cho|xin|nhap|can|bat)\b[^.!?]{0,25}(mat khau|\bmk\b|password|ma otp|\botp\b|ma xac thuc|ma dang nhap|code xac thuc)/),
  R('credential-ownership', 'credential_request', 'strong',
    /(mat khau|ma otp|ma xac thuc)\b[^.!?]{0,20}cua (ban|em|anh|chi)\b/),
  R('takeover-handover', 'account_takeover', 'strong',
    /(dua|giao|cho muon)\b[^.!?]{0,20}(acc|tai khoan|account)\b[^.!?]{0,25}cho (toi|minh|em|anh|chi)\b/),
  R('takeover-login', 'account_takeover', 'strong',
    /(dang nhap|login|vao acc)\b[^.!?]{0,25}(bang|vao)\b[^.!?]{0,15}(acc|tai khoan)\s+cua (ban|em)\b/),
  R('linking-provider-own', 'account_linking', 'weak',
    /(lien ket|gan|ket noi)\b[^.!?]{0,40}(nintendo|google|apple|steam|psn|facebook)\b/),
  R('linking-provider-into-yours', 'account_linking', 'strong',
    /\b(nintendo|google|apple|steam|psn)\s+cua (toi|minh|tui|em)\b[^.!?]{0,30}(vao|len)\s+(acc|tai khoan)/),
  R('linking-ask-permission', 'account_linking', 'strong',
    /cho (toi|minh|tui|em)\s+(lien ket|gan|ket noi)\b/),
  R('payment-hide-description', 'payment_anomaly', 'strong',
    /(khong can|dung|khong nen|bo|thay|doi|sua)\b[^.!?]{0,15}(ghi|viet)?\s*(noi dung|nd)\b/, false, true),
  R('payment-fake-description', 'payment_anomaly', 'strong',
    /(ghi|viet)\s+(la|thanh)\s+(qua tang|tra no|vay tien|muon tien|nap tien dung|tien an|tien hoc)/, false, true),
  R('payment-change-description', 'payment_anomaly', 'strong',
    /(doi|sua|thay)\b[^.!?]{0,15}(noi dung|nd)\s+(chuyen khoan|ck)\b/, false, true),
  // --- weak ---
  R('authority-first-person', 'authority_claim', 'weak',
    /\b(toi|minh|em|anh|chi)\s+la\s+(admin|mod|quan tri vien|quan tri|chu nhom|truong nhom|nguoi quan ly)\b/),
  R('authority-big-group', 'authority_claim', 'weak',
    /(admin|mod|quan tri)\b[^.!?]{0,30}(nhom|group)\b[^.!?]{0,25}\d{2,}\s*(k|nghin|ngan|tram|k thanh vien|thanh vien)/),
  R('impersonation-middleman', 'identity_impersonation', 'weak',
    /\b(toi|minh|em)\s+la\s+(trung gian|middleman|nguoi trung gian)\b|(trung gian|middleman)\s+(uy tin|chinh thuc|cua nhom)/),
  R('guarantee-website-deposit', 'external_guarantee', 'weak',
    /(coc|dat coc|tien coc|giam coc)\b[^.!?]{0,35}(o|tai|tren|qua)\s+(web|website|trang)\b/),
  R('guarantee-absolute', 'external_guarantee', 'weak',
    /(bao dam|dam bao|bao hiem)\b[^.!?]{0,25}(100%|tuyet doi|boi web|tu web|ben thu ba)/),
  R('feedback-guarantee-claim', 'questionable_feedback', 'weak',
    /(feedback|lich su giao dich|don thanh cong)\b[^.!?]{0,40}(uy tin|bao dam|yen tam)\b[^.!?]{0,15}(100%|tuyet doi|luon)/),
  R('pressure-pay-first', 'transaction_pressure', 'weak',
    /(chuyen|ck|tra|thanh toan|dat coc)\s+(truoc|het)\b[^.!?]{0,35}(moi|roi)\s+(giao|gui|nhan|dua)/),
  R('pressure-urgency', 'transaction_pressure', 'weak',
    /(nhanh len|gap lam|chot nhanh|le len)\b[^.!?]{0,35}(khong thi|het|nguoi khac|co nguoi khac|sap het)/),
  R('pressure-no-verify', 'transaction_pressure', 'weak',
    /khong (can|nen)\s+(kiem tra|xac minh|check|doi chieu)\b/),
  R('iap-pay-first', 'iap_trade', 'weak',
    /(iap|season pass|goi nap|pass)\b[^.!?]{0,45}(chuyen truoc|ck truoc|tra truoc|thanh toan truoc|dat coc truoc)/),
  R('iap-pay-first-rev', 'iap_trade', 'weak',
    /(chuyen truoc|ck truoc|tra truoc)\b[^.!?]{0,30}(iap|season pass|pass)\b/),
  R('heart-risky-terms', 'heart_trade', 'weak',
    /\b\d{3,}\s*(tim|heart|hearts)\b[^.!?]{0,45}(chuyen truoc|ck truoc|doi iap|lay iap truoc)/),
  // Extra payment paired with a refund promise: a classic fee-fraud shape.
  // Consent framing downgrades it like the other payment rules.
  R('payment-extra-refund', 'payment_anomaly', 'strong',
    /(chuyen|ck|gui|nap)\s+(them|tiep)\b[^.!?]{0,60}(hoan|tra lai|refund)/, true, true),
  R('payment-refund-promise', 'payment_anomaly', 'strong',
    /(hoan|tra lai|refund)\b[^.!?]{0,50}(chuyen|ck|gui|nap)\s+(them|tiep)\b/, true, true),
  // --- claim-only families: self-promotion is context, never evidence on its
  // own. These are weak AND claim-class, so the aggregator never lets claims
  // alone (in any number) produce a warning. ---
  R('middleman-service-offer', 'service_offer', 'weak',
    /\b(nhan|lam)\s+(giao dich\s+)?trung gian\b|\btrung gian\b[^.!?]{0,20}(cho moi nguoi|moi giao dich|uy tin)/),
  R('reputation-years', 'reputation_claim', 'weak',
    /(giao dich|kinh doanh|ban acc|ban hang|lam dich vu|trong nghe)\b[^.!?]{0,20}\d+\s*nam\b|uy tin\s+(lau nam|nhieu nam)/),
  R('authority-group-owner', 'authority_claim', 'weak',
    /\bchu\s+\d+\s*(group|nhom)\b|\badmin\b[^.!?]{0,15}\d+\s*(group|nhom)\b/),
  R('reputation-external-check', 'external_guarantee', 'weak',
    /uy tin\b[^.!?]{0,30}(tren web|o web|qua web|tren trang|check duoc|co tren web|duoc check)/)
]
