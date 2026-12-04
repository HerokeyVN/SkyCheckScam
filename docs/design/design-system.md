# Design system - SkyCheckScam v2

## Background rule
The original artwork stays the page background: public/assets/images/bg4.jpg (copied unchanged from the legacy assets/images/bg4.jpg), applied on body with cover, center, no-repeat. On viewports up to 768px the attachment switches from fixed to scroll to avoid mobile repaint jank. A theme tint layer (body::before, --backdrop-tint) sits above the image at low opacity only to stabilize contrast. There is no full-screen blur and no opaque page wash.

## Glass rule
Glass is used only on: the sidebar, the home hero/search panel, the database filter panel, cards in check results, the footer and the mobile bottom navigation. Dense content (detail body, report form, guide text) uses the more opaque --surface so long text stays readable.
Tokens (implemented in src/styles/tokens.css):
- Dark glass background: rgba(15, 19, 28, .38); strong fallback rgba(15, 19, 28, .62).
- Light glass background: rgba(250, 251, 255, .58); strong fallback rgba(250, 251, 255, .78).
- Glass border: rgba(255,255,255,.14) in dark, rgba(20,30,60,.14) in light.
- backdrop-filter: blur(13px) saturate(115%). Browsers without backdrop-filter get the stronger background via an @supports fallback.
- Radius 16px, soft shadow 0 8px 28px rgba(5,8,16,.22).

## Color and contrast
Text tokens were chosen so body text sits on --surface or --glass-bg-strong surfaces rather than directly on bright parts of the artwork: dark theme text #f4f6fb on rgba(17,22,33,.88) surfaces, light theme text #131a29 on rgba(255,255,255,.92) surfaces. Both pairings exceed the WCAG AA 4.5:1 ratio for normal text by a wide margin (both are above 12:1 against their surface colors). Muted text (#c3cad9 dark, #44506a light) is used only for secondary text on the same surfaces and stays above 4.5:1. Focus is a 3px outline in --focus (#f59e0b) with a 2px offset on every interactive element. Note: contrast was verified by token pairing arithmetic, not by screenshot measurement in this environment - see the README verification table.

## Layout
Desktop: 248px sticky glass sidebar, content max-width 1180px, reading pages capped at 860px (--read-max). Mobile (up to 860px): sidebar becomes a drawer toggled by a fixed menu button, and a glass bottom navigation provides Home, Smart Check, Database and Report with touch targets of at least 44px. Database filters collapse to one column under 800px. Cards use an auto-fill grid with a 300px minimum, so 360px wide screens get a single column with no horizontal overflow.

## Motion and preferences
Transitions are limited to the drawer transform (200ms). prefers-reduced-motion removes transitions and animations. prefers-reduced-transparency swaps glass surfaces to the opaque --surface. Theme follows the OS preference on first visit and then the stored choice (localStorage scs-theme). Language persists in localStorage scs-lang.

## Typography and icons
System font stack with Segoe UI and Roboto first (both handle Vietnamese diacritics well), base size 16px, line height 1.5-1.65 for reading pages. No icon font dependency: navigation is text-labelled, which keeps the bundle small and labels unambiguous.

## v3 mobile-first redesign (supersedes the layout and glass sections above)

Structure first, decoration second. The home page no longer wraps everything in one hero panel: heading and intro sit directly on the artwork with a soft text halo (--halo), the search is a single pill surface and the primary focal point, quick actions are tiles (2 columns on mobile, 4 on desktop), stats are one quiet strip, and the legacy disclaimer moved under the recent-reports grid. The database page is heading, a single-row scrollable category chip row, a search row with a filters toggle, then results; status and sort live in a collapsible panel on desktop and a bottom sheet on mobile.

Tokens (src/styles/tokens.css): spacing --sp-1 to --sp-6 (4-32px), type scale --fs-display/h1/h2/body/small/caption with matching line heights, radii 12/16/18px plus pill. Light glass is rgba(255,255,255,.74) with blur(12px) saturate(120%); dark glass is deep navy rgba(13,18,32,.48). Dense content uses near-opaque card interiors (white .94 light, navy .92 dark) so text never relies on the photo for contrast. Accent is a softened sky blue #4668c2 with lavender #8ea6e8 as secondary. Category badges are soft tints (rose for scam, amber for unauthorized linking, violet for account compromise) and the moderation status is a separate neutral dashed-outline badge, so category and verification state can never be confused. No solid red pills.

Navigation: desktop sidebar is 232px with icon plus label links and segmented language/theme controls in a bottom settings section (same localStorage keys scs-lang and scs-theme). Mobile gets a 56px glass top bar with an icon-only menu button, the sidebar becomes a drawer with a scrim, and the bottom navigation has 4 icon plus one-line-label items (navShort keys), safe-area padding, and matching bottom padding on the page shell so it never covers content.

Icons: src/components/Icon.vue is a single inline SVG stroke set (24 viewBox, currentColor, 1.8 stroke width) used by navigation, tiles, card identity rows and actions. No icon font, no emoji, no new dependency.

Cards: ProfileCard uses structured label-plus-value rows with small icons, balanced heights (flex column, action row pinned to the bottom), a quiet evidence link with an external icon, and a text-plus-chevron detail action. Card grids are 1 column, 2 from 700px, 3 from 1200px.

## v3.1 - Hybrid Light Mode refinement

- Artwork moved to a body::before layer so each theme treats it: light mode applies saturate(.78) brightness(1.05) plus a cool wash rgba(232,238,249,.36); dark mode keeps the artwork untreated with its existing deep tint. The image stays recognizable in both.
- Light glass is cool-toned (rgba(238,242,250,.66), blur 13px, saturate 112%) so the sidebar reads as frosted glass, not opaque cream plastic; cards use a cool near-opaque rgba(247,249,253,.95).
- Text-over-artwork halo reduced to one soft veil; contrast now comes from the wash and darker muted text (#43536e), not from stacked glows.
- Cards size to content: no forced equal heights (grid align-items:start, no height:100%, footer follows content). Homepage cards use a preview mode (title clamped to 2 lines, at most 2 identity fields, values clamped to 2 lines); database, check results and detail pages keep full information.

## v3.2 - Mobile visual simplification

- Mobile homepage hierarchy is now: header, short headline, one-sentence description (home.heroSubShort under 900px; the full two-sentence text remains on desktop), the search pill as the single focal point, exactly two compact shortcuts (Browse database, Advanced check), then Recent reports. The four-tile quick grid remains desktop-only.
- Statistics moved out of the hero zone to below the recent grid, as a quiet caption line. Section heading shortened to "Báo cáo gần đây" / "Recent reports".
- Screenshot scanning and reporting stay one tap away via the Check page and the bottom navigation / sidebar; no feature was removed.

## v3.3 - Dark default and soft glass report cards

- Theme resolution is now: saved preference (localStorage scs-theme) first, Dark Mode otherwise. The OS color scheme is no longer consulted. The resolution runs in a blocking inline script in index.html before first paint (no light flash) and is mirrored in main.ts.
- Report cards (ProfileCard and the detail article) carry a .report-card class. In dark mode they use soft glass tokens: --report-card-bg rgba(22,29,47,.74), border rgba(220,230,255,.14), blur 12px saturate 125%, a soft outer shadow plus a 1px inset top highlight. Fallbacks: without backdrop-filter support, and under prefers-reduced-transparency, cards use --report-card-bg-solid rgba(21,28,45,.95). Light mode cards are unchanged.

## v3.4 - Phosphor icon system

- The hand-drawn SVG set was replaced by Phosphor Icons (@phosphor-icons/vue), imported individually per icon so the bundle only carries the 20 icons in use. The Icon.vue wrapper keeps the stable semantic names (home, shield, database, report, guide, appeal, search, filter, user, phone, bank, link, mail, chevron, sun, moon, globe, menu, x, external) so call sites did not change shape; it only gained a weight prop.
- Weight rules: regular for navigation and secondary actions; duotone for primary actions and feature shortcuts (homepage tiles and mobile shortcuts, the search submit icon, the database empty state); fill for the active item in the sidebar and bottom navigation (resolved from the current route in App.vue).
- Sizes standardized: navigation 20px, feature/action icons 20-24px, dense card labels keep their 13-15px contextual sizes. Icon color always inherits currentColor from the design tokens.

## v3.5 - Motion system

- Library: motion-v (Motion for Vue) for spring/layout work only; plain CSS transitions cover hover, focus, press and theme color changes. No other animation dependency.
- Tokens live in src/animations/tokens.ts and are mirrored as CSS variables (--dur-instant .11s, --dur-fast .16s, --dur-normal .21s, --dur-slow .29s, --ease-out cubic-bezier(.22,.61,.21,1)). Springs: spring (420/36) for indicators, springSoft (300/31) for sheets. Distances stay within 4-16px; stagger is 28ms per item capped at 8 items.
- Applied: route changes fade + 6px rise (Vue Transition, out-in); homepage hero blocks enter once in a short staggered sequence; report cards use a one-shot Reveal wrapper (fade + 8px) in the homepage, database and check-result grids; category selection and the bottom navigation use a sliding pill measured from the active item and moved with a CSS transition - deliberately not motion-v layout animations, because layout requires the domMax feature bundle (roughly +56 kB gzip); motion-v is loaded via LazyMotion with the domAnimation feature set only; the database filter panel/sheet and its scrim animate with AnimatePresence (spring rise on mobile, fade-rise panel on desktop); the mobile drawer keeps its CSS slide but gained a fading scrim, Escape-to-close, focus into the drawer on open and focus restore to the menu button on close; search surfaces deepen their shadow and surface color on focus; cards lift 2px on fine pointers and controls scale .98-.99 on press.
- Reduced motion: the app root is wrapped in MotionConfig reduced-motion="user" (motion-v drops transform/layout animation for those users) and the existing CSS media query still zeroes transitions and keyframe animations. Nothing is hidden behind an animation: content is visible even if animation never runs.
- Deliberately not animated: backdrop-filter values, the desktop sidebar (it has no collapse interaction), card text contents, and list reordering on sort (results update immediately with the standard card entrance only).

## v3.6 - Search button and card grid polish

- The homepage search submit is now a circular icon-only button (45px, background #A8B8F0, PhMagnifyingGlass in #25314D at weight bold, localized aria-label, Enter-to-search unchanged). Hover brightens via filter, press scales to .97 over 160ms using the same CSS press system as the other controls; the old text label and its mobile show/hide rules were removed. The search bar itself keeps the dark glass surface in both themes.
- Report card rows are equal height again by request: .cards-grid no longer sets align-items:start, ProfileCard fills its grid cell (height:100%, flex column) and .card-foot uses margin-top:auto so warning/detail links align across a row. Homepage preview clamping is unchanged; no fixed heights and no masonry, so reading and keyboard order stay natural.

## v3.7 - Database information architecture

- New presentation layer src/domain/presentation.ts derives a DisplayProfile from each stored record without mutating it: a stored fbName becomes the primary identity only when it passes conservative checks (no '@', at most 48 chars, no 7+ digit runs, no banking vocabulary). Fallback order: clean fbName, clean realName, masked email, first UID, then a localized "Record {id}" label. Audit basis (482 legacy records): 7 email-names, 32 names over 48 chars, 24 with long digit runs, 91 records with no identifier at all, all 482 legacy_published. Unit tests in tests/presentation.test.ts.
- The database gains a list/card view toggle (persisted in localStorage scs-db-view; default list on desktop, cards on small screens; query, filters, sort and page are untouched by switching). List rows (ProfileRow.vue) show identity, a one-line identifier summary (bank by count only - stored bank parsing is too messy to re-display), category, a compact status chip and actions.
- Verification state is de-duplicated: StatusChip.vue renders legacy_published as a dot + "Legacy data" short label everywhere in lists and cards, with the full explanation once at page level (db.legacyNote); other statuses keep full labels, and the detail page keeps the full status badge plus, when a stored name was rejected, the original name as a data field so nothing is silently discarded.

## v3.8 - Search bar refinement

- The homepage search pill follows the final spec: fixed heights (58px desktop, 55px at or below 600px), dark navy glass in Dark Mode (rgba(22,29,47,.76), border rgba(210,222,255,.10), soft 0 6px 20px shadow), focus-within deepens the surface and border instead of an outline glow.
- The left magnifier icon is gone - the only search icon sits inside the submit button. The input is a real type="search" (native clear button hidden to keep the single-icon rule), flex 1 with min-width 0, 15px/14px type.
- The placeholder is responsive through a matchMedia('(max-width: 600px)') listener that only swaps the placeholder key (home.searchPlaceholderShort: "Facebook, STK, SĐT..." / "Facebook, account, phone..."); the typed query is never touched.
- The submit button is now borderless lavender glass: 45px circle (44px mobile), background rgba(177,188,232,.27), icon #F2F3FF at regular weight, border:none and box-shadow:none, no button-level backdrop-filter (it sits inside a glass container). Hover brightens to .38 on fine pointers, press scales .97, focus-visible keeps a 2px outline (#c7d2fe in dark). Light Mode adapts the disc to rgba(101,126,205,.20) with a navy glyph so it stays visible on the light surface. This supersedes the solid #A8B8F0 disc from v3.6.

## v3.9 - Mobile search button and bottom navigation alignment

- The search submit keeps a 44x44px touch area on the button element itself, but only an inner disc is painted: 40px lavender glass (38px at or below 600px), icon 19px. Hover and press states now target the disc.
- The measured sliding pill under the bottom navigation was removed. It depended on offset measurements taken at route change and could render offset from its icon (seen in QA as an empty misaligned blob). The active bottom-nav item now carries its own accent-soft background across the whole item (icon and label), which is centered by construction, keeps the fill icon weight and accent label color, and needs no measurement code. This is the ChatGPT-style treatment: one soft surface per active destination.
