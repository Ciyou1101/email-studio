# Brief-first email workflow

[简体中文](../zh-CN/assistant-workflow.md)

## Start with the message

Choose **Create an email**. Enter a brand name, choose a purpose, and describe the campaign's confirmed content. Email language is explicit and independent of the application language. Offers, dates and unpublished product facts must come from the campaign brief; website content does not establish them.

The app ranks templates locally by purpose, content/industry clues, source complexity and available assets. One recommendation and two alternatives appear. This retrieval uses no model calls. The selected template's real HTML is used, rather than rebuilding an unrelated generic layout.

The standalone HTML is an offline preview, including when a static server serves that file over HTTP. Website reading requires the complete local application. Download and unzip the repository; on Mac, run `Start-Email-Studio.command` with Node.js installed. Keep its terminal open and use the HTTP application address it opens. The launcher installs project dependencies when needed. Public HTML reading does not require a model API key.

The website field is optional. **Read website** runs through the local service and reads static public HTTPS HTML metadata, logo hints and a likely accent color. It does not execute JavaScript, log in, crawl additional pages, or verify brand guidelines. Review extracted assets and color before use. Sites without readable HTML may require a brand name or supplied assets instead. Brand profiles save in this browser; campaign facts are not copied into the next campaign.

Brand description, logo, main image, accent, button text and destination are optional. Links can remain explicit placeholders. Uploaded brief images are limited to 1.5 MB each; the existing canvas image uploader supports 5 MB. Prefer a suitable original brand/product image. Existing template/gallery photos are demonstrations, not product assets or generated depictions of real products.

## Two generation modes

- **Rules-based first draft:** available without a model, including in the standalone file. Replaces sample text with brief content and localized interface copy, applies supplied links/assets, and retains the chosen source layout. It does not creatively rewrite, translate campaign facts, or guarantee attractive layouts for every amount of content. Review and refine the result.
- **AI copy + source layout:** available after server configuration. Sends confirmed brief data and compact role-tagged text slots to a model. The model returns text values, subject and preheader; it does not receive or regenerate the complete template HTML. Uploaded image bytes are not sent in this request. Refusals, truncated output and invalid slot mappings fail visibly instead of silently switching modes.

## Configure the local model service

Copy `.env.example` to `.env.local` and fill `EMAIL_AI_API_KEY`, `EMAIL_AI_MODEL`, and optionally `EMAIL_AI_BASE_URL`. The base URL must be a compatible HTTPS `/v1` service supporting Chat Completions JSON mode and `max_completion_tokens`; provider differences may need an adapter. No default model or account is provisioned. Restart `npm run dev` after configuration. Never use a `VITE_` prefix for credentials or put keys in chat/project files.

The browser sees configuration status, not credentials. Requests use same-origin local endpoints, do not persist provider conversation history, and set `store:false`. The dev service remains loopback-only. `npm run build` and the standalone file contain the client, not a deployed API; `npm run preview` now mounts the same local API endpoints as `npm run dev`; an ordinary static file server does not. Team hosting/authentication is separate work.

API shape follows the official [Chat Completions reference](https://developers.openai.com/api/reference/resources/chat) and [JSON output guidance](https://developers.openai.com/api/docs/guides/structured-outputs). JSON syntax does not guarantee factual accuracy; local ID/type validation and human review still apply.

## Focused edits

Select a section or text and open AI assistant. Request a wording/style change. The app sends up to 60 nodes from that selection, with IDs and supported properties, rather than the whole document or conversation. Review the proposed text/style values and apply them. If any document edit occurred after the request, the proposal is disabled; generate again. A named pre-AI snapshot is saved before applying. Unsupported structural changes require normal canvas editing in this version.

## Cost and evidence

Local matching, rules filling and brand reuse use no model tokens. Brief requests omit full HTML and images; refinement requests omit unrelated nodes. Website results cache for ten minutes; identical model requests cache for five minutes in local service memory with bounded entry counts. Restarting the service clears these caches. Drafts retain generation mode, provider-reported usage, input character count and cache status. Cached usage records describe the originating call, not a new charge. Character count is not a token estimate.

Unit and browser tests exercise mock provider responses separately from actual model calls. No actual provider credentials/calls or measured real token savings were available for this iteration. A live SKIMS HTML capture succeeded through the environment proxy, and extraction found its brand identity and JSON-LD logo. The local Node reader’s external fetch remains unverified here because direct DNS is restricted; the browser flow uses that capture as a response fixture. Missing hero/color fields are left unconfirmed. See `validation/service-report.json` and `validation/website-live-capture.json`. Per-template import/export and actual inbox evidence remain separate. Consult `validation/browser-report.json` and `validation/quick-flow-report.json` plus `validation/standalone-report.json` for executed results.
