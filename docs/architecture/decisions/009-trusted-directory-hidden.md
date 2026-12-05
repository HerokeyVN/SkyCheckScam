# ADR-009: Trusted directory hidden; exact-identifier surfacing only

Date: 2026-12-05
Status: accepted

## Context

The Trusted Directory listed 33 community-recommended people on a public
page, a homepage section and the main navigation. The records carry no
verification metadata (no source, no review date), so the listing acted
as an endorsement the project never actually performed. On 2026-12-05
community members reported that three listed people (records LG4, LG7,
LG31) were involved in illicit top-up sales, refund obstruction and an
account-taking incident; the reports are unverified, but they demonstrate
the structural risk exactly: anyone is trusted until they scam, and a
warning site cannot underwrite that. The owner decided to remove the
three named records and hide the directory.

## Decision

- Records LG4, LG7 and LG31 are removed from `public/data/legit.json`
  (33 -> 30 records).
- All browsing surfaces are removed: the `/trusted` page (route now
  redirects to home), the homepage section, the navigation item and the
  homepage trusted counter.
- Trusted entries now surface ONLY on an exact identifier lookup in the
  shared Facebook workflow (homepage search and the Check tool): an exact
  numeric UID match, or an exact stored-username match (case-insensitive,
  never partial, never by display name). The lookup still loads the
  dataset client-side; nothing about the remaining records is browsable.
- The entry presentation itself is unchanged: community-recommended
  wording, no "verified" label.

## Consequences

- A person can still be confirmed as community-listed when a counterparty
  checks their exact UID or username before a trade, which was the
  directory's legitimate use; casual browsing and endorsement-by-listing
  are gone.
- If the owner later supplies real verification metadata, the browsing
  surfaces can be restored from git history as a separate decision.
