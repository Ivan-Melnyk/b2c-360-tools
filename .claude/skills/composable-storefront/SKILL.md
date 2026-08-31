---
name: composable-storefront
description: Authoritative lookups for the Salesforce B2C Commerce composable
  (headless) storefront — PWA Kit 3.x, Managed Runtime, the Retail React App,
  the Shopper (SCAPI) APIs, SLAS, commerce-sdk-isomorphic, and headless Page
  Designer. Use when a task touches the React/headless storefront or consuming
  the Shopper APIs. NOT for cartridge / SFRA / ISML / dw.* Script API work or
  server-side SCAPI/OCAPI hooks — that's the sfcc-dev MCP.
---

# Composable storefront reference

Authoritative-docs lookup for the **headless** side of B2C Commerce.

> Scope note: the composable storefront is outside B2C 360 Tools v1 (BM context /
> Script API / sandbox). This skill is maintainer reference tooling — using it
> does not re-expand product scope.

## Scope boundary
- **This skill:** PWA Kit (`@salesforce/pwa-kit-*`), Managed Runtime (MRT),
  Retail React App / template, Commerce API (SCAPI) **shopper** endpoints, SLAS,
  `commerce-sdk-isomorphic` / `commerce-sdk`, `@salesforce/commerce-sdk-react`,
  headless Page Designer delivery.
- **Not this skill → use the `sfcc-dev` MCP:** `dw.*` Script API, SFRA, ISML,
  cartridge structure, `bm_extensions.xml`, OCAPI/SCAPI *hooks* and custom
  endpoints (server-side).

## Procedure
1. Pick the doc set from the index below.
2. `WebFetch` the most specific page/section or API resource you can deep-link to.
3. No URL? `WebSearch` with
   `allowed_domains: ["developer.salesforce.com", "salesforcecommercecloud.github.io", "developer.commercecloud.salesforce.com", "github.com", "www.npmjs.com"]`.
4. In the answer, **always cite the source URL and the version** it applies to:
   - **SCAPI ≠ OCAPI** — never conflate. Shopper APIs are SCAPI.
   - **PWA Kit v1/v2 (Mobify, developer.mobify.com) ≠ v3 (current).** Confirm which
     the page describes before quoting it.
   - Node runtime and package majors move fast — quote them.
5. For research spanning many pages, delegate to the `Explore` agent with the
   URLs rather than dumping them all into the working context.

## Canonical doc index

| Topic | Entry point |
|---|---|
| Composable storefront overview | `developer.salesforce.com/docs/commerce/composable-storefront/guide/composable-storefront-overview.html` |
| PWA Kit & Managed Runtime guide | `developer.salesforce.com/docs/commerce/pwa-kit-managed-runtime/guide/` |
| PWA Kit package API references | `developer.salesforce.com/docs/commerce/pwa-kit-managed-runtime/references` |
| Managed Runtime (SSR, proxies, env vars, deploy) | `developer.salesforce.com/docs/commerce/pwa-kit-managed-runtime/guide/mrt-overview.html` |
| Commerce API (SCAPI) guide | `developer.salesforce.com/docs/commerce/commerce-api/guide/` |
| Commerce API resources (OpenAPI / API explorer) | `developer.salesforce.com/docs/commerce/commerce-api/references` |
| SLAS (Shopper Login & API Access Service) | `developer.salesforce.com/docs/commerce/commerce-api/guide/slas.html` |
| Headless Page Designer | `developer.salesforce.com/docs/commerce/commerce-api/guide/page-designer.html` |
| `commerce-sdk-isomorphic` (browser + node shopper client) | `github.com/SalesforceCommerceCloud/commerce-sdk-isomorphic` |
| `commerce-sdk` (node-only; adds Admin APIs) | `github.com/SalesforceCommerceCloud/commerce-sdk` |
| `@salesforce/commerce-sdk-react` (hooks data layer) | `github.com/SalesforceCommerceCloud/pwa-kit` (`packages/commerce-sdk-react`) |
| PWA Kit monorepo / Retail React App | `github.com/SalesforceCommerceCloud/pwa-kit` (`packages/template-retail-react-app`) |
| `@salesforce/retail-react-app` on npm | `www.npmjs.com/package/@salesforce/retail-react-app` |

## Facts to keep straight (verify against a fetched page before quoting)
- Current line is **PWA Kit 3.x**: `@salesforce/pwa-kit-react-sdk`,
  `@salesforce/pwa-kit-runtime`, `@salesforce/pwa-kit-dev`; local dev via
  `pwa-kit-dev start`; SSR target is Managed Runtime.
- Storefront data = **SCAPI Shopper APIs** (`shopper-products`, `shopper-search`,
  `shopper-baskets`, `shopper-orders`, `shopper-customers`, `shopper-context`,
  `shopper-seo`, `shopper-gift-certificates`, `shopper-promotions`,
  `shopper-stores`, …), auth via **SLAS** (public vs private client).
- React data layer in the template is `@salesforce/commerce-sdk-react`
  (hooks over `commerce-sdk-isomorphic`).
- Einstein / recommendations = separate Shopper APIs on a separate host.

## Optional bundled references
`references/` may hold curated cheat-sheets refreshed from the docs on demand:
- `references/scapi-shopper-apis.md` — endpoint families, auth scopes, hosts
- `references/pwa-kit-packages.md` — the `@salesforce/*` packages and each one's job

Add these only when a lookup gets repeated — don't pre-build them.
