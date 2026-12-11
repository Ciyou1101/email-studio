# Design-first workflow

The primary **Design an email** entry now saves a design brief instead of filling one fixed template. Model connection is explicitly deferred. This release does not produce AI designs, copy or generated images, even if the old copy-only model adapter is configured.

1. **Brief:** brand, purpose, confirmed campaign content and independent output language. Website reading and brand assets/links are optional. Saved brand profiles reuse brand identity, not previous campaign facts or campaign photos.
2. **Direction:** default to **Let AI decide**, or specify editorial, product, spotlight or concise composition. Set length, image approach and optional style notes. The illustrated direction cards are human-authored preference examples, not AI proposals. Local reference matching is optional and does not bind the final template.
3. **Generation review:** show the exact campaign content and preferences. Generation is visibly unavailable pending model integration, without a rules fallback or fake progress. No generated email is created from this stage.
4. **Editing and delivery:** these future connected stages remain disabled in the design workflow. The template library separately opens manual editing, previews and existing HTML/asset export.

After both brand and campaign details are supplied, design briefs autosave in the existing browser-local draft store. **Your drafts → Continue design** resumes them, including the stage, language, preferences and uploaded assets. Incomplete briefs without both required fields are not saved. The existing session-only storage notice applies when persistence is unavailable. These records use `__design_brief__` and carry no generated HTML, subject or model usage. Existing editable drafts remain intact; no database migration is introduced.

The old promotion fill form is no longer exposed in the application. Its licensed template and existing drafts remain available through manual editing. The legacy rules/copy adapters remain in source for compatibility and are not a complete-design engine.

## Remaining functional work before model integration

- Brand workspace: explicit logo/IP/product asset roles, reliable asset review, crop/focal point, replacement history and reusable brand-only data.
- Design proposal: editable content outline and one recommended composition with an alternate when useful; requirements can be revised without starting over.
- Design document: a versioned section/column/content tree able to vary section types, order, density, typography and image treatment. Reuse licensed source patterns where useful; a reference must not force a fixed sequence.
- Canvas and AI revision: image replacement and section/content movement preserve links and identities. Structural proposals require a reviewable diff, a snapshot, undo and protection for unrelated manual edits.
- Delivery: preview/export must share the final document; unresolved links and asset hosting must be resolved separately from real inbox validation.

Only after these contracts and the interaction are reviewed should the provider be connected and live output quality evaluated. Required acceptance cases: a beauty welcome email, an app consultation email and a transaction notice must have task-appropriate, visibly different structures. Rewriting the same text slots is insufficient.

## Token discipline and evidence

No provider credentials are created or configured in this iteration, and the design workflow makes no model call. Planned generation should send compact campaign/brand data and the selected source patterns, then send only the selected subtree for edits. Cache stable brand/reference metadata and reuse approved image assets. Do not report savings until measured with real calls.

See [workflow evidence](../../validation/design-workflow-report.json). Browser checks for intake, preferences, save/reload recovery and manual editing do not establish future AI quality or inbox compatibility.
