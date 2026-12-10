# Editing trial implementation

[简体中文](../zh-CN/implementation-notes.md)

## Current architecture

- React/TypeScript with Vite builds the desktop workspace. GrapesJS core plus the open-source newsletter preset imports actual HTML into editable components. Paid GrapesJS Studio or Easy Email Pro SDKs are not used.
- The canonical editable document is GrapesJS ProjectData inside a Draft record, with stable component IDs and an incrementing revision. Manual changes, undo, snapshots and exports use this same document.
- IndexedDB persists drafts and up to ten named snapshots per draft in the current browser. There is no server or shared account storage.
- HTML export obtains component markup and CSS from the editor, compacts declarations and inlines critical CSS with Juice while preserving media queries and conditional comments. Compaction removes editor-only metadata and unused generated identifiers while keeping selectors and fragment targets still referenced.
- The ZIP includes local image files, HTML/preview, project backup, source license, image credits, and a configuration report. The package remains a draft until sample content, image hosting, final links and real-platform checks are complete.
- Imported JSON is checked for script components, unsafe element types, event handlers and executable URLs. This does not turn the prototype into a public untrusted-HTML hosting service.
- The standalone build embeds resources and dependency notices into one local HTML file. Its resource loader handles known local files; it does not provision an external service.

## Editor choice and limitations

GrapesJS was chosen for the HTML-source editing trial because it exposes DOM components, style controls, project serialization, undo and table-oriented newsletter blocks. MJML-only editors remain candidates for sources with MJML, but were not adopted in this batch: automatic conversion of arbitrary compiled HTML back to their document models is not assumed.

This is a working trial rather than a comparative benchmark proving the best editor. Full source fidelity and Outlook behavior are not established by import success. The 40 sources have different structures and are checked individually; demonstration photographs are credited stock assets and are not presented as actual brand products. Original source code stays byte-identical in the repository.

The local service now implements optional model requests for compact-slot first drafts and revision-checked selection changes. Credentials stay server-side. Model transport and UI behavior are tested using fixtures; a live provider has not been exercised. The standalone file supports rules-based generation without a model. See [assistant workflow](assistant-workflow.md) for configuration and limits.

## Validation boundaries

Run the source identity/catalog check, core unit tests, TypeScript/production build and browser workflow. Browser testing covers actual manual editing, drag reorder, undo/redo, snapshot restoration, reload persistence, backup import, downloads, and per-template editor import/export. Device viewport and overflow are measured separately. Screenshots are browser evidence, not actual inbox results. Consult the JSON reports for exact results and limitations.

The source gallery remains an editing trial with 40 entries. Visual review, editability, export, mobile layout, platform import and actual inbox validation remain independent. The library now reaches the lower end of the 40–60 source-import target; this count does not establish visual approval or inbox compatibility.
