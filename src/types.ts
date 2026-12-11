import type { ProjectData } from 'grapesjs';
export type Lang = 'en' | 'zh-CN';
export type Localized = Record<Lang, string>;
export type Template = {
  id: string; title: Localized; purpose: string; industry: Localized; layout: Localized;
  accent: string; cover: string; html: string; source_html: string; stage: string; is_demo: boolean;
  source: { repository: string; commit: string; path: string; url: string; sha256: string; git_blob_sha: string; license: string; license_path: string };
  adaptation: Localized; validation: Record<string, string>;
  previewHtml?: string;
  content_slots?: number; photo_count?:number; has_hero_background?:boolean;
};
export type Snapshot = { id: string; name: string; savedAt: string; data: ProjectData; revision: number };
export type DesignBrief={version:1;step:0|1|2;direction:'auto'|'editorial'|'product'|'spotlight'|'concise';length:'short'|'standard';imageMode:'auto'|'brand'|'generate'|'text';styleNotes:string;referenceId:string};
export type Draft = {
  id: string; title: string; templateId: string; updatedAt: string; revision: number;
  data: ProjectData; headComments: string[]; subject: string; preheader: string; outputLanguage: string;
  snapshots: Snapshot[];
  editorVersion?:number;
  designBrief?:DesignBrief;
  assets?: {id:string;src:string;name:string}[];
  campaign?: CampaignBrief; generation?: { mode:'rules'|'model'; usage?: Record<string,number>; inputCharacters?:number; cached?:boolean }; needsReview?: boolean;
};
export type CampaignBrief = {brand:string;website:string;description:string;purpose:string;facts:string;action:string;ctaUrl:string;language:string;accent:string;logo:string;hero:string};
export type BrandProfile = Pick<CampaignBrief,'brand'|'website'|'description'|'accent'|'logo'|'hero'> & {id:string;updatedAt:string};
export type CopySlot = {id:string;role:'heading'|'body'|'cta'|'brand'|'footer'|'unsubscribe'|'navigation'|'marker'|'link';sample:string};
export type CopyPlan = {subject:string;preheader:string;slots:{id:string;text:string}[]};
export type ScopedOperation = {id:string;kind:'text'|'style';property:string;value:string};
export type ExportReport = {
  status: 'draft_needs_configuration' | 'ready_for_platform_test';
  bytes: number; unresolved: string[]; localImages: string[]; unsafeUrls: string[];
  hasScripts: boolean; hasMediaQueries: boolean; hasOutlookBranches: boolean;
  actualInboxTested: false; templateId: string; revision: number; demoContent: boolean;
};
