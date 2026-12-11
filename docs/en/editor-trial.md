# Enhanced editing trial

[简体中文](../zh-CN/editor-trial.md)

The gallery's **Try the improved editor** entry opens three existing source-backed designs: **The new collection** (`cl-06`), **Choose your next plan** (`cl-14`), and **A meaningful beginning** (`mt-01`). No additional templates or editor SDK subscriptions were purchased.

## What to try

1. Open a trial design. Click an image, then **Replace image**. Upload a PNG/JPG/WebP/GIF up to 5 MB, paste an image URL, or choose a project image. Compare the current and replacement images before applying. The captured target, existing position, dimensions and link are preserved. Double-clicking an image also opens replacement; supported canvas image drops open the same preview.
2. Open **Images** to find foreground and background images already used in the email. Uploaded images are reusable within the current project and included in its JSON backup. Background replacement updates matching background/VML references within that section, leaving other sections alone.
3. Drag a purple canvas section handle to an insertion line. For text, image or button content, select it and use **Move content**. Content rows can move across supported columns. The outline also supports drag ordering and accessible up/down controls. Escape cancels a canvas drag.
4. Select a section or its content and choose **One column** / **Two columns**. Existing content models and IDs are moved intact. Columns stack at 480 px and below. Layout conversion is offered only when supported column boundaries are known.
5. Use undo/redo; add a button; export HTML or the ZIP. The UI handles do not appear in exports. The ZIP packages uploaded data images as separate assets and keeps the editable project.

## Boundaries

The replacement dialog is available throughout the existing gallery. Enhanced section/content mapping, canvas handles and responsive column conversion are limited to newly created trial drafts and saved version-2 trial drafts. Earlier drafts retain their original structure; start a new trial design to exercise the new mapping. Arbitrary HTML is not promised lossless drag editing.

Drafts and uploaded project images remain in this browser's IndexedDB, with the existing session fallback if storage is unavailable. This release does not add a shared asset CDN, team storage, live model authorization, sending or inbox certification. Configure HTTPS image URLs and final CTA/required footer links before sending. Browser mobile preview is distinct from real email-client testing.

## Evidence

See [editing-trial-report.json](../../validation/editing-trial-report.json) for scoped managed-browser observations, downloaded HTML/ZIP inspection and core regression results. Historical tests for the original editor are separate; they do not establish every new operation on all 40 templates.
