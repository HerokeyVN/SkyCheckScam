import type { ReportDraft } from '../domain/report'
import { CATEGORY_LABEL_VI, buildDescription, buildDetailsBlock, cleanEvidenceUrls, composeContactInfo, legacyScamType } from '../domain/report'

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
} as const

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
  put(REPORT_ENTRIES.details, buildDetailsBlock(d))
  put(REPORT_ENTRIES.contactInfo, composeContactInfo(d))
  put(REPORT_ENTRIES.scamType, legacyScamType(d))
  put(REPORT_ENTRIES.description, buildDescription(d))
  put(REPORT_ENTRIES.warningLinks, d.warningLinks)
  put(REPORT_ENTRIES.evidenceUrl, cleanEvidenceUrls(d).join('\n'))
  put(REPORT_ENTRIES.reporterContact, d.reporterContact)
  return FORM_VIEW_URL + '?' + params.toString()
}
