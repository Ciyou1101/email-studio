# Promotion workshop

> The quick-fill entry described below is retired. Open this template in the library for manual editing. The main design entry now saves a design brief; see [current workflow](assistant-workflow.md).

The gallery's **Create a promotion** entry uses the redesigned `cl-27` template. Only brand name and the exact offer headline are required. Offer terms, language, up to two products (name, display price, image, destination), CTA text and URL are optional. Selected saved brand profiles supply a logo and button colour. Generation uses deterministic rules and makes no model call.

No products means no product section. Supplied product names without images use clearly labelled demonstration photographs. Missing main CTA, terms and unsubscribe settings remain placeholders. Campaign facts and deadlines are never inferred. Replace the campaign photograph, demonstration product photos and placeholders before sending.

In the editor, replace images in place, reorder sections/content with canvas handles, switch supported sections between one/two columns, and undo. **Add blocks** includes offer, product selection and offer details modules. It duplicates current content when available; otherwise it inserts the sample module for editing. Existing legacy drafts keep their saved document structure.

## Source and reference boundaries

Original Colorlib template 27 is preserved byte-identical under `public/templates/colorlib/27/source.html`, at upstream commit `3018557fe943fb1c3e3367aa52d39b2fca44f725` with its MIT notice. The adaptation reuses the complete email scaffolding, resets and Outlook branches, with independently authored composition and copy. Catalog count remains 40: one existing adaptation was upgraded.

Everlane's “40% Off Everything Ends Tonight” was a reference for offer-first messaging only. The subject/date were accessible through [Email Love](https://emaillove.com/email-inspiration-from-everlane-379); the Milled security check prevented a visual review. No Everlane campaign HTML, photographs or artwork are bundled, and visual fidelity is not claimed. Demonstration image credits remain in the existing asset records.

## Rebuild and validation

After running the bulk template importer, run `node scripts/create-promotion-template.mjs` to restore this adaptation. Regeneration resets its browser/edit/export evidence. Run the promotion tests and review the editor before renewing that evidence. See [promotion report](../../validation/promotion-report.json) for the scope actually checked. Desktop/mobile Chromium previews and exported source checks do not certify Gmail, Apple Mail or Outlook inbox rendering.
