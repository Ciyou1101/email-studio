# Email Studio

[简体中文](README.zh-CN.md)

An internal, multi-brand email design workspace combining curated complete templates, visual editing, and AI assistance. Users start from a strong existing design, adapt its real source, edit content and layout, and export email HTML and assets.

## Project status

**Planning and repository setup.** This repository currently contains the agreed product scope, template curation standards, candidate-source inventory, and delivery roadmap. There is no running editor, AI integration, imported template collection, or verified email export yet.

The first-release target is **40–60 curated templates** with distinct layouts across industries and email purposes. This is a curation target, not a count of delivered or tested templates. Current imported templates: **0**. Source file counts are never counted as editable templates.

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
| Product scope | [Scope](docs/en/product-scope.md) | [产品范围](docs/zh-CN/product-scope.md) |
| Template standards | [Curation](docs/en/template-curation.md) | [模板收录标准](docs/zh-CN/template-curation.md) |
| Delivery roadmap | [Roadmap](docs/en/roadmap.md) | [开发路线](docs/zh-CN/roadmap.md) |
| Contributor and agent guidance | [AGENTS.md](AGENTS.md) | [中文对照](docs/zh-CN/agent-guidance.md) |

The catalog starts at [catalog/index.json](catalog/index.json); candidate repositories are tracked separately in [catalog/sources.json](catalog/sources.json).

## Repository boundaries

The existing [emailhtml_helper](https://github.com/Ciyou1101/emailhtml_helper) repository remains the research archive. Only selected source files and required guidance will be migrated with provenance and applicable notices. The future application should run using resources in this repository rather than depending on two live repositories.

The initial product is for internal use. Public registration, campaign sending, and analytics are later scope. Editor technology will be selected after import/edit/export trials. Third-party source, image, font, and editor licenses must be checked separately; repository visibility does not establish reuse rights.

Maintain matching English and Chinese user/developer documentation when changing behavior. Documentation records plans separately from implemented and verified behavior.
