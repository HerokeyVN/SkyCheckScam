export interface RuleHit { rule: string; severity: 'high' | 'medium' | 'info'; excerpt: string }
const RULES: { rule: string; severity: RuleHit['severity']; patterns: RegExp[] }[] = [
  { rule: 'otp_request', severity: 'high', patterns: [/otp/i, /ma xac thuc/i, /verification code/i, /ma dang nhap/i] },
  { rule: 'password_request', severity: 'high', patterns: [/mat khau/i, /password/i, /pass\s*acc/i] },
  { rule: 'account_sharing', severity: 'high', patterns: [/cho (muon|dang nhap) (acc|tai khoan)/i, /share (acc|account)/i, /dang nhap (acc|tai khoan) (cua|giup)/i, /login (for|to) (me|my)/i] },
  { rule: 'linking_request', severity: 'high', patterns: [/lien ket (nintendo|google|apple|facebook)/i, /link (my|a) (nintendo|google|apple)/i, /gan (tai khoan|account)/i] },
  { rule: 'rushed_payment', severity: 'medium', patterns: [/chuyen (tien|khoan) (ngay|truoc)/i, /pay (now|first|before)/i, /chi con \d+ (phut|slot)/i, /urgent|gap lam/i] },
  { rule: 'off_platform', severity: 'medium', patterns: [/trao doi sub/i, /id\.traodoisub\.com/i, /telegram|zalo/i] }
]
export function checkRules(text: string): RuleHit[] {
  const hits: RuleHit[] = []
  if (!text) return hits
  for (const r of RULES) {
    for (const pat of r.patterns) {
      const m = text.match(pat)
      if (m && m.index != null) {
        const start = Math.max(0, m.index - 30)
        hits.push({ rule: r.rule, severity: r.severity, excerpt: text.slice(start, m.index + m[0].length + 30).trim() })
        break
      }
    }
  }
  return hits
}
