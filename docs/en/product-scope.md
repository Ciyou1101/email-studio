# Internal product scope

[简体中文](../zh-CN/product-scope.md)

## Primary outcome

An internal teammate can start from a strong complete email template, adapt it to a brand and campaign, edit the result visually or through AI, and export a reviewable email package without writing HTML.

## First release

- A bilingual searchable gallery of curated templates with full previews, source, and validation status. Target 40–60 distinct templates; see curation standards.
- Brand assets and campaign facts organized per project; website extraction assists intake but cannot supply unpublished campaign facts.
- Click-to-edit text, image replacement and sizing, button labels/URLs/styles, background and spacing controls, section reorder/duplicate/delete, and supported column layouts.
- A shared document for manual and AI edits, stable selection IDs, undo/redo, autosave, version recovery, and stale-change protection.
- AI adaptations grounded in selected source and confirmed content; focused edits preserve other user changes. Theme images may be generated independently when needed.
- Desktop/mobile previews from the same layout source as export, link/asset configuration, email HTML and asset-package export.
- English and Simplified Chinese product UI and documentation. Campaign output language is an independent per-project choice; it may include Traditional Chinese.

## Interaction and implementation boundaries

The intended workspace has a template/assets/AI panel, a central canvas, a selected-element properties panel, and preview/history/export controls. Test the workflow before committing to a layout or editor library.

Use email-compatible section and column editing. Do not promise unrestricted Figma-style positioning across email clients. Image-internal content requires image editing; it is not a text node. Complex imported HTML may need manual adaptation. Keep upstream source intact and distinguish source fidelity from editor/export fidelity.

The editing trial uses GrapesJS core and the open-source newsletter preset. Import, edit, undo, responsive preview and export have been exercised with the initial 12 templates; real inbox compatibility remains untested. See [implementation notes](implementation-notes.md). No paid SDK purchase is approved.

## Later scope

Public registration and subscriptions, campaign sending, contact management, delivery analytics, and complex interactive email components. Internal access controls and storage need a deployment decision before any shared deployment; a private repository alone is not application authentication.

## Acceptance examples

1. Import a selected template and replace its logo, text, image, CTA and links without losing the intended layout.
2. Move a section and change columns; mobile order remains intentional after export.
3. Manually resize a logo, then ask AI to edit another section; the logo remains unchanged.
4. Undo an AI change and recover a saved version. Reject or rebase a proposal created against an old revision.
5. Switching brands does not reuse another project's assets, offers, language, or URLs.
6. Show unresolved image/CTA/unsubscribe fields distinctly; do not label a draft send-ready.
7. Check off specific preview/editor/inbox evidence only after it is actually completed.
