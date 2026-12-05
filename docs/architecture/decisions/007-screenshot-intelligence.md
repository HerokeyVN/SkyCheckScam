# ADR 007 - Screenshot intelligence: layout-aware OCR, segment context, claim-aware aggregation

Status: accepted (2026-12-05).

## Context

ADR-006 shipped a working scanner, but real-world screenshots provided by the
project owner (Facebook profiles with cover text and self-promotion, Messenger
negotiations, one payment-content conversation) exposed four limits: the OCR
wrapper created and terminated a worker per image and returned bare text with
no layout or confidence; guards were evaluated per sentence with no message
framing; reputation self-claims (group admin, middleman service, years of
trading, external guarantees) could combine with each other toward a warning;
and multi-screenshot grouping was the default instead of an explicit user
choice.

## Decisions

- One tesseract worker is created lazily and reused across images and runs;
  jobs are serialized through a promise queue. Cancellation terminates the
  worker; the scanner terminates it on unmount.
- OCR returns layout blocks (line text, confidence, bounding box, image
  index) alongside the plain text. A selective enhancement pass (upscale,
  grayscale, contrast; never binarization, to protect Vietnamese diacritics)
  runs only when the first pass is low-yield, and the better result wins.
- Detection evaluates message-like segments (OCR layout lines when present,
  otherwise text lines) and applies the segment's context framing to all of
  its sentences. New guards: information-seeking questions and mutual-consent
  framing. Consent framing downgrades strong payment-description rules to a
  weak agreement-change note. A benign-password guard keeps post-purchase
  password-change advice from reading as a credential request.
- Aggregation separates claim categories (authority, reputation, external
  guarantee, service offers, impersonation claims) from transactional ones.
  Claims never warn on their own, in any number; a weak-only warning needs at
  least two distinct categories including a transactional one.
- A conversation-level agreement analysis compares normalized money amounts
  (including gaming slang such as 3m, 3m3, 7m9) with explicit change language
  and a payment demand. It runs per image and, only in grouped mode, across
  the grouped set.
- Grouping defaults to off. Screenshots are independent unless the user ticks
  the same-situation confirmation.
- The public result remains exactly one field, the three-state status. The
  internal detections stay inside the engine and its unit tests.

## Consequences

- Self-promotion profiles (the A-group shapes) cannot produce a warning by
  themselves, which matches the product rule that advertising a middleman or
  admin role is not evidence.
- The B2-shaped deposit conversation (specified transfer content, a promised
  send-back, a restructured total) currently resolves to no_detection: from a
  single screenshot it is indistinguishable from a mutually agreed deposit
  flow, and the project prefers a missed caution over an unsupported one.
  Its amounts are parsed, and variants carrying explicit change language do
  warn (covered by unit tests).
- OCR stays tesseract.js 5.1.1 (vie + eng, OEM 1). The engine and language
  data are fetched from the tesseract CDN on first use; image content and
  OCR text never leave the device. Self-hosting the OCR assets remains a
  future option.
