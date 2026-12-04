# ADR 006 - Screenshot scanner: local OCR + conservative rule engine, three-state public result

Status: accepted (2026-12-04).

## Context

The Smart Check page already had single-image OCR with candidate extraction.
The new requirement is a multi-screenshot pattern analysis that must never
accuse a person, never reveal why a warning fired, and never send screenshot
content off the device.

## Decisions

- Reuse the existing lazy tesseract wrapper (eng+vie) and candidate
  extraction; the wrapper now terminates its worker after each image so
  multi-image runs do not accumulate WASM workers.
- Detection lives in src/features/scanner/detection as pure TypeScript with
  no Vue imports: normalize (Vietnamese folding) -> context guards (negation,
  warnings, third-person reports, victim recounts) -> rule families ->
  conservative aggregation. Rules match inside one folded sentence only.
- Strength model: strong families (credential requests, account handover,
  foreign login-provider linking, payment-description concealment) warn on a
  single unguarded match. Weak families (authority claims, middleman claims,
  guarantee claims, pressure, pay-first IAP or heart terms) warn only when at
  least two distinct categories appear. A lone admin biography is therefore
  never a warning.
- Aggregation deduplicates identical OCR text. When the user says the
  screenshots are unrelated, signals never combine across images.
- Insufficient data (too little readable text) is a distinct state and is
  never presented as safety.
- The public result type is exactly { status }. Rule ids, categories and
  matched text stay inside the engine call and are never rendered, logged or
  stored. Client-side code is inspectable by design; the rule hides
  mechanisms from the UI, it does not claim secrecy.
- Database cross-reference reuses searchProfiles on extracted candidates and
  is presented as a separate lookup, not as part of the pattern verdict.
- Screenshots are validated by magic bytes (PNG/JPEG/WebP), capped at 6
  files and 10 MB, held only in component memory, and their object URLs are
  revoked on remove, clear and unmount. Nothing is persisted.
- Honest limitation: the detector is heuristic and not statistically
  validated; no labeled dataset exists yet, so no accuracy is claimed.
