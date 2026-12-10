import type { ProjectData } from 'grapesjs';
export type Lang = 'en' | 'zh-CN';
export type Localized = Record<Lang, string>;
export type Template = {
  id: string; title: Localized; purpose: string; industry: Localized; layout: Localized;
  accent: string; cover: string; html: string; source_html: string; stage: string; is_demo: boolean;
  source: { repository: string; commit: string; path: string; url: string; sha256: string; git_blob_sha: string; license: string; license_path: string };
  adaptation: Localized; validation: Record<string, string>;
  previewHtml?: string;
};
export type Snapshot = { id: string; name: string; savedAt: string; data: ProjectData; revision: number };
export type Draft = {
  id: string; title: string; templateId: string; updatedAt: string; revision: number;
  data: ProjectData; headComments: string[]; subject: string; preheader: string; outputLanguage: string;
  snapshots: Snapshot[];
};
export type ExportReport = {
  status: 'draft_needs_configuration' | 'ready_for_platform_test';
  bytes: number; unresolved: string[]; localImages: string[]; unsafeUrls: string[];
  hasScripts: boolean; hasMediaQueries: boolean; hasOutlookBranches: boolean;
  actualInboxTested: false; templateId: string; revision: number; demoContent: boolean;
};
