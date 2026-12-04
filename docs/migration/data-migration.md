# Data migration - legacy JSON to v2 public data

## Source and destination
Source (never modified): the original checkout data folder - data/index.json, the 5 scammers chunks, data/legit.json.
Destination: public/data/manifest.json, public/data/stats.json, public/data/profiles/index-001.json to index-005.json (100 records per chunk), public/data/legit.json. Full machine-readable audit: docs/migration/audit-output.json, regenerated on every run.
Command: npm run migrate (node scripts/migrate-data.mjs). The script is deterministic: same input produces the same output, sorted by numeric ID.

## Field mapping (public-field allowlist)
- id: preserved exactly (SCS1 to SCS482).
- fbName: preserved, email-masked.
- realName: preserved, email-masked, null when empty.
- fbUID: array preserved, email-masked per entry (usernames are not emails in practice, the mask is a safety net).
- phone: preserved, null when empty.
- bank: array of bankName, bankNumber, name, each email-masked (one legit Paypal entry contained an email fragment).
- mail: never exported in full. Exported only as mailMasked, for example a***@gmail.com. Masking happens inside the migration script at export time, not in the UI.
- linkWarn: preserved when non-empty, rendered only after http/https scheme validation.
- method: source objects were empty on every record, so method is null in the export.
- Added fields: categories [scam], status legacy_published, reportIds [own id], reportCount 1, eventDate null. See ADR 004 for the status rationale. No dates, evidence or verification were fabricated.

## Counts reconciliation (measured by the script)
- Chunks: 100 + 100 + 100 + 100 + 82 = 482 records. Every chunk matches its declared startId, endId and count in data/index.json.
- Unique IDs: 482. Duplicate IDs: 0.
- Field presence in the export: fbName 481 non-empty, realName 447, phone 191, fbUID 271 records, bank 92 records, linkWarn 103, mailMasked 7.
- Duplicate values kept and documented, not merged: 59 repeated phone values and 20 repeated fbUID values across different SCS IDs (full list in audit-output.json).
- Legit list: source data/legit.json is invalid JSON (missing commas in the LG10 service array, parse error at line 137). The script repairs that one defect, logs the repair in audit-output.json, and exports 33 records (IDs LG1-LG34 with one missing sequence number in the source). One fbUID (100013473586124) appears in both LG10 and LG11 and is recorded in the audit.
- Emails masked: 7 records had a non-empty mail field, plus additional full emails found embedded in fbName and realName values, all masked by the same export-time pass. A regex scan of the generated public/data folder for unmasked email patterns returns zero matches.

## Privacy rules
- No full email, password, token, OTP, Sky ID or reporter contact exists in the source scammer data, and none is generated.
- The legit list stays a separate file and a separate UI section. A legit listing is a community reference, not a safety guarantee, and the UI says so.
- Private moderation records (raw Google Forms submissions, reporter contacts) are never part of this pipeline. Only the already-published legacy dataset is migrated.

## Rollback
The original folder is untouched and remains the source of truth. To roll back: delete the generated public/data JSON files, re-run npm run migrate to regenerate them from the original, or simply keep serving the legacy static site from the original checkout. No step in this migration writes to the source data.
