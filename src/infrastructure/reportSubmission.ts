import type { ReportDraft } from '../domain/report'
import { CATEGORY_LABEL_VI, buildDescription, buildDetailsBlock, buildLinkingBlock, cleanEvidenceUrls, composeContactInfo, legacyScamType } from '../domain/report'

// Dedicated Google Forms adapter for the Smart Report Wizard. All entry IDs
// live here and nowhere else. They were read from the form's own pre-filled
// link on 2026-12-04 after the form upgrade; the six legacy IDs are
// unchanged from the original integration.
//
// Submission model: the wizard hands off to the official Google Form,
// pre-filled, in a new tab. The user reviews and presses Submit on
// Google's own page and sees Google's real confirmation. The site never
// claims a submission succeeded, because a client-only app cannot verify
// a Google Forms receipt.
export const FORM_VIEW_URL = 'https://docs.google.com/forms/d/e/1FAIpQLSe_msUldJy3GKEih3JnUfBU5rThfpjM1pnM9ZYR5-Isn923tQ/viewform'
export const REPORT_ENTRIES = {
  // legacy fields (unchanged)
  contactInfo: 'entry.1178867741',
  scamType: 'entry.2057600907',
  description: 'entry.708300666',
  warningLinks: 'entry.414394640',
  evidenceUrl: 'entry.779698689',
  reporterContact: 'entry.760914841',
  // fields added in the Smart Report upgrade
  category: 'entry.2010637506',
  fbUrl: 'entry.881002341',
  fbUid: 'entry.1301296114',
  fbName: 'entry.334038057',
  otherId: 'entry.607716627',
  incidentDate: 'entry.357929870',
  details: 'entry.798440533',
  // Dedicated paragraph question for the structured linking block,
  // appended to the live form on 2026-12-05 and read back from the
  // form's own pre-filled link (entry.1104343350). While this were empty
  // the block would ride inside the details field instead.
  linking: 'entry.1104343350',
} as const

// Where the serialized linking block goes: its own field when the form
// has the dedicated question, otherwise appended to the details field.
export function detailsValue(d: ReportDraft): string {
  const base = buildDetailsBlock(d)
  const block = buildLinkingBlock(d)
  if (!block || REPORT_ENTRIES.linking) return base
  return base ? base + '\n\n' + block : block
}

export function buildPrefillUrl(d: ReportDraft): string {
  const params = new URLSearchParams()
  params.set('usp', 'pp_url')
  const put = (entry: string, value: string) => { const v = value.trim(); if (v) params.set(entry, v) }
  put(REPORT_ENTRIES.category, CATEGORY_LABEL_VI[d.category])
  put(REPORT_ENTRIES.fbUrl, d.fbUrl)
  put(REPORT_ENTRIES.fbUid, d.fbUid)
  put(REPORT_ENTRIES.fbName, d.fbName)
  put(REPORT_ENTRIES.otherId, d.otherId)
  put(REPORT_ENTRIES.incidentDate, d.incidentDate)
  put(REPORT_ENTRIES.details, detailsValue(d))
  if (REPORT_ENTRIES.linking) put(REPORT_ENTRIES.linking, buildLinkingBlock(d))
  put(REPORT_ENTRIES.contactInfo, composeContactInfo(d))
  put(REPORT_ENTRIES.scamType, legacyScamType(d))
  put(REPORT_ENTRIES.description, buildDescription(d))
  put(REPORT_ENTRIES.warningLinks, d.warningLinks)
  put(REPORT_ENTRIES.evidenceUrl, cleanEvidenceUrls(d).join('\n'))
  put(REPORT_ENTRIES.reporterContact, d.reporterContact)
  return FORM_VIEW_URL + '?' + params.toString()
}

// ---- Direct submission -------------------------------------------------
// The wizard submits through a hidden-iframe form POST to the official
// formResponse endpoint (the mechanism the original site used). Google
// returns its confirmation page into the hidden iframe; the load event
// proves the request completed, never that Google accepted the response,
// so the honest terminal state is 'unverified', never 'confirmed'.
export type SubmissionState = 'idle' | 'validating' | 'submitting' | 'confirmed' | 'unverified' | 'failed'
export const FORM_RESPONSE_URL = 'https://docs.google.com/forms/u/0/d/e/1FAIpQLSe_msUldJy3GKEih3JnUfBU5rThfpjM1pnM9ZYR5-Isn923tQ/formResponse'

export function buildFieldMap(d: ReportDraft): Record<string, string> {
  const fields: Record<string, string> = {}
  const put = (entry: string, value: string) => { const v = value.trim(); if (v) fields[entry] = v }
  put(REPORT_ENTRIES.category, CATEGORY_LABEL_VI[d.category])
  put(REPORT_ENTRIES.fbUrl, d.fbUrl)
  put(REPORT_ENTRIES.fbUid, d.fbUid)
  put(REPORT_ENTRIES.fbName, d.fbName)
  put(REPORT_ENTRIES.otherId, d.otherId)
  put(REPORT_ENTRIES.incidentDate, d.incidentDate)
  put(REPORT_ENTRIES.details, detailsValue(d))
  if (REPORT_ENTRIES.linking) put(REPORT_ENTRIES.linking, buildLinkingBlock(d))
  put(REPORT_ENTRIES.contactInfo, composeContactInfo(d))
  put(REPORT_ENTRIES.scamType, legacyScamType(d))
  put(REPORT_ENTRIES.description, buildDescription(d))
  put(REPORT_ENTRIES.warningLinks, d.warningLinks)
  put(REPORT_ENTRIES.evidenceUrl, cleanEvidenceUrls(d).join('\n'))
  put(REPORT_ENTRIES.reporterContact, d.reporterContact)
  return fields
}

export type Transport = (fields: Record<string, string>) => Promise<void>
// Primary transport: fetch POST with no-cors. The response is opaque (its
// status and body cannot be read cross-origin), so resolution only means
// the request was dispatched - acceptance stays unverified by design.
// Some mobile browsers silently drop cross-origin form posts targeted at
// hidden iframes, which is why fetch is primary and iframe is the fallback.
export const fetchTransport: Transport = async (fields) => {
  const body = new URLSearchParams()
  for (const [k, v] of Object.entries(fields)) body.set(k, v)
  await fetch(FORM_RESPONSE_URL, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' }, body: body.toString() })
}
export const iframeTransport: Transport = (fields) => new Promise((resolve) => {
  const iframe = document.createElement('iframe')
  iframe.name = 'scs-report-iframe'; iframe.style.display = 'none'
  let settled = false
  const done = () => { if (settled) return; settled = true; setTimeout(() => { form.remove(); iframe.remove() }, 500); resolve() }
  iframe.addEventListener('load', done)
  document.body.appendChild(iframe)
  const form = document.createElement('form')
  form.method = 'POST'; form.action = FORM_RESPONSE_URL; form.target = 'scs-report-iframe'
  form.acceptCharset = 'UTF-8'
  for (const [name, value] of Object.entries(fields)) {
    const input = document.createElement('input')
    input.type = 'hidden'; input.name = name; input.value = value
    form.appendChild(input)
  }
  document.body.appendChild(form)
  form.submit()
  setTimeout(done, 6000)
})

export const defaultTransport: Transport = async (fields) => {
  try { await fetchTransport(fields) } catch { await iframeTransport(fields) }
}
export async function submitReport(d: ReportDraft, transport: Transport = defaultTransport): Promise<'unverified' | 'failed'> {
  try { await transport(buildFieldMap(d)); return 'unverified' } catch { return 'failed' }
}
