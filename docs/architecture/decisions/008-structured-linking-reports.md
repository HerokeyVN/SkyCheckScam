# ADR-008: Structured multi-provider linking reports

Date: 2026-12-05
Status: accepted

## Context

The Unauthorized Linking category of the Smart Report Wizard described a
single link with free-text fields (original provider, linked provider, one
authorization flag). Real Sky accounts combine several of the nine login
providers Thatgamecompany supports (Google, Game Center, Apple ID,
Facebook, Nintendo, PlayStation Network, Steam, Huawei ID, Twitch -
verified against the official help article; availability varies by
device). One flat description cannot capture which links exist, who
controls each, and which were authorized.

## Decision

- A dedicated domain module (`src/domain/linking.ts`) owns the provider
  catalogue, the entry/incident types, selection helpers, validation, the
  moderator serialization and the OCR provider-name detection. Adding a
  provider is a catalogue change, not a component change.
- The draft keeps structured entries end to end. Deselecting a provider
  preserves its filled entry (never serialized) so re-selecting restores
  it instead of deleting user data.
- Every judgement field defaults to "unknown". Control by another person
  never implies "unauthorized"; the reporter declares authorization per
  link, and the controller question only appears for linked or
  previously-linked entries.
- Google Forms has no repeatable group, so the adapter sends one
  serialized Vietnamese block to a dedicated paragraph question
  ("Thông tin các liên kết tài khoản Sky"). Until that question exists on
  the live form, the same block rides inside the details field - the
  routing is one constant in the adapter, and no data is lost either way.
- OCR assistance is suggestion-only: provider names detected in a
  screenshot are offered as chips the user must confirm; link status,
  control and authorization are never inferred from an image.
- Identifiers are optional, provider-specific (never a shared "email"
  prompt), and a soft warning - not a block - appears at review when an
  identifier or note looks like a credential.

## Consequences

- The old free-text linking fields remain in the draft type and are still
  honoured by the details block if present, but the wizard no longer asks
  them for the linking category; account-level facts (can still log in,
  support contacted) are still asked and serialized as before.
- Scam, takeover and other categories are untouched.
- Historical form responses are unaffected: one question is appended to
  the form; nothing existing is renamed, reordered or removed.
