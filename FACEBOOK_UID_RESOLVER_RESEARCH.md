# Facebook Username to UID Resolver - Technical Research Report

Date: 2026-12-04. Project: SkyCheckScam (Vue 3 + TypeScript, client-only).
Method: repository audit, the provider's public web pages as a normal visitor,
and public web search. No access controls were bypassed, no undocumented
endpoint was called, and no Facebook account data was enumerated.

## 1. Executive summary

There is currently **no authorized, documented, browser-compatible API** that
lets a static client-only website resolve an arbitrary Facebook username to
its numeric UID. TraoDoiSub's ID tool is a free consumer web page, not a
developer platform: it publishes no API documentation, no API keys, no CORS
support and no terms permitting third-party integration. Meta's official APIs
do not offer username-to-global-UID resolution for arbitrary profiles either.

Decision: **Option C with local improvements** - keep local parsing and
username search (both already work), add the missing "searched by username"
disclosure, and offer a clearly labelled external link that the user opens
voluntarily. Automatic third-party resolution is **not** implemented.

## 2. Existing SkyCheckScam implementation

- `src/domain/facebook.ts` - `parseFacebookUrl()` classifies input as
  `numeric-id`, `username`, `share` or `unknown`. It already extracts the UID
  locally from `profile.php?id=<digits>` URLs, accepts bare numeric IDs and
  bare usernames, and normalizes `www.`, `m.` and `mbasic.` hosts for
  `facebook.com` and `fb.com`. Reserved paths (groups, watch, share, ...)
  never produce a fake identifier.
- `src/domain/search.ts` - `searchProfiles()` matches a normalized term
  against every stored identifier. Published records store identifiers in
  `fbUID[]`, which in the migrated dataset contains **both** numeric UIDs and
  username strings, so a username search already finds records that were
  published under that username.
- The Smart Checker Facebook tab parses the pasted link and searches with the
  extracted value. Nothing is transmitted anywhere; there is no backend.

Gap found during the audit: `fb.me` links were rejected as unknown. Fixed
locally (host whitelist) with tests - see section 11.

## 3. TraoDoiSub capability findings (id.traodoisub.com)

Confirmed from the tool's own public page (visited 2026-12-04):

- It is a free web form: paste a Facebook link, press the button, get an ID.
  No registration or login is required.
- The page advertises support for profile, group, fanpage, post, video,
  photo and share links, and claims results in under a second.
- The FAQ claims unlimited free use and claims links are not stored or
  logged. These are the provider's own marketing statements; they were not
  independently verified.
- The page is a JavaScript application served behind Cloudflare. The HTML
  delivered to a normal visitor contains no form action, no documented
  endpoint and no integration instructions.

Not tested: submitting real profile URLs through the form (not needed to
answer the integration question, and bulk/automated probing was out of
scope). Private or restricted profiles are stated by third-party guides to
be unresolvable by such tools.

## 4. Official API availability

- **TraoDoiSub ID tool: none found.** No developer documentation, API key
  program, embed guide or integration terms are published for the ID tool.
  Web searches (English and Vietnamese) surface only the consumer web tool
  and unrelated tooling for the separate TraoDoiSub exchange platform, whose
  automation requires a user account and credentials for like/follow
  exchange jobs - it is not a public UID resolver API and its credentials
  could never be embedded in a frontend.
- **Meta Graph API: not suitable.** Resolving arbitrary public usernames to
  global numeric IDs is not an offered capability. Graph API user lookups
  require access tokens and, for app users, return app-scoped IDs, which are
  explicitly not the global profile UID and cannot be matched against this
  site's published records. There is no supported "username in, global UID
  out" endpoint for third-party profiles.

## 5. Browser / CORS feasibility

- The tool's HTML response carries no `Access-Control-Allow-Origin` header
  and no documented API exists to check CORS against. Browser integration
  would therefore have to guess and call an **undocumented internal
  endpoint** of the web form.
- Doing so is rejected: it is not authorized by any published terms, it can
  break or be blocked (Cloudflare bot protection) at any time, and it would
  silently transmit users' pasted Facebook URLs to a third party.

## 6. Authentication requirements

- Web form: none (per the provider).
- Any programmatic route: undocumented; the separate exchange platform
  requires account credentials. No frontend-safe credential model exists -
  any API key shipped in a static site is public by definition.

## 7. Terms and authorization findings

No terms permitting embedding, reselling or programmatic reuse of the ID
tool were found on the tool page. Absence of a prohibition is not
authorization. The only clearly permitted interaction is a human using the
web form - which is exactly what the implemented external link supports.

## 8. Alternative approaches

- **A. Local URL parsing** - already implemented; covers `profile.php?id=`,
  bare IDs, username URLs, mobile hosts. Extended to `fb.me` in this change.
- **B. Existing identity database** - already effective: records store
  usernames alongside numeric UIDs, and search matches either form. No new
  mapping is published automatically, so provenance stays exactly as
  moderated.
- **C. Official Meta APIs** - not viable for global UID resolution (above).
- **D. Authorized third-party resolver** - none identified that is
  documented, reputable and browser-compatible.
- **E. Manual fallback** - implemented: search by username with an explicit
  disclosure, plus a voluntary external lookup link (no data is sent by the
  app; the user pastes the link on the third-party site themselves).

## 9. Privacy and reliability risks

- Auto-sending pasted profile URLs to a third party would disclose who a
  user is investigating, to a provider whose no-logging claim is unverified.
- A scraper-backed resolver can return stale, wrong or rate-limited results
  with no SLA; presenting such a UID as verified would risk false identity
  conclusions, which this project explicitly avoids.
- Depending on an undocumented endpoint makes a safety feature fragile in
  exactly the moments users rely on it.

## 10. Feasibility matrix (verified findings)

| Criterion | Local Parser | Internal Mapping (dataset) | External Provider (TraoDoiSub) |
|---|---|---|---|
| Supports username URLs | Parses them; cannot derive a UID | Yes - records store usernames | Advertised on the web form |
| Supports numeric-ID URLs | Yes, fully local | Yes | Advertised |
| Works client-side | Yes | Yes | No documented browser API |
| Requires API key | No | No | None published (web form only) |
| Supports CORS | Not applicable | Not applicable | Unconfirmed; no ACAO on the site, no API docs |
| Requires backend | No | No | Would require one to hide keys / proxy - not allowed by project constraints |
| Reliability | Deterministic | As published and moderated | Unverified claims, no SLA, Cloudflare-protected |
| Privacy impact | None | None | Would transmit user-pasted URLs to a third party |
| Terms permit integration | Yes (own code) | Yes (own data) | No published permission found |

## 11. Recommended architecture and implementation decision

Keep the existing pipeline: URL normalizer -> local numeric extractor ->
dataset search (UID or username) -> results with provenance. Add:

1. `fb.me` host support in the parser (done, with tests).
2. When a lookup was performed by username, the UI now states verbatim:
   "Chưa xác định được Facebook UID. Đã tra cứu bằng username." and offers
   the external tool as a plain outbound link (no prefilled data, opens in
   a new tab, labelled as third-party).
3. No resolver module was created, because there is no authorized provider
   to put behind it. If a documented, CORS-enabled, terms-permitted
   resolver appears, the suggested `ResolutionResult` interface from the
   brief can be adopted behind the Facebook tab without touching search.

## 12. Tests performed

- Existing parser tests plus new cases: `fb.me` username link,
  `profile.php?id=` with extra query parameters and a fragment, username
  URL with a tracking query string. Full suite: see the implementation
  report (all tests pass; production build passes).
- Provider research was read-only: the public tool page, its FAQ, response
  headers, and documentation searches in English and Vietnamese.

## 13. Unresolved questions

- Whether TraoDoiSub would grant written permission and a documented
  endpoint for integration if asked directly - not solicited during this
  research.
- Whether the provider's no-logging claim is accurate - unverifiable from
  outside, and a further reason not to transmit user input automatically.
- Long-term stability of any scraper-based resolver under Facebook's
  ongoing anti-scraping changes.
