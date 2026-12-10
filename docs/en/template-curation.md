# Template curation standard

[简体中文](../zh-CN/template-curation.md)

## Coverage target

The first-release target is 40–60 distinct complete designs. A working 50-template distribution is below; quality and actual coverage take precedence over filling quotas. Spread across ecommerce, beauty, apps, SaaS, education, travel, food, media, and professional services. Do not constrain reuse to the source industry.

| Purpose | Working target | Layout diversity |
| --- | ---: | --- |
| Welcome and activation | 6 | Brand story, first purchase, first experience, guided steps |
| Promotions and benefits | 8 | Single offer, coupon, product grid, membership |
| Product and feature launch | 6 | Hero image, detail story, comparison, usage scene |
| Events and services | 6 | Invitation, service explanation, packages, registration |
| Winback and recovery | 6 | New content, benefits, cart, renewal |
| Editorial and newsletter | 6 | Magazine, digest, long-form, community |
| Transactions and notices | 8 | Orders, appointments, account, security, changes |
| Seasonal and lifecycle | 4 | Birthday, anniversary, holiday, thanks |

## Separate resources

An inspiration collection may contain screenshots or study-only HTML. The production-template catalog contains only actually imported source-backed designs. Candidate repositories and their raw file counts belong in sources.json; they are not delivered template counts.

Each imported entry records stable ID, bilingual title/tags, purpose, layout family, intended use, complete source path/revision, source preview, asset origin, license scope/notices, adaptation notes, and individual validation results.

## Admission and adaptation

1. Inspect the complete original design and relevant mobile view. Select for composition and task fit, not repository stars or file count.
2. Retrieve full source at a fixed revision. Check code and asset permissions independently. Preserve upstream files and notices without blanket comment removal.
3. Deduplicate exact sources and close layout variants. One design in light/dark or with new copy does not become several distinct templates.
4. Adapt into the chosen editor document with stable element IDs. Text, images, buttons, backgrounds, spacing, sections and supported columns must expose meaningful controls.
5. Replace unauthorized branding/assets with original or clearly labeled demonstration content. Do not invent real products or claims.
6. Preview and export at desktop and mobile sizes, compare with the source, and record intentional changes. Verify undo, manual/AI edit scope, and preservation of compatibility branches where applicable.

## Independent evidence

Record source/license, full visual review, editable-document import, browser layout, export, email-platform import, and actual inbox tests independently. For each item use not_started, passed, failed, or blocked with evidence and date. A source-author testing claim is recorded as a claim, not a passed local test. A template can be useful before all tests are complete, but the gallery must show its limits.

catalog/index.json holds actual imported entries and derived counts. It starts empty. Never turn a target count or candidate source file count into a completed count. Bilingual search should normalize purpose aliases and support cross-industry layout recommendations.
