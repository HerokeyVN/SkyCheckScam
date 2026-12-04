# Legacy audit - SkyCheckScam (original site)

Skill used for architecture decisions: Senior Architect, ~/workspace/custom-skills/senior_architect/SKILL.md.
All facts below were verified against the pristine copy in the sibling original folder on 2026-12-04. File references are to that original tree.

## Tree and hosting
- Files: index.html (21602 bytes), css/styles.css, js/common.js, js/search.js (31053 bytes), js/report.js, js/translations.js, data/index.json, data/scammers_1_100.json, data/scammers_101_200.json, data/scammers_201_300.json, data/scammers_301_400.json, data/scammers_401_482.json, data/legit.json, scammers_data.json (167303 bytes, a combined duplicate of the chunks), add_scam.js, split_data.js, CNAME, README.md (one line).
- CNAME contains skycheckscam.com. Git: branch main, clean, HEAD c8d5ba3, remote https://github.com/HerokeyVN/SkyCheckScam.git.
- No package.json, no build step, no GitHub Actions workflow in the checkout.

## Assets
- css/styles.css line 24: body background is ../assets/images/bg4.jpg, cover, center, fixed. This is the active background and is preserved in v2.
- css/styles.css line 48: header uses ../assets/images/header_texture.jpg.
- assets/images/bg4.jpg is 479899 bytes. assets/logo/logo_circle.png (1025214 bytes) and logo_square.png (1021185 bytes) exist.

## Data shape (measured, not assumed)
- data/index.json declares 5 chunks, SCS1-SCS482, counts 100, 100, 100, 100, 82. Measured total: 482 records, 482 unique IDs, zero duplicate IDs, every chunk reconciles with its declared start, end and count.
- Record keys: id (482), phone (482 keys, 191 non-empty), bank (482 keys, 92 records with entries, 194 bank entries total), fbName (482 keys, 481 non-empty), fbUID (482 keys, 271 records with entries, 312 UID values total), linkWarn (482 keys, 103 non-empty, all Facebook share/post URLs), realName (481 keys, 447 non-empty values), method (425 keys, always an object with vi_VN and en_US, and both strings were empty on every record), mail (57 keys, only 7 non-empty values).
- Duplicated values across records: 59 phone values repeat, 20 fbUID values repeat. These are documented, not merged: similar identifiers alone do not prove the same person, and legacy IDs are preserved one-to-one.
- Anomalies: realName sometimes contains a phone number (example SCS101 realName is 0889197326). fbName and realName sometimes contain full email addresses. Bank sub-fields are noisy free text (example SCS1 mixes names, banks and numbers in the name field). Data quality is legacy-grade and the migration preserves values rather than silently cleaning identity fields, except for email masking.
- data/legit.json is invalid JSON as shipped: JSON.parse fails at line 137 (LG10 service array is missing commas between string items). A tolerant repair (inserting the missing commas) yields 33 records, IDs LG1-LG34 with one gap in sequence. One fbUID, 100013473586124, appears in both LG10 and LG11. Legit bankNumber values are already partially masked in the source, and one contains an email fragment (Paypal entry), which the migration masks.
- scammers_data.json duplicates the chunk data in one file. v2 does not use it; the chunks plus index.json are the source of truth.

## Behavior audited
- Search (js/search.js): fetches data/index.json and chunks, plus legit.json, from raw.githubusercontent.com URLs at runtime. Matching is substring includes over normalized text. normalizeVietnameseText uses a hand-written accent map. Minimum query length is enforced in performCombinedSearch (length must exceed 3). Results are rendered by building HTML strings and assigning innerHTML (search.js lines around 439-620), so record text is injected as HTML - an XSS risk with untrusted data.
- Facebook handling (js/search.js): isFacebookURL plus extractFacebookUID attempt to resolve a UID, including via a third-party site (id.traodoisub.com appears in the outbound link list). v2 replaces this with a purely local parser that only reports what is visible in the link.
- Report form (index.html form scamReportForm, js/report.js): posts through a hidden iframe to the Google Forms formResponse URL https://docs.google.com/forms/u/0/d/e/1FAIpQLSe_msUldJy3GKEih3JnUfBU5rThfpjM1pnM9ZYR5-Isn923tQ/formResponse with fields entry.1178867741 (contact info), entry.2057600907 (scam type), entry.708300666 (description), entry.414394640 (warning links), entry.779698689 (evidence URL), entry.760914841 (reporter contact). On iframe load it shows "Report submitted successfully!" - the load event does not verify that Google accepted the submission, so the success claim is not verifiable. v2 keeps the same form endpoint and entry IDs and reports the status honestly as attempted, receipt unconfirmed.
- Recent reports (js/report.js): loads a Google Sheets gviz feed for spreadsheet 17f8OmVVMdY_BdOdiOQfjaTjgyehtex23gaJNTVsRK6c, i.e. unreviewed spreadsheet rows were displayed publicly. On any failure it calls useBackupData, which renders 4 fabricated sample reports with invented phone numbers and emails. v2 removes both behaviors: no unreviewed rows, no fabricated fallback.
- Stats (index.html): statConfirmedScammers is hardcoded to 482 and labelled Confirmed Scammers. CounterAPI (counterapi.com) is called for search and report counters. v2 derives stats from the published dataset and drops CounterAPI.
- Translations (js/common.js, js/translations.js): applied by setting element.innerHTML from the translation table.
- Footer facts preserved in v2: operator HerokeyVN, sponsor Seller Minh Tu for the domain, Facebook group https://www.facebook.com/groups/510031354073585, contact https://www.facebook.com/tienlam.nh/, not affiliated with thatgamecompany.

## Risks carried into the migration
- Full emails exist in mail, fbName, realName and one legit bankNumber. Mitigated by export-time masking in scripts/migrate-data.mjs and a build-output scan.
- innerHTML rendering of untrusted record text. Mitigated by Vue text interpolation everywhere, no v-html in v2 source.
- Outbound links from data (linkWarn) are unvalidated in the legacy site. v2 validates scheme (http/https only) before rendering.
- No moderation state, dates or evidence in legacy data. Mitigated by ADR 004: status legacy_published, eventDate null, category scam only.

## Unknowns
- Whether the Google Sheet behind the recent-reports feed is private or moderated could not be verified from the checkout. v2 assumes it is unreviewed and does not consume it.
- The missing LG sequence number in legit.json cannot be explained from the files; the record simply is not present.
