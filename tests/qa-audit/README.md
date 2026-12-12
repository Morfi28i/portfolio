# QA audit suite

Read-only end-to-end audit (functional, forms, security/XSS, responsive ×10 viewports, axe-core WCAG 2.2 AA,
keyboard, i18n/RTL, performance under slow 4G + 4× CPU, resilience, SEO/links, data round-trips).
The findings and fix plan live in `QA_REPORT.md` at the project root.

## Run

```bash
# one-time: axe-core + lighthouse in a throwaway folder (not in the repo)
mkdir -p /tmp/qa-tools && cd /tmp/qa-tools && npm init -y && npm i axe-core@4 lighthouse@12
# then, from the project root, with the local server running
QA_TOOLS=/tmp/qa-tools node tests/qa-audit/<physics|portfolio>.mjs [baseURL]
```

- Playwright is loaded from `$PW` (default: the khaam-motion toolkit copy). Chromium only.
- Results: `tests/qa-audit/results-*/results.json` + `screenshots/` (git-ignored).
- Exit code 1 when any check fails. Checks that cannot be verified are marked `unverified`, never `ok`.
- The portfolio suite traps `window.open`, so the contact form never really opens WhatsApp.
