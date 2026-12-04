# ADR 005 - Localization with vue-i18n, Vietnamese default
Skill used: Senior Architect, path ~/workspace/custom-skills/senior_architect/SKILL.md.
Context: The legacy site ships js/translations.js with Vietnamese and English strings applied through data-lang-key attributes and element.innerHTML, which is both fragile and an injection risk for translated strings containing markup.
Decision: vue-i18n in Composition mode, locale files src/locales/vi.ts and src/locales/en.ts, Vietnamese as the default (matching the legacy ?lang=vi canonical), English as fallback, choice persisted in localStorage under scs-lang and restored on load. All rendering goes through Vue text interpolation, never v-html.
Trade-offs: Legacy translation keys were not copied one-to-one; strings were rewritten per view. A few long guide passages are currently English-only body text inside the guide view with Vietnamese UI chrome - recorded as remaining work in the README.
