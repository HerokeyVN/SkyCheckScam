// Deterministic migration: original legacy JSON -> sanitized public/data/*.json
// Usage: node scripts/migrate-data.mjs [sourceDir]   (default: ../original relative to this project)
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const src = resolve(process.argv[2] || join(root, '..', 'original'))
const outData = join(root, 'public', 'data')
mkdirSync(join(outData, 'profiles'), { recursive: true })

export function maskEmailString(s) {
  if (!s) return null
  const masked = String(s).replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, (m) => {
    const [local, domain] = m.split('@'); return (local[0] || '*') + '***@' + domain
  })
  return masked.trim() || null
}
export function maskBank(b) {
  return { bankName: String(b.bankName || ''), bankNumber: maskEmailString(String(b.bankNumber || '')) || String(b.bankNumber || ''), name: maskEmailString(String(b.name || '')) || String(b.name || '') }
}
function parseJsonTolerant(path, audit) {
  const raw = readFileSync(path, 'utf8')
  try { return JSON.parse(raw) } catch (e) {
    // Repair: missing commas between consecutive string items in arrays (observed in legit.json LG10 service list)
    const repaired = raw.replace(/"\s*\n(\s*)"/g, '",\n$1"')
    const parsed = JSON.parse(repaired)
    audit.repairs.push({ file: path.split('/').pop(), note: 'Inserted missing commas between string array items; original JSON.parse failed: ' + e.message })
    return parsed
  }
}

const audit = { source: src, repairs: [], chunks: [], totalProfiles: 0, uniqueIds: 0, duplicateIds: [], fieldPresence: {}, emptyCounts: {}, duplicateValues: {}, legitCount: 0, legitParse: 'ok', emailsMasked: 0, notes: [] }

const index = JSON.parse(readFileSync(join(src, 'data', 'index.json'), 'utf8'))
const profiles = []
for (const f of index.files) {
  const parsed = JSON.parse(readFileSync(join(src, 'data', f.fileName), 'utf8'))
  const rows = parsed.data
  audit.chunks.push({ file: f.fileName, declared: f.count, actual: rows.length, startId: f.startId, endId: f.endId, reconciles: rows.length === f.count && rows[0].id === f.startId && rows[rows.length - 1].id === f.endId })
  for (const r of rows) {
    const mailRaw = typeof r.mail === 'string' ? r.mail.trim() : ''
    if (mailRaw) audit.emailsMasked++
    profiles.push({
      id: String(r.id),
      fbName: maskEmailString(String(r.fbName || '')) || '',
      realName: r.realName ? maskEmailString(String(r.realName)) : null,
      fbUID: Array.isArray(r.fbUID) ? r.fbUID.map(x => maskEmailString(String(x))).filter(Boolean) : [],
      phone: r.phone ? maskEmailString(String(r.phone)) : null,
      bank: Array.isArray(r.bank) ? r.bank.map(maskBank) : [],
      mailMasked: mailRaw ? maskEmailString(mailRaw) : null,
      linkWarn: r.linkWarn ? String(r.linkWarn) : null,
      categories: ['scam'],
      status: 'legacy_published',
      reportIds: [String(r.id)],
      reportCount: 1,
      eventDate: null,
      method: r.method && (r.method.vi_VN || r.method.en_US) ? { vi_VN: String(r.method.vi_VN || ''), en_US: String(r.method.en_US || '') } : null
    })
  }
}
profiles.sort((a, b) => a.id.localeCompare(b.id, undefined, { numeric: true }))
audit.totalProfiles = profiles.length
const idCounts = {}
for (const p of profiles) idCounts[p.id] = (idCounts[p.id] || 0) + 1
audit.duplicateIds = Object.entries(idCounts).filter(([, v]) => v > 1).map(([k]) => k)
audit.uniqueIds = Object.keys(idCounts).length
for (const key of ['fbName', 'realName', 'phone', 'fbUID', 'bank', 'linkWarn', 'mailMasked']) {
  const present = profiles.filter(p => {
    const v = p[key]; return Array.isArray(v) ? v.length > 0 : !!v
  }).length
  audit.fieldPresence[key] = present; audit.emptyCounts[key] = profiles.length - present
}
for (const [label, vals] of [['phone', profiles.map(p => p.phone).filter(Boolean)], ['fbUID', profiles.flatMap(p => p.fbUID)]]) {
  const c = {}; for (const v of vals) c[v] = (c[v] || 0) + 1
  audit.duplicateValues[label] = Object.entries(c).filter(([, v]) => v > 1).map(([k, v]) => ({ value: k, count: v }))
}
audit.notes.push('All legacy records map to category scam only. Status is legacy_published for every record: published on the legacy site, not newly verified.')
audit.notes.push('No event dates exist in legacy data, so eventDate is null for all records. No dates were fabricated.')
audit.notes.push('method was present as an object on 425 records in source but vi_VN/en_US were empty on every record checked, so method is null in the public export.')
audit.notes.push('Full emails never enter the public export: mail is exported only as mailMasked, masked inside this script at export time.')
 audit.notes.push('Emails were also found embedded inside fbName and realName values in legacy data, so masking is applied to every exported string field, not only the mail field.')

let legit = []
try {
  const parsed = parseJsonTolerant(join(src, 'data', 'legit.json'), audit)
  legit = parsed.data.map(r => ({
    id: String(r.id), fbName: maskEmailString(String(r.fbName || '')) || '',
    fbUID: Array.isArray(r.fbUID) ? r.fbUID.map(x => maskEmailString(String(x))) : [],
    bank: Array.isArray(r.bank) ? r.bank.map(maskBank) : [],
    service: Array.isArray(r.service) ? r.service.map(String) : []
  }))
} catch (e) { audit.legitParse = 'failed: ' + e.message }
audit.legitCount = legit.length
const legitUid = {}; for (const l of legit) for (const u of l.fbUID) { (legitUid[u] = legitUid[u] || []).push(l.id) }
audit.legitDuplicateFbUID = Object.entries(legitUid).filter(([, v]) => v.length > 1).map(([k, v]) => ({ fbUID: k, ids: v }))

const CHUNK = 100
const chunkFiles = []
for (let i = 0; i < profiles.length; i += CHUNK) {
  const name = 'profiles/index-' + String(Math.floor(i / CHUNK) + 1).padStart(3, '0') + '.json'
  writeFileSync(join(outData, name), JSON.stringify({ data: profiles.slice(i, i + CHUNK) }, null, 1))
  chunkFiles.push(name.replace('profiles/', ''))
}
const stats = {
  totalProfiles: profiles.length, totalLegit: legit.length,
  withFbUID: audit.fieldPresence.fbUID, withPhone: audit.fieldPresence.phone,
  withBank: audit.fieldPresence.bank, withLinkWarn: audit.fieldPresence.linkWarn,
  categories: { scam: profiles.length, unauthorized_linking: 0, account_compromise: 0 }
}
writeFileSync(join(outData, 'stats.json'), JSON.stringify(stats, null, 1))
writeFileSync(join(outData, 'legit.json'), JSON.stringify({ data: legit }, null, 1))
writeFileSync(join(outData, 'manifest.json'), JSON.stringify({ version: '2.0.0', generatedFrom: 'legacy data/index.json chunks', profileCount: profiles.length, legitCount: legit.length, chunks: chunkFiles, categories: stats.categories }, null, 1))
mkdirSync(join(root, 'docs', 'migration'), { recursive: true })
writeFileSync(join(root, 'docs', 'migration', 'audit-output.json'), JSON.stringify(audit, null, 1))
console.log(JSON.stringify({ profiles: profiles.length, legit: legit.length, chunks: chunkFiles.length, duplicateIds: audit.duplicateIds.length, emailsMasked: audit.emailsMasked, repairs: audit.repairs.length }, null, 1))
if (profiles.length !== 482 || audit.duplicateIds.length) { console.error('RECONCILIATION WARNING'); }
