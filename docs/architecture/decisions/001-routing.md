# ADR 001 - Hash routing for static hosting
Skill used: Senior Architect, path ~/workspace/custom-skills/senior_architect/SKILL.md (decision workflow: document context, options, decision, trade-offs).
Context: The site deploys as static files on GitHub Pages with the custom domain skycheckscam.com. There is no server rewrite rule under project control, so a direct load or refresh of a history-mode path such as /database can return the Pages 404 page.
Options: (a) history routing plus a 404.html SPA fallback copy, (b) hash routing, (c) prerendering every route.
Decision: Hash routing with vue-router createWebHashHistory. URLs look like https://skycheckscam.com/#/database and https://skycheckscam.com/#/report/SCS123.
Rationale: Every route is served from the single index.html with zero hosting configuration, refresh and deep links always work, and there is no fallback file to keep in sync. For a few hundred records the SEO cost of hash URLs is acceptable and is documented honestly in the README.
Trade-offs: URLs are less pretty and per-route server-side SEO metadata is not possible. Revisit if the project moves to a host with verified rewrite support.
