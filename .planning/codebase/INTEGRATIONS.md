# External Integrations

**Analysis Date:** 2026-12-23

## APIs & External Services

**None detected.**
- No HTTP client library (`fetch`, `axios`, etc.) is called anywhere in `src/`.
- No external API URLs or SDK imports exist in `src/` or `index.html`.
- The search form in `src/assets/components/header.tsx` (`SearchBar`, approx. lines 339-437) has an `onSubmit` handler that only calls `event.preventDefault()` — it performs no network request.
- No analytics, maps, auth, or third-party scripts loaded in `index.html`.

## Data Storage

**Databases:**
- None. No database client, ORM, or connection string anywhere in the repo.

**File Storage:**
- Local/bundled static assets only: `src/assets/components/santaremLogo.png`, `public/favicon.svg`, `public/icons.svg`.

**Caching:**
- None. UI preferences (dark mode, high contrast, font size) are held only in React component state in `src/assets/components/header.tsx` and applied to `document.documentElement` (`data-theme`, `data-contrast`, `style.fontSize`) without `localStorage`/`sessionStorage` persistence.

## Authentication & Identity

**Auth Provider:**
- None. No login, session, token, or user identity handling.

## Monitoring & Observability

**Error Tracking:**
- None.

**Logs:**
- No logging library or explicit logging calls detected.

## CI/CD & Deployment

**Hosting:**
- Not configured in repo (no Vercel/Netlify/Docker config files). Output is static Vite build in `dist/`.

**CI Pipeline:**
- None detected (no `.github/workflows/`, no CI config).

## Environment Configuration

**Required env vars:**
- None. No `.env*` files and no `import.meta.env` references.

**Secrets location:**
- Not applicable (no secrets or credentials files present).

## Webhooks & Callbacks

**Incoming:**
- None.

**Outgoing:**
- None.

## Planned/Scaffolded Integration Points

- `src/backend/` directory exists but is empty — suggests a backend integration layer is planned but not yet implemented.
- `src/assets/components/Body.tsx` exists but is empty (0 bytes).
- In-page navigation targets are placeholder anchors (`href="#prefeitura"`, `#camara`, `#gastos`, `#transparencia`, `#dados-abertos`, `#legislacao`, `#sobre`, `#mapa-do-site`, `#acessibilidade`) in `src/assets/components/header.tsx`; no external destinations.

---

*Integration audit: 2026-12-23*
