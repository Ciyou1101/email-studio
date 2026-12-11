# Private hosted edition

[简体中文](../zh-CN/hosting.md)

The application keeps its React/GrapesJS client and source-backed template catalog. A Worker serves the compiled client, 40 adapted templates, images and license notices as compressed embedded assets. Website intake and optional model requests run in the same hosted service. There is no localhost dependency in the hosted experience.

Sites owns sign-in and audience restrictions. This deployment is owner-private; sharing with colleagues requires an explicit audience change. The Worker also checks the platform-supplied visitor identity before serving pages or API results, rejects cross-origin writes, limits request bodies, and never forwards visitor cookies/identity to brand websites.

Website reading uses public HTTPS fetch with manually validated redirects and bounded body/time limits. Raw IPs, local domains and credentials in URLs are rejected. Unlike the local Node adapter, the Worker uses the hosting platform's HTTP egress, not raw TCP/DNS pinning. JavaScript execution, login-only pages and access-control bypass are unsupported. Missing assets/colors remain unconfirmed.

Model keys belong only in hosted runtime secrets. Without model authorization, rules filling, visual editing and public website intake remain available; the UI does not claim AI is enabled. No API key is included in source or the client bundle.

Drafts, brand profiles and versions currently remain browser-local. JSON backup/import can transfer a project between browsers. Deploying the app does not yet introduce shared team storage or import drafts from a previously downloaded file automatically.

`npm run build` builds the private Worker. `npm run build:local` preserves the original static build, and `npm run build:standalone` builds an offline file. The Site source workflow owns commit/push/package; deployment uses the resulting source commit and unchanged archive. The manifest records the Site identity; source credentials and runtime secrets are never committed.

Validation covers identity enforcement, input limits, redirect policy, response parsing, unavailable-model behavior, and bundled assets. Actual hosted browser checks and publication state are recorded separately from previous local-only evidence. Real inbox testing remains pending.

## Published entry

Private URL: https://email-studio-internal-ciyou.seerq-0170.chatgpt.site

Publication succeeded on 2026-12-11. The signed-out page requires ChatGPT sign-in. After correcting static response encoding, the authenticated production browser loaded all 40 templates and the new-email form. The hosted reader extracted SKIMS brand identity and logo. The managed preview separately passed brief-to-draft, mobile mode and export-dialog checks. AI model authorization remains pending.
