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

## Addendum - owner recalibration (2026-12-05, later the same day)

After reviewing the first live evaluation, the project owner supplied the
ground truth the brief had withheld: all seven example images came from
real scammer cases he knows. Against that ground truth the first calibration
scored 0 of 7, which the owner judged useless in practice. He explicitly
chose to lower the profile threshold, accepting more false positives. Three
additions followed, all behaviour- or combination-based, none identity-based:

1. Deposit restructure: a payment demand plus a promise to send money back
   with an amount attached plus at least two distinct amounts warns as an
   agreement change. Consent framing still downgrades it.
2. Middleman role conflict: a speaker who sells something and claims the
   middleman role for the same deal warns; pointing the buyer to a different
   middleman cancels it.
3. Dense trading profile: a profile combining middleman or account-trading
   advertising with at least three distinct commerce/authority facets
   (reputation insistence, group authority, external commerce links, extra
   services such as instalments or currency exchange) warns. Follower and
   post counts remain excluded by design: they say nothing about honesty
   and would punish new legitimate traders.

Re-evaluation on the same seven real images through the production scanner:
7 of 7 now return the caution state (previously 0 of 7). The accepted cost:
busy legitimate trading profiles with the same dense advertising surface
will also draw a caution. The caution wording stays non-accusatory, and the
claim-only fixtures in the unit suite (reputation claims without the
commerce combination) still return no detection.
