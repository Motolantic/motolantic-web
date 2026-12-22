<!-- Motolantic repository overview -->

<div align="center">

# MOTOLANTIC

### Global Parts. Local Confidence.

**Automotive parts discovery and sourcing, shaped by real workshop experience.**

[![Project Status](https://img.shields.io/badge/PROJECT-PROTOTYPE-FF6B35?style=for-the-badge)](#current-implementation)
[![Next.js](https://img.shields.io/badge/Next.js-14.2-111111?style=for-the-badge&logo=nextdotjs)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-18-149ECA?style=for-the-badge&logo=react)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript)](https://www.typescriptlang.org/)
[![Cloudflare Workers](https://img.shields.io/badge/Cloudflare-Workers-F38020?style=for-the-badge&logo=cloudflare)](https://developers.cloudflare.com/workers/)

[Website](https://www.motolantic.site) · [Repository](https://github.com/Motolantic/motolantic-web)

</div>

---

## About Motolantic

Motolantic is an Indonesia-focused automotive technology initiative exploring a better way for workshops and vehicle owners to identify, verify, and source automotive parts, including components that can be difficult to find locally.

The idea is grounded in practical workshop knowledge and supported by digital tools. The long-term direction is to connect vehicle-part identification, fitment verification, supplier discovery, transparent cost estimates, and order coordination in one platform.

> **Workshop expertise. Global reach.**  
> A rare part should not mean a dead end.

## What This Prototype Explores

| Capability | What it demonstrates |
| --- | --- |
| **Part discovery** | Search flows starting from a part number, component evidence, or vehicle details. |
| **Fitment confidence** | Evidence-based fitment labels that distinguish confirmed information from assumptions. |
| **Cost estimation** | Deterministic cost calculations using explicit input values rather than AI-generated totals. |
| **Role-based workspaces** | Early interface concepts for customers, operations staff, technicians, and the owner. |
| **Operational governance** | A demonstration of permission rules and AI-agent boundaries. |

### Fitment labels

Motolantic's product concept avoids invented compatibility scores. It uses three plain-language states:

- **Confirmed by evidence**
- **Potential match — further verification required**
- **Unable to determine**

A visual resemblance or an incomplete catalog entry must never be presented as proof that a part fits.

## Operating Principles

<div align="center">

| 🔎 Evidence first | 🧮 Deterministic costs | 🛡️ Human accountability |
| --- | --- | --- |
| Separate verified facts from assumptions. | The application code performs calculations. | AI may assist, but approval-sensitive actions remain under human control. |

</div>

The guiding rule is:

**AI recommends. Code calculates. Records keep the history.**

## Current Implementation

This repository currently contains an early **static web prototype**, not a fully operational ordering platform.

- The interface is built with Next.js and exported as static files.
- Demonstration offers, prices, availability notes, and delivery timelines come from local sample data.
- The governance endpoint is generated as a static response during the build.
- The deterministic calculation and permission-checking utilities are application logic demonstrations. They are **not, by themselves, a production authentication or authorization system**.
- Customer account registration, email/password sign-in, email confirmation, password recovery, profile updates, and sign-out are integrated with Supabase Auth. The Supabase project is configured separately and is not included in this repository.
- No live supplier inventory, payment processing, or customer order database is configured in this repository. Account authentication does not grant staff or administrative permissions; the role selector remains a UI demonstration only.

**Important:** Sample prices, stock states, fitment notes, and delivery estimates must not be treated as live commercial information.

## Technology

| Layer | Current technology |
| --- | --- |
| Framework | Next.js 14 |
| UI | React 18 |
| Language | TypeScript |
| Styling | Tailwind CSS |
| Icons | Lucide React |
| Motion | GSAP 3 + ScrollTrigger + @gsap/react |
| Static hosting target | Cloudflare Workers Static Assets |
| Performance telemetry | No client-side analytics SDK is currently bundled |

## Motion System

The home page uses GSAP for restrained entrance, scroll-reveal, and staggered card animations. Motion is progressively enhanced: content remains readable without JavaScript, and animations are disabled when the visitor requests reduced motion. The React integration uses `@gsap/react` so animations and ScrollTrigger instances are cleaned up with the component lifecycle.

## Architecture Snapshot

```text
Visitor
  │
  ▼
Next.js application
  │
  ├── Part discovery interface
  ├── Order and quote demonstration
  ├── Role-based workspace concepts
  └── Static governance response
  │
  ▼
Static export (out/)
  │
  ▼
Cloudflare Workers Static Assets
```

The current build uses `output: "export"` in `next.config.mjs`. Next.js generates the static site in `out/`, which is the asset directory referenced by the Wrangler configuration.

## Getting Started

### Requirements

- Node.js 20 or later
- npm
- Git

### Install dependencies

```bash
npm ci
```

### Run the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Create a production build

```bash
npm run build
```

The static export is generated in `out/`.

### Configure account authentication

1. Create a Supabase project and enable email/password authentication.
2. Set the Supabase Auth **Site URL** to `https://www.motolantic.site` and add these exact URLs under **Redirect URLs**:
   - `https://www.motolantic.site/account/`
   - `http://localhost:3000/account/` (local development)
3. To enable Google sign-in, create a Google OAuth client and add `https://gxkajuzfazowaktmtrrh.supabase.co/auth/v1/callback` as an authorized redirect URI in Google Cloud. Enable the Google provider in Supabase Auth and enter its client ID and client secret there. Do not put the Google client secret in this repository or in a `NEXT_PUBLIC_` variable.
4. The configured Supabase project URL and publishable key are included as public client defaults, so local and static builds work without extra environment setup. To use a different Supabase project locally, copy `.env.example` to `.env.local` and set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
5. For GitHub Actions builds, set those names as repository variables under **Settings → Secrets and variables → Actions → Variables** to override the defaults. The build workflow passes them to `next build`.
6. Restart the development server or rebuild the static site after changing environment variables.

The publishable key and project URL are public client configuration and are embedded in the static client bundle at build time. Never put a service-role or secret key in a `NEXT_PUBLIC_` variable. The account profile stores a display name and phone number in Supabase Auth user metadata. Supabase email-confirmation settings control whether a new account can sign in immediately. This integration provides authentication, not role authorization or customer order storage.

### Cloudflare deployment

The repository currently contains both `wrangler.toml` and `wrangler.jsonc`. Their settings are not yet fully aligned. **Do not deploy until the team has selected one canonical Wrangler configuration and reconciled the differences.** This avoids an unexpected change to Worker settings during a deployment.

Cloudflare's current recommended approach for new static projects is Workers Static Assets. See the official [Static Assets documentation](https://developers.cloudflare.com/workers/static-assets/) and [Wrangler configuration guide](https://developers.cloudflare.com/workers/wrangler/configuration/).

## Repository Structure

```text
motolantic-web/
├── src/
│   ├── app/             # Next.js routes, layout, and global styles
│   ├── components/      # User interface components
│   ├── data/            # Demonstration and reference data
│   ├── lib/             # Deterministic business logic
│   └── types/           # Shared TypeScript types
├── next.config.mjs      # Next.js static export configuration
├── package.json         # Project scripts and dependencies
├── tailwind.config.ts   # Brand colors and styling tokens
├── wrangler.jsonc       # Wrangler configuration (reconciliation pending)
└── wrangler.toml        # Wrangler configuration (reconciliation pending)
```

## Project Direction

Motolantic is being developed in stages. The immediate priority is to make the product foundation reliable: clear part-identification flows, evidence-based fitment checks, transparent cost logic, secure role boundaries, and an operational model that can be tested before commercial expansion.

Features should be described as operational only after their integrations, data sources, permissions, and end-to-end workflows have been implemented and verified.

---

<div align="center">

**MOTOLANTIC**  
*Workshop expertise. Global reach.*

<sub>Built with care in Indonesia.</sub>

</div>
