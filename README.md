<div align="center">

# MOTOLANTIC

### Global Parts. Local Confidence.

**Automotive parts discovery and sourcing, shaped by real workshop experience.**

[Website](https://www.motolantic.site) · [Repository](https://github.com/Motolantic/motolantic-web)

</div>

---

Motolantic is an Indonesia-focused automotive parts sourcing platform in
development. Its product direction combines customer requests, workshop
expertise, fitment verification, supplier sourcing, and transparent quotations.
The interface retains the Motolantic brand while the application foundation is
migrating from a static prototype to a Wasp full-stack application.

> **Workshop expertise. Global reach.** A rare part should not mean a dead end.

## Current implementation

Wasp is the application specification and orchestrator. It generates and
coordinates the React client, Node server, authentication integration, and
Prisma/PostgreSQL data access. Authorization is enforced by server-side
operations and queries; client-side page visibility is not an authorization
boundary.

Implemented foundations include:

- Wasp email/password authentication with email verification, password reset,
  active-account checks, and an environment-controlled initial owner bootstrap.
- Database-backed roles and statuses for customers, technicians, operations,
  owners, and administrators, with ownership checks and audit events for
  sensitive/denied operations.
- Customer profiles, vehicle records, part requests, request status history,
  assigned fitment reviews, supplier/offer records, and owner-reviewed quotes.
- Integer minor-unit quote calculations with configurable, versioned business
  settings. Quotes are explicitly estimates; accepting one does not initiate
  payment or procurement.
- The branded landing page and separate customer, technician, operations,
  owner, and administrator workspaces.

This is **not a complete or production-ready P0 implementation**. Component
photo storage/upload is not implemented (photo submissions are rejected),
workshop membership workflows are not operational, and suppliers/offers are not
exposed to customers. There is no live supplier inventory, payment processing,
order fulfillment, production database, deployment setup, rate limiting, or
production storage integration. Email verification and password recovery
require an SMTP provider outside local development. Do not treat any prototype
sample data as live inventory, compatibility, price, or delivery information.

## Architecture

```text
Browser
  └── Wasp-generated React SPA
        └── Wasp-generated Node/Express server
              ├── Wasp authentication and server operations/queries
              └── Prisma ── PostgreSQL
```

Wasp owns the application specification in `main.wasp.ts`. The database schema
is in `schema.prisma`; tracked migrations are in `migrations/`. The server
authorization rules live in `src/server/permissions.ts`, and business
operations and queries are in `src/server/operations.ts` and
`src/server/queries.ts`. The UI is not a trusted source for roles, ownership,
prices, or status transitions.

The public client is served at `https://motolantic.site`. The Wasp Node server
is intended to run on Fly.io at `https://api.motolantic.site`, with the client,
server, and PostgreSQL database deployed as separate Fly apps. The server
hostname is not live until the Fly apps are created and its DNS records and
certificate are configured.

## Requirements

- Node.js 24.22.1 or later
- npm
- Wasp CLI 0.26.2
- Docker for Wasp's local PostgreSQL database, or a separately managed
  PostgreSQL database

Install the matching CLI:

```bash
npm install --global @wasp.sh/wasp-cli@0.26.2
```

## Local development

Install Wasp's generated SDK dependencies, install the locked application
dependencies, and start Wasp's local database:

```bash
wasp install
npm ci
wasp start db
```

For a fresh clone, run `wasp install` once before `npm ci`: Wasp generates its
local SDK package under `.wasp/`, which is intentionally not committed.

In another terminal, start the application:

```bash
wasp start
```

Wasp applies the development database schema as needed. For explicit migration
work, use `wasp db migrate-dev --name <migration-name>`. Open the URL printed by
Wasp in the terminal.

The application currently configures SMTP, so the server validates
`SMTP_HOST`, `SMTP_PORT`, `SMTP_USERNAME`, and `SMTP_PASSWORD` at startup,
including in local development. Use a local SMTP capture service for local
testing; alternatively, change the Wasp email provider to `Dummy` during
development only. Wasp logs Dummy emails to the console and does not allow that
provider in production. To connect a separately managed database, set
`DATABASE_URL` in the environment running Wasp. Never commit credentials.

## Production deployment

The Fly.io deployment uses `motolantic-web-client`, `motolantic-web-server`,
and `motolantic-web-db` in the Singapore (`sin`) region. Fly.io requires an
account with billing enabled. After installing `flyctl` and signing in with
`fly auth login`, launch the apps from this repository:

```bash
npm run launch:fly
```

Wasp creates `fly-client.toml` and `fly-server.toml`. Keep these generated
deployment configs in version control. Add a certificate for the server
hostname and follow Fly's output to create the DNS records:

```bash
npx --yes @wasp.sh/wasp-cli@0.26.2 deploy fly cmd \
  --context server certs create api.motolantic.site
```

Create the returned records for `api.motolantic.site` in Cloudflare as
**DNS-only** records (not proxied). Set the app's client origin for Wasp's CORS
checks and provide the required SMTP credentials as Fly server secrets:

```bash
npx --yes @wasp.sh/wasp-cli@0.26.2 deploy fly cmd \
  --context server secrets set WASP_WEB_CLIENT_URL=https://motolantic.site
npx --yes @wasp.sh/wasp-cli@0.26.2 deploy fly cmd \
  --context server secrets set SMTP_HOST='your-smtp-host' SMTP_PORT='587' \
  SMTP_USERNAME='your-smtp-username' SMTP_PASSWORD='your-smtp-password'
```

Once the initial launch, certificate, DNS, and secrets are configured, deploy
updates with `npm run deploy:fly`. The client build defaults to
`https://api.motolantic.site`; override `REACT_APP_API_URL` when building for
another environment. Fly app creation and database provisioning can incur
charges.

The GitHub Actions workflow deploys to Fly after a successful build on pushes
to `main`. Add a repository Actions secret named `FLY_API_TOKEN` with Fly.io
permissions to deploy the client and server apps; do not commit the token.

Run focused tests and production checks with:

```bash
npm test
wasp compile
wasp build
REACT_APP_API_URL=http://localhost:3001 npx vite build --config vite.config.ts
```

The client bundle is generated under `.wasp/out/web-app/build/`. Set
`REACT_APP_API_URL` to the actual Wasp server URL for a deployable client build;
the localhost value above is only for local validation.

## Authentication and onboarding

Wasp provides email/password signup, login, verification, and password reset.
Configure SMTP in every environment using the provider's environment variables
documented in `.env.server.example`.

The first owner is assigned only after the configured email address completes
email verification. Set `MOTOLANTIC_INITIAL_OWNER_EMAIL` as a server-only
environment variable for initial onboarding. After the owner account is
created, remove the variable. Do not grant roles by editing client state or
user-supplied profile fields.

## Data, workflows, and limitations

- Customers can manage their profiles and vehicles, submit requests, and
  respond to published estimates.
- Technicians can review assigned requests and record evidence-based fitment
  outcomes; an unverified fitment is not represented as confirmed.
- Operations can manage the request queue, sourcing records, and supplier
  offers, then prepare estimates.
- Owners review and publish estimates and manage business configuration.
- Administrators manage eligible accounts but cannot grant owner-only roles or
  edit business configuration.
- Customer request and quote queries are scoped to the authenticated owner.
  Staff access and state changes are checked against the database on the
  server.
- Quote arithmetic uses integer cents and snapshots the exchange rate, service
  fee, and configuration version. It is an estimate, not a payment or
  procurement commitment.

Known gaps include secure attachment storage and download authorization,
operational workshop organizations/memberships, customer-visible sourcing
offers, production email setup, rate limiting, and end-to-end testing against
real supplier and fulfillment integrations. These gaps must be addressed
before commercial use.

## Project structure

```text
main.wasp.ts             Wasp app, auth, routes, operations, and queries
schema.prisma            PostgreSQL data model
migrations/              Tracked Prisma migrations
src/server/              Auth hooks, permissions, operations, and queries
src/pages/                Customer and staff workspaces
src/auth/                 Wasp authentication pages
src/pages/LandingPage.tsx Branded public landing page
```

Motolantic follows three product principles: separate evidence from
assumptions, calculate prices deterministically in application code, and keep
people accountable for approval-sensitive actions.
