<p align="center"><img src=".github/readme/banner.jpg" alt="Morfi Portfolio — A cinematic portfolio for a motion designer, video editor and web developer: reel, web work, services and contact, in three languages." width="100%"></p>

<p align="center">
  <a href="https://morfi28i.github.io/portfolio"><img src="https://img.shields.io/badge/Live-morfi28i.github.io/portfolio-e0a13a?style=for-the-badge" alt="Live: morfi28i.github.io/portfolio"></a>
  <img src="https://img.shields.io/badge/HTML5-static-E34F26?style=for-the-badge&logo=html5&logoColor=white" alt="HTML5: static">
  <img src="https://img.shields.io/badge/JavaScript-vanilla-F7DF1E?style=for-the-badge&logo=javascript&logoColor=white" alt="JavaScript: vanilla">
  <img src="https://img.shields.io/badge/i18n-EN_%C2%B7_AR_%C2%B7_ES-444444?style=for-the-badge" alt="i18n: EN · AR · ES">
  <a href="https://morfi28i.github.io/portfolio/"><img src="https://img.shields.io/badge/Designed_by-Morfi-111111?style=for-the-badge" alt="Designed by: Morfi"></a>
</p>

## Overview

The personal portfolio of **Morfi**, a motion designer, video editor and web developer. The site is built like an
edit suite: a timecode runs in the hero, the reel plays like footage on a timeline, and every section cuts in with motion.
It speaks English, Arabic (full RTL) and Spanish, and it stays fast with no framework and no build step.

## Features

- **Reel**: vertical and wide clips that play in a cinematic player, grouped by type (brand film, commercial, motion graphics, events).
- **Web work**: live case cards for Capital Science, Salt Analysis Bench, Nazamli and Physics Lab Studio.
- **Three languages**: English, العربية and Español, switched instantly, with right-to-left layout for Arabic.
- **Motion everywhere**: REC timecode, film-frame corners, scroll reveals, a colour-grade toy and a scroll ruler that maps the page.
- **Services and contact**: nine services, a validated contact form that cannot send twice, and direct social links.
- **Accessible and fast**: 44px touch targets on phones, reduced-motion support, WebP images, non-blocking fonts, SEO tags and JSON-LD.

## Screenshots

<table>
  <tr><th>Desktop</th><th>Phone</th></tr>
  <tr>
    <td><img src=".github/readme/desktop.jpg" alt="Desktop view" width="620"></td>
    <td><img src=".github/readme/mobile.jpg" alt="Phone view" width="220"></td>
  </tr>
</table>

## Built with

- HTML, CSS and vanilla JavaScript; no framework, no build step
- `i18n.js` holds every string in three languages
- GitHub Pages for hosting
- Playwright + axe-core + Lighthouse for the QA audit in `tests/qa-audit/`

## Run it locally

```bash
python3 -m http.server 5318
```
Open http://localhost:5318. To run the QA audit, see [`tests/qa-audit/README.md`](tests/qa-audit/README.md); the last report is in [`QA_REPORT.md`](QA_REPORT.md).

## Project structure

```
index.html        page structure and content
styles.css        all styling and motion
main.js           interactions: player, language switch, form, scroll effects
i18n.js           English / Arabic / Spanish strings
assets/           images (WebP + fallbacks), clips, icons
tests/qa-audit/   automated QA audit (accessibility, performance, links, SEO)
```

---

## About the developer

**Morfi** is a motion designer and video editor (3 years) and a web developer (1 year) from Egypt,
bringing an editor's sense of rhythm to the web: every Morfi site moves, with scroll reveals,
micro-interactions and a hero that feels alive.

[Portfolio](https://morfi28i.github.io/portfolio/) · [Instagram](https://instagram.com/morfi.28i) · [YouTube](https://youtube.com/@Morfi.28) · [GitHub](https://github.com/Morfi28i)

<p align="center"><sub>Designed &amp; developed by <a href="https://morfi28i.github.io/portfolio/">Morfi</a></sub></p>
