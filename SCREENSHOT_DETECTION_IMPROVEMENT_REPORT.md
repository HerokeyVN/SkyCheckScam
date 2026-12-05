# Screenshot Detection Improvement Report

Date: 2026-12-05. Scope: the Smart Check screenshot scanner and chat analyzer
on https://skycheckscam.com/#/check. Companion decision record:
docs/architecture/decisions/007-screenshot-intelligence.md.

This report describes architecture, behavior and measured results. It does not
publish detection patterns, and it contains no personal data from the test
images. The seven real-world screenshots supplied by the project owner were
used only as local test inputs on the owner's machine; they are not committed
to this repository and nobody appearing in them is labeled anywhere.

## 1. Architecture before and after

Before: the OCR wrapper created a tesseract worker per image, returned bare
text, and terminated the worker after every image. The detection engine
evaluated isolated sentences with four context guards (negation, warning,
third-person, victim recount) and aggregated weak signals by category count
alone. Multi-screenshot grouping defaulted to on.

After (pipeline, all client-side, no Vue imports inside the engine):

Screenshot input -> magic-byte validation -> canvas preparation (controlled
downscale) -> local OCR (reused worker, layout blocks + confidence) ->
selective enhancement pass when the first pass is low-yield -> segment and
sentence normalization (Vietnamese folding) -> context guards per segment ->
internal pattern evaluation -> conversation-level agreement analysis ->
conservative aggregation -> public sanitizer (status only) -> Vue result UI.

The chat tab feeds pasted text through the same normalization, guards, rules
and aggregation. There is still exactly one detection engine.

## 2. Problems found in the old OCR

- A fresh WASM worker per image: slow cold start on every screenshot and no
  reuse across a multi-image run.
- No layout output: reading order and message boundaries were guesswork, and
  cover-photo text, bios and chat bubbles were indistinguishable.
- No confidence signal: the engine could not tell a clean read from garbage,
  and there was no trigger for a second, enhanced pass.
- No image preparation: very large screenshots cost memory; small text was
  fed to the engine at native size.

## 3. How the screenshot groups are handled

- Profile shapes (admin-of-many-groups claims, account-trading ads,
  reputation boasts, external service or website mentions): these are
  claim-class context. They are recorded internally but can never produce a
  warning by themselves, in any combination. Follower counts and post counts
  are not signals at all.
- Conversation shapes (price talk, email/linked-account discussion, middleman
  negotiation): evaluated per message segment with question, warning,
  third-person, victim-recount and consent framing. Asking the community for
  a reputable middleman, or agreeing to use one, is not a signal.
- Payment-content conversations: a normal transfer note is not a signal. A
  change framed as mutually agreed is downgraded. An extra payment paired
  with a refund promise, and a unilateral mid-conversation shift of money
  terms, are treated as strong internal signals.
- Legitimate linking discussion (for example an account already linked to
  the seller's own provider, with advice to change the password after
  purchase) is explicitly guarded and does not warn.

## 4. Modules changed

- src/infrastructure/ocr.ts: rewritten (worker reuse + queue, layout blocks,
  confidence, selective enhancement pass, cancellation, explicit terminate).
- src/features/scanner/detection/types.ts: new internal categories
  (agreement_change, reputation_claim, service_offer); inputs accept layout
  blocks.
- src/features/scanner/detection/normalize.ts: segment splitting, money
  amount extraction with Vietnamese units and gaming slang.
- src/features/scanner/detection/context.ts: information-question, consent
  and benign-password guards added.
- src/features/scanner/detection/rules.ts: own-provider linking downgraded
  from strong to weak; credential matching accepts the common "mk"
  abbreviation; new claim-class families (middleman service offers,
  reputation claims, group-owner claims); extra-payment/refund-promise
  family.
- src/features/scanner/detection/detector.ts: segment-based evaluation,
  consent downgrades, claim-aware aggregation, conversation-level agreement
  analysis (per image, plus across the set only in grouped mode).
- src/features/scanner/ScreenshotScanner.vue: grouping defaults to off
  (independent analysis unless the user confirms one situation), real
  processing phases surfaced (preparing image / reading / analyzing), OCR
  blocks and confidence passed to the engine, worker terminated on unmount.
- src/features/ReportView.vue: adapted to the new OCR result shape.
- src/locales/vi.ts, src/locales/en.ts: preparing-phase label.
- tests/screenshot-intelligence.test.ts: 22 new tests (synthetic fixtures).
- docs/architecture/decisions/007-screenshot-intelligence.md: decision record.

## 5. Worker and model information

tesseract.js 5.1.1, languages vie + eng, OEM 1 (LSTM), unchanged from before:
no library swap was justified by the audit. One worker, created lazily on
first use, reused across images, jobs serialized. The worker script and
language data are downloaded from the tesseract CDN on first use; images and
recognized text are never sent anywhere. Self-hosting the OCR assets is
listed as future work (section 15).

## 6. Context families supported

Negation, safety warnings, third-person reports, victim recounts,
information-seeking questions, mutual-consent framing, benign post-purchase
password advice, first-person claims versus reported claims, and multi-turn
agreement consistency. Speaker identity is never inferred from bubble color
or position; unknown stays unknown.

## 7. Multi-screenshot behavior

Default is per-image independent analysis: signals never combine across
images and identities are never merged. The user may explicitly confirm the
images belong to one situation; only then are signals combined and the
agreement analysis run across the set. Byte-identical OCR output is
deduplicated so a repeated screenshot cannot stack evidence. Image count is
never used as a risk measure.

## 8. Privacy controls

Images are processed on the device only. Nothing is uploaded; OCR text is
never sent to a remote API, never written to localStorage or IndexedDB, never
logged in production, and never rendered with v-html. The public result
object carries exactly one key (the status), enforced by unit tests. The
report wizard's optional OCR insert flow uses the same on-device pipeline.

## 9. Test results

117 of 117 Vitest tests pass (95 pre-existing, 22 new). The new suite covers:
profile self-promotion shapes (four scenario groups), conversation context
(questions, warnings, recounts, consent-framed changes, benign linking and
password advice), warning shapes (credential requests, extra payment with a
refund promise, unilateral agreement shift), paraphrase robustness
(no-diacritic text, the "mk" abbreviation, OCR whitespace noise, line breaks),
multi-screenshot rules (grouped versus independent, duplicates, mixed
readable/unreadable), the public-output sanitizer, and OCR helper units
(amount normalization, layout block mapping, quality gating).

## 10. Measured performance

Measured on the owner's desktop Chrome (headless) against a locally served
production build, through the real scanner UI: 9 end-to-end runs (7 real
screenshots + 2 synthetic controls) completed in 4 to 8 seconds per image
including engine analysis, with the worker reused after the first image.
This is a desktop figure, not a mobile benchmark; no low-end Android device
was available in this environment, and no mobile number is claimed. The main
JS bundle is 493.6 kB (159.5 kB gzip); OCR stays in its lazy chunk.

## 11. Cases prone to false caution

- Dense negotiation threads where amounts change during ordinary haggling
  and change language is explicit: the agreement analysis can fire even when
  both sides agreed verbally outside the screenshot.
- Screenshots quoting a third party's demands without clear recount framing
  can lose the guard context if OCR drops the framing lines.
- Stylized cover text (outlined, curved, low-contrast fonts) OCRs poorly;
  results there trend to insufficient_data rather than a wrong verdict.

## 12. Cases not yet handled well

- The deposit-and-send-back conversation shape (a specified transfer
  content, a promised send-back, a restructured combined total) currently
  resolves to no_detection: from one screenshot it cannot be distinguished
  from a mutually agreed deposit flow, and the project prefers a missed
  caution over an unsupported one. Amounts in this shape are parsed
  (including 3m / 3m3 / 7m9 style values); variants with explicit unilateral
  change language do warn.
- OCR reading order across multi-column profile layouts is approximate;
  segment framing can split a sentence across two layout lines.
- No speaker attribution is attempted in group chats.

## 13. Build result

Production build passes (vite, 7.4 s). TypeScript test suite passes.
Bundle: main JS 493.6 kB / 159.5 kB gzip.

## 14. Commit and deployment

Committed and pushed through the repository's normal GitHub Actions Pages
pipeline (no force push, no published data changed). The commit and live
verification are recorded in the delivery note accompanying this report.

## 15. Future improvements

- Self-host the OCR engine and language data to remove the first-use CDN
  download.
- A labeled evaluation set (with owner-confirmed ground truth) to measure
  precision and recall honestly before any threshold change.
- Reading-order reconstruction using block geometry for two-column layouts.
- Optional on-device benchmark harness for low-end Android timing.

---

## Addendum - recalibration after owner ground truth (2026-12-05)

The first version of this report framed a 0-of-7 result on the real examples
as acceptable caution. The project owner then stated that all seven images
come from real scammer cases he knows, and chose to lower the threshold,
accepting more false positives. Three additions were implemented the same
day (see ADR-007 addendum): deposit-restructure analysis, middleman
role-conflict analysis, and a dense-trading-profile combination (at least
three commerce/authority facets alongside middleman or account-trading
advertising; follower and post counts remain excluded).

Re-running the same seven real images through the production scanner after
the change: **7 of 7 return the caution state** (4-11 seconds per image on
the same desktop headless Chrome). The synthetic credential-request control
still warns. The synthetic reputation-claims profile image now also warns
under the lowered threshold, which is the accepted trade-off the owner
chose; claim-only text fixtures in the unit suite still return no
detection. Automated tests: 123 passing.
