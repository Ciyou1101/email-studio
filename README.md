# Email Studio

[简体中文](README.zh-CN.md)

## Hosted edition

This branch builds the private hosted edition, including the website reader backend. Visitors use the deployed URL after signing in and do not install local tools. See [hosting](docs/en/hosting.md) for access, model-authorization and browser-local storage limits.

An internal, multi-brand email design workspace combining curated complete templates, visual editing, and AI assistance. Users start from a strong existing design, adapt its real source, edit content and layout, and export email HTML and assets.

## Current design workflow

The primary entry now organizes and saves a design brief and preferences. Complete AI design generation is pending model integration; no rule-filled email is delivered through this entry. Manual template editing remains available. See [current workflow and remaining work](docs/en/assistant-workflow.md). This supersedes the earlier brief-filling and promotion-workshop entry descriptions below.

## Project status

**Brief-first local prototype.** The library and GrapesJS-based editor now run locally. The first batch contains 40 complete source-backed demonstration templates from two MIT-licensed projects, with original HTML preserved separately. Text/image/button styling, section reorder, undo/redo, IndexedDB drafts, saved versions, mobile preview, HTML/ZIP export and project backup/import are implemented. Check [validation/browser-report.json](validation/browser-report.json) for the actually executed Chromium workflow and per-template results.

Create an email from a brand, purpose and confirmed campaign details. Local matching recommends three source-backed designs; rules filling works without a model. Optional static website reading, reusable brand profiles, compact-slot model copywriting and selection-scoped model proposals are implemented through the local dev service. Live model calls require server configuration and have not been tested with actual credentials. Team synchronization, shared hosting, internal authentication and actual inbox tests remain pending. See [assistant workflow](docs/en/assistant-workflow.md). Drafts stay in the current browser; export a project JSON backup before changing device/browser or clearing browser storage.

The first-release target is **40–60 curated templates** with distinct layouts across industries and email purposes. Current source-backed demonstration imports: **40**. This is an initial editing trial, not a claim that the full curation target or real-inbox validation is complete. Per-template evidence remains separate from counts.

## Offline file versus complete app

The downloaded HTML file provides offline editing and rules filling. It does not start website/model services. Download the [complete project ZIP](https://github.com/Ciyou1101/email-studio/archive/refs/heads/main.zip), unzip it, and on Mac run `Start-Email-Studio.command` with Node.js installed. It installs dependencies when necessary and opens the local application. Keep the terminal open. If macOS does not open the script directly, run `bash Start-Email-Studio.command` from that folder. Website reading needs no model key; AI copywriting still requires model configuration. Both `npm run dev` and `npm run preview` include local service endpoints.

## Run locally

Use Node.js 22.12 or newer (tested with Node.js 24).

```bash
npm ci
npm run dev
```

Open the local address printed by Vite. The development server binds to 127.0.0.1. This local prototype does not provision a public or shared service.

```bash
npm test
npm run catalog:check
npm run build
npm run test:browser
```

Browser tests start and stop their own local server. On Linux they use the installed `@sparticuz/chromium` runtime; on other systems install the Playwright browser first with `npx playwright install chromium`, or provide `CHROMIUM_EXECUTABLE_PATH` on Linux.

`npm run build:standalone` produces `../Email-Studio-Internal-Preview.html`, a self-contained local preview with the app, templates, photos and notices embedded. Download/open the file in a desktop browser. Rules filling works offline; AI and website reading require the configured local service. JSON backups can move drafts between the preview and the normal app. Shared storage is not provided.

Template regeneration is optional: `python -m pip install -r requirements-curation.txt` then `python scripts/import_templates.py`. The script preserves original files, regenerates demonstration adaptations, and preserves validation only when both source and adaptation hashes match; changed output resets its adaptation evidence and requires browser validation.

## If loading or saving stalls

The gallery loads independently from drafts and individual previews. If another tab blocks a database upgrade or browser storage is unavailable, a visible session-only notice appears; editing and project export remain available. Close old app tabs, then select **Retry local saving** to persist session changes and recover existing drafts. Do not clear browser data. Export a project JSON before closing a session-only tab. Regression evidence: [loading report](validation/loading-report.json). Run `npm run test:loading` to verify blocked upgrades, denied storage and hanging previews.

## Before sending an exported email

All initial templates contain sample content, including example offers, names and other facts. Replace these with confirmed campaign content. The ZIP contains relative local images and license/credit records. Upload images to an HTTPS host, replace image and CTA/unsubscribe placeholders, then import into the intended sending platform and test real inboxes. A browser export is not a compatibility certification. Long source designs may exceed the 100 KB review budget and should be shortened before use. Original source typography and compatibility branches are retained where the editor supports them; changes still need platform/inbox testing.

## Intended workflow

1. Provide a brand website or available assets and the email's goal.
2. Review a small set of suitable source-backed templates; the assistant recommends one.
3. Adapt the selected template's source using confirmed facts and brand assets.
4. Edit text, images, buttons, sections, and columns visually, or ask AI to change the selection.
5. Preview desktop and mobile layouts, resolve links, and export HTML plus assets.

Manual and AI edits must update the same versioned document. The approved preview and exported email must use the same content and layout source.

## Documentation

| Document | English | 简体中文 |
| --- | --- | --- |
| Brief-first workflow and model setup | [Workflow](docs/en/assistant-workflow.md) | [流程与配置](docs/zh-CN/assistant-workflow.md) |
| Product scope | [Scope](docs/en/product-scope.md) | [产品范围](docs/zh-CN/product-scope.md) |
| Template standards | [Curation](docs/en/template-curation.md) | [模板收录标准](docs/zh-CN/template-curation.md) |
| Delivery roadmap | [Roadmap](docs/en/roadmap.md) | [开发路线](docs/zh-CN/roadmap.md) |
| Contributor and agent guidance | [AGENTS.md](AGENTS.md) | [中文对照](docs/zh-CN/agent-guidance.md) |

The catalog starts at [catalog/index.json](catalog/index.json); candidate repositories are tracked separately in [catalog/sources.json](catalog/sources.json).

## Repository boundaries

The existing [emailhtml_helper](https://github.com/Ciyou1101/emailhtml_helper) repository remains the research archive. Only selected source files and required guidance will be migrated with provenance and applicable notices. The future application should run using resources in this repository rather than depending on two live repositories.

The initial product is for internal use. Public registration, campaign sending, and analytics are later scope. The current editing trial uses GrapesJS; see [implementation notes](docs/en/implementation-notes.md). Third-party source, image, font, and editor licenses must be checked separately; repository visibility does not establish reuse rights.

Maintain matching English and Chinese user/developer documentation when changing behavior. Documentation records plans separately from implemented and verified behavior.

## Enhanced editing trial

Three source-backed designs now have semantic sections/content, canvas drag handles, a target-bound image replacement dialog and responsive layout conversion. Open **Try the improved editor** in the gallery. [Instructions and boundaries](docs/en/editor-trial.md).

## Promotion workshop

Start with a brand and exact offer; optional product cards, prices and links. One existing licensed template is redesigned, with reusable modules and no model call. [Usage and provenance](docs/en/promotion-template.md).
