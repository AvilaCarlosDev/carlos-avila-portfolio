# Avilacarlosdev · portfolio

**English** · [Español](README.md)

[![CI](https://github.com/AvilaCarlosDev/carlos-avila-portfolio/actions/workflows/ci.yml/badge.svg)](https://github.com/AvilaCarlosDev/carlos-avila-portfolio/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

Portfolio of **Carlos Avila** (developer: websites and apps for businesses, with React, Node, Supabase and AI). A short site with four blocks: who I am, projects, my downloadable CV and a contact form that only accepts real emails.

**Site:** <https://avilacarlosdev.com> · **CV:** [Spanish](public/Carlos-Avila-CV-ES.pdf) · [English](public/Carlos-Avila-CV-EN.pdf)

## Features

- **Truly bilingual:** two static pages, `/` (Spanish) and `/en/` (English), with an ES/EN button. It works without JavaScript and each language is indexed separately (`hreflang`).
- **Fast:** Astro generates static HTML with no framework JavaScript; images are optimized to WebP and fonts are self-hosted.
- **Complete SEO:** per-language title and description, canonical URL, Open Graph and Twitter, JSON-LD structured data (`Person` and `WebSite`), `sitemap.xml`, `robots.txt`, `manifest.webmanifest` and a 404 page.
- **Accessible:** skip link, a single `h1`, alt text on every image, labeled form, visible focus and `prefers-reduced-motion` support.
- **Private and secure:** no cookies or analytics; security headers and a strict CSP (`vercel.json`); privacy policy in both languages; `security.txt`.
- **A form that filters fake emails:** it validates the format, rejects disposable domains and checks via DNS that the domain receives mail (MX record).

## Tech

Astro 7 · plain CSS · Fontsource (Instrument Serif, Inter, JetBrains Mono) · Vitest · ESLint · GitHub Actions · Vercel

## Getting started

Requirements: Node.js 22 or later.

```bash
npm ci          # install dependencies
cp .env.example .env   # and fill in PUBLIC_WEB3FORMS_KEY
npm run dev     # dev server at http://localhost:4321
npm run lint    # code review
npm run build   # generates dist/
npm test        # tests (needs dist/: run build first)
npm run preview # serve dist/ locally
```

### Environment variables

| Variable | Purpose |
| --- | --- |
| `PUBLIC_WEB3FORMS_KEY` | Access key for [Web3Forms](https://web3forms.com). It is public by design: it travels in the browser. Keep it in `.env` (git-ignored) and in the Vercel dashboard. |

## Structure

```text
src/
  i18n/          es.json and en.json: all site text, with the same structure
  components/    Header, Hero, Quien, Proyectos, Curriculum, Contacto, Footer, Legal,
                 Consentimiento, Enlaces, Inicio and Pagina
  layouts/       Base.astro: SEO, hreflang, Open Graph, JSON-LD
  pages/         index (ES), en/index, privacidad, en/privacy, web-para-negocios,
                 en/websites-for-business, casos/forja, en/case-studies/forja,
                 links, en/links and 404
  data/          verificadas.json: figures measured in each repository, with their command
  scripts/       contacto.js (validation and submission), consentimiento.js (analytics
                 notice), conversiones.js (contact events) and videos.js (plays the
                 polaris clip only when visible)
  assets/        images that Astro optimizes
public/          CV PDFs, favicons, og.jpg, robots, sitemap, manifest, security.txt
tests/           tests for content, the form, the figures and the built HTML
docs/            design spec and decisions
```

## Tests

`npm test` runs 214 tests in seven groups (213 pass; the check that Chrome is available only runs in CI when the browser is missing):

- **`i18n.test.js`:** Spanish and English have exactly the same structure, no empty strings, and the figures match.
- **`consentimiento.test.js`:** the analytics notice with `PUBLIC_GA_ID`: accept, reject, remember the answer and keep working if storage fails.
- **`contacto.test.js`:** email validation (format, disposable domains, MX record) and `FormData` submission.
- **`conversiones.test.js`:** which links count as a contact (WhatsApp, email, CV) and the Google Analytics event only when analytics was accepted.
- **`cifras.test.js`:** every number in "Projects" matches `src/data/verificadas.json`, and no old figure is left, and the PDF CV uses the same figures (if `pdftotext` is installed).
- **`layout.test.js`:** in a real Chrome, on the built site: no horizontal overflow, no broken images and fonts loaded, at mobile (390 px), tablet (820 px) and desktop (1440 px), for the eight indexable pages. It needs Chrome or Chromium (`CHROME_PATH` if it is not in the usual location); required in CI.
- **`sitio.test.js`:** on the built HTML, per page: language, title and description, canonical, reciprocal `hreflang`, Open Graph, a single `h1`, JSON-LD, images with `alt` and local, internal links that exist, footer with copyright; and site-wide: `robots.txt`, `sitemap.xml`, manifest, `security.txt`, unindexed 404, a 1200×630 `og.jpg` and security headers.

## Verified figures

No number is published without measuring it. `src/data/verificadas.json` stores, for each project, the figure, its breakdown and the **command** used to obtain it in a clean clone of the repository (tests, coverage, APIs, demos and skills). If a project changes, it is measured again and the file is updated; `cifras.test.js` fails if the site says something else.

## Continuous integration

`.github/workflows/ci.yml` runs lint, build, tests and a dependency audit on every push to `main` and on every pull request.

## Deployment

The site is deployed on Vercel. Security headers live in `vercel.json`.

## Documentation

- [Design spec](docs/superpowers/specs/2026-09-19-portafolio-astro-design.md)
- [Architecture and decisions](docs/ARQUITECTURA.md)
- [Contributing](CONTRIBUTING.md) · [Security](SECURITY.md) · [Code of conduct](CODE_OF_CONDUCT.md) · [Changelog](CHANGELOG.md)

## License

Code under the [MIT](LICENSE) license. The text, portrait, pixel-art characters and the `<CA/>` signature belong to Carlos Avila and are not to be reused without permission.
