# Smart Report System - Implementation Record

Date: 2026-12-04. Scope: Google Form + response Sheet + Vue wizard, one system.

## 1. Original architecture

The Vue Report page posted six fields silently to the Google Form's formResponse endpoint through a hidden iframe (src/infrastructure/forms.ts). The browser cannot verify a Google receipt that way, and the UI already said so ("attempted, unconfirmed"). The form had 6 questions; the Sheet had 30 response rows plus a manual moderation column.

## 2. Google Forms audit (read-only, 2026-12-04)

Form "Submit a Scam Report" (editor id 1oWVUE44qhS5dwqGPRs6oEtT-Gx2PiJcJkI-LSvnjOts, public id 1FAIpQLSe_msUldJy3GKEih3JnUfBU5rThfpjM1pnM9ZYR5-Isn923tQ). Questions: Contact Information of Scammer (short, required), Type of scam (dropdown, required: Account Theft / Payment Without Delivery / Fake Middleman / Fake Screenshots/Evidence / Other), Description of the Incident (paragraph, required), Related Warning Articles or Reports (short), Evidence URL (Optional) (short), Your Contact (Optional) (short). No email collection, no sign-in requirement, responses accepted from anyone with the link, default confirmation message.

## 3. Google Sheets schema

Spreadsheet "Submit a Scam Report (Câu trả lời)" id 17f8OmVVMdY_BdOdiOQfjaTjgyehtex23gaJNTVsRK6c, one tab "Câu trả lời biểu mẫu 1". Headers A-H: Dấu thời gian / Contact Information of Scammer / Type of scam / Description of the Incident / Related Warning Articles or Reports / Evidence URL (Optional) / Your Contact (Optional) / Accept. Column H "Accept" is a manual moderation column (dropdown chips: Approve / Added / Invalid), not a form question. Moderators also annotate descriptions in place (check marks and parenthetical notes). Known discrepancy found in the audit: Forms reports 37 responses while the Sheet holds 30 rows; the cause was not determined by inspection and the data was left untouched.

## 4. Original field mapping

contactInfo entry.1178867741, scamType entry.2057600907, description entry.708300666, warningLinks entry.414394640, evidenceUrl entry.779698689, reporterContact entry.760914841. All six IDs were re-verified after the upgrade through the form's own pre-filled link - unchanged.

## 5. Backup

Before any edit, a copy named "SkyCheckScam Report Form — Backup Before Smart Report Upgrade" was created in the same Drive folder (copy id 1MDXCmFCc1JX8uhTGcVwspjiLv6yLgS5Yosx4CM8SW_U). A form copy does not carry responses or the response destination; the original form was modified in place and remains the production form.

## 6. Updated form questions

Title changed to "SkyCheckScam — Gửi báo cáo cộng đồng" with a Vietnamese description (scope, accuracy, review-before-publication, never send passwords/OTP/recovery codes). Seven questions were appended, all optional so no submission path can be blocked by a category-specific requirement (required-ness is enforced by the wizard instead):
7. Loại báo cáo (dropdown: Lừa đảo giao dịch / Kí sinh liên kết / Chiếm đoạt tài khoản / Sự việc khác)
8. Facebook profile URL (short)
9. Facebook UID (số) (short)
10. Tên hiển thị Facebook (short)
11. Định danh khác (short)
12. Ngày xảy ra sự việc (ước tính) (short)
13. Chi tiết bổ sung (paragraph)
The six original questions were not modified, moved or re-typed.

## 7. Updated field mapping

New IDs, read from the form's pre-filled link on 2026-12-04 and re-verified by opening the link (all 13 fields pre-filled correctly):
category entry.2010637506, fbUrl entry.881002341, fbUid entry.1301296114, fbName entry.334038057, otherId entry.607716627, incidentDate entry.357929870, details entry.798440533. The single source of truth in code is src/infrastructure/reportSubmission.ts (REPORT_ENTRIES + buildPrefillUrl).

## 8. Vue Wizard architecture

src/features/ReportView.vue is a five-step wizard (type, account, details, evidence, review) with a compact progress indicator, max width 780px, in-memory draft only. Domain logic is pure TypeScript in src/domain/report.ts (draft model, per-step validation, narrative building from the guided timeline, category details serialization, legacy value mapping, contact-info composition). Conditional fields follow the category; switching categories never discards entered data, and details for non-applicable categories are never serialized. Step 2 reuses the Facebook parser, the shared UID assistance panel, and the published-database search for exact-identifier duplicate detection (references only, never a merge). Step 4 reuses the on-device OCR wrapper; extracted candidates are suggestions the user must confirm before insertion. Nothing is persisted to localStorage and no report content is placed in URLs on this site.

## 9. Validation rules

Step 2: at least one identifier; a supplied UID must be 5-20 digits. Step 3: a description (timeline or free text) is required; scam reports must pick a legacy subtype. Step 5: identity + description + an explicit good-faith confirmation checkbox. All messages are localized (report2.err* keys) - the old hardcoded English error line is gone.

## 10. Category compatibility

The wizard enum maps to the form's Vietnamese dropdown labels verbatim (scam -> Lừa đảo giao dịch, unauthorized_linking -> Kí sinh liên kết, account_takeover -> Chiếm đoạt tài khoản, other -> Sự việc khác). The legacy Type of scam field only ever receives one of its five historical values: the chosen subtype for scams, Account Theft for takeovers, Other otherwise. Unauthorized linking is never serialized as a payment scam; its accurate category travels in the dedicated field and its structured circumstances in Chi tiết bổ sung.

## 11. Evidence handling

Multiple evidence URLs are collected as a list, trimmed, and joined with newlines into the existing Evidence URL field. Warning-article links keep their own field. No file upload is used; screenshots are analyzed locally by OCR only and are never uploaded or stored.

## 12. Submission confirmation behavior

The wizard hands off to the official Google Form, pre-filled, in a new tab (buildPrefillUrl). The user reviews on Google's page and presses Submit there, seeing Google's genuine confirmation. The site states plainly that until the user submits on Google, nothing has been sent, and that submission does not guarantee publication. The old silent iframe POST was removed from the report flow because its receipt could never be verified; the site never displays a false success message. Double submission is impossible from the wizard (it performs no submission itself) and the draft survives the handoff.

## 13. Privacy safeguards

No password, OTP, recovery code, token, full email or Sky ID fields exist anywhere in the wizard. Privacy warnings appear in the linking group and the evidence step. Reporter contact is optional, is labelled follow-up-only, and is never published by the site. Draft state is memory-only by default.

## 14. Tests performed

Unit/integration: 91 tests passing, including report domain tests (legacy mapping, contact composition, details serialization, per-step validation, evidence cleanup), adapter tests (prefill URL mapping for a linking report, exact UID preservation, empty-field omission, legacy value whitelist), plus all pre-existing suites (parser, lookup unification, trusted directory, pagination, detector, i18n parity). vue-tsc clean; production build passes. Browser verification: form edit and prefill extraction performed and re-verified in the authenticated browser; the deployed wizard and a pre-filled Google Form were click-tested without submitting (see deployment notes in the final report).

## 15. Known limitations

- End-to-end submission was deliberately not executed against the production form, to avoid inserting a test allegation into the real moderation queue; the pre-filled form was verified field-by-field instead. Payload correctness is covered by adapter unit tests plus the verified prefill link.
- The 37-vs-30 response/row discrepancy predates this work and was left for the form owner to investigate.
- New form questions are optional at the Google level by design; completeness is enforced by the wizard, so direct visits to the raw Google Form can still submit partial reports, as before.
- OCR suggestions are heuristic and require user confirmation.

## 16. Unauthorized Linking upgrade (2026-12-05)

The linking category now captures structured per-provider data instead of
one free-text description. Domain: `src/domain/linking.ts` (catalogue of
the nine official Sky providers, entry model, validation, Vietnamese
moderator serialization, OCR provider-name detection). UI:
`src/components/LinkingSection.vue` inside wizard step 3 - provider tiles,
incident-type checkboxes, one detail group per selected provider
(status / controlled by / authorization / optional identifier / notes),
plus suggestion-only OCR chips. Deselecting a provider preserves its data
for restore. Review step 5 renders one localized line per provider.
Submission: the serialized block goes to the dedicated form question
"Thông tin các liên kết tài khoản Sky" when its entry ID is configured in
`reportSubmission.ts`; otherwise it is appended to the details field so
nothing is lost. Architecture: ADR-008. Tests: `tests/linking.test.ts`.
