---
name: b2c-commerce-guide
description: Primary-source lookups in the official B2C Commerce developer guide —
  cartridges, SFRA/SiteGenesis, ISML, the dw.* Script API, controllers, jobs,
  OCAPI/SCAPI hooks and custom endpoints, Business Manager customization, the
  commerce data model, replication and deployment. Use as the fallback and
  fact-check layer WHEN the sfcc-dev MCP returns nothing, seems stale, or you
  need to confirm a signature/config key against Salesforce's own docs. NOT for
  PWA Kit / Managed Runtime / SCAPI shopper / headless work — that's the
  composable-storefront skill.
---

# B2C Commerce developer guide reference

Direct access to the authoritative server-side B2C Commerce docs, for the cases
the `sfcc-dev` MCP can't cover.

## When to use this (and when not to)
Per CLAUDE.md, the **`sfcc-dev` MCP is the default** for SFCC facts — try it
first. Reach for this skill when:
- the MCP has **no entry** for the class / method / element / mechanism
  (e.g. `bm_extensions.xml` schema, replication mechanics, Log Center),
- the MCP's answer looks **incomplete or out of date** and you need to verify,
- you need the **exact wording** of a Salesforce doc to quote in an ADR or docs
  PR (this repo cites primary sources).

Do **not** use this for the headless stack — PWA Kit, Managed Runtime, SCAPI
shopper APIs, SLAS, `commerce-sdk-*` all live in the `composable-storefront`
skill.

## Procedure
1. Confirm the `sfcc-dev` MCP genuinely lacks or under-serves the fact — note in
   your answer what the MCP gave vs. what the doc says.
2. `WebFetch` the most specific page you can deep-link to. Start from the guide
   root (below) and follow its left-nav tree if you don't have a direct URL.
3. No URL? `WebSearch` with
   `allowed_domains: ["developer.salesforce.com", "salesforcecommercecloud.github.io", "sfcclearning.com", "help.salesforce.com", "github.com"]`.
4. In the answer, **cite the source URL** and flag the platform/compatibility
   version when the page states one (Script API classes, `bm_extensions.xml`
   schema era, OCAPI vs SCAPI, server 2.x behaviors).
5. If the MCP and the doc disagree, the **doc wins** — say so explicitly and, if
   it's load-bearing for this repo, suggest a note in the relevant ADR.
6. For sweeps across many pages, hand the URLs to the `Explore` agent instead of
   pulling them all into context.

## Canonical doc index

| Area | Entry point |
|---|---|
| B2C Commerce developer guide (root — start here, follow left nav) | `developer.salesforce.com/docs/commerce/b2c-commerce/guide/` |
| Script API (`dw.*`) class reference | `developer.salesforce.com/docs/commerce/b2c-commerce/references/` |
| Customize Business Manager (`bm_extensions.xml`, custom pages) | `developer.salesforce.com/docs/commerce/b2c-commerce/guide/b2c-customize-business-manager.html` |
| SFRA (Storefront Reference Architecture) | guide root → "Storefront Reference Architecture" |
| ISML templates | guide root → "ISML Templates" |
| Controllers | guide root → "Controllers" |
| Jobs framework | guide root → "Jobs" |
| OCAPI (Open Commerce API) | `developer.salesforce.com/docs/commerce/b2c-commerce/guide/b2c-ocapi.html` |
| SCAPI hooks & custom endpoints (server-side) | guide root → "Salesforce Commerce API" → Hooks / Custom APIs |
| Custom & system objects, custom attributes | guide root → "Custom Objects" / "System Objects" |
| Site preferences | guide root → "Site Preferences" |
| Data model (catalog, product, pricing, promotions, inventory, customer, order) | guide root → the respective sections |
| Page Designer (authoring/components, server side) | guide root → "Page Designer" |
| Replication & code deployment | guide root → "Replication Process" / "Code Versions" |
| Sandboxes & instance types | guide root → "Realms and Instances" |
| Web services / `LocalServiceRegistry` | guide root → "Web Services" |
| Security best practices | guide root → "Security Best Practices" |
| Community fallbacks (often clearer on BM internals) | `sfcclearning.com/infocenter/`, `salesforcecommercecloud.github.io` |

The guide root's slugs shift between doc releases — navigate from the root or
`WebSearch` rather than hard-coding deep URLs that may 404.

## Notes
- This repo already has `bm_extensions.xml` pinned in ADR 0005 (2026-08-31) via
  exactly this fallback path — the MCP had no BM-extension doc, so the official
  guide + two real cartridges were used. That's the pattern this skill formalizes.
- OCAPI and SCAPI are distinct APIs — never conflate. "Shopper API" = SCAPI and
  belongs to the `composable-storefront` skill; OCAPI Shop/Data and SCAPI
  server-side hooks belong here.
