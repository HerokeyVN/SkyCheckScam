# ADR 003 - No Pinia, composable dataset cache, plain CSS tokens
Skill used: Senior Architect, path ~/workspace/custom-skills/senior_architect/SKILL.md (modular monolith, keep components small, avoid premature extraction).
Context: Shared state is essentially one read-only dataset plus language and theme preferences. Pinia would add a dependency and ceremony without a second writer or complex mutations.
Decision: A module-level cached promise in src/infrastructure/repository.ts loads the dataset once and shares it across views. Language and theme live in localStorage and the i18n instance. Styling is hand-written CSS custom properties in src/styles/tokens.css, no utility framework, so the glass tokens stay auditable and the CSS bundle stays small.
Rationale: Fewer dependencies, smaller bundle, and the data flow stays one-directional: repository to view.
Trade-offs: If a future feature needs cross-view mutable state (for example a moderation queue), Pinia should be re-evaluated in a new ADR.
Also decided here: tesseract.js is loaded only through a dynamic import in src/infrastructure/ocr.ts, so OCR code and language data stay out of the initial bundle.
