import type { CampaignBrief, Template, CopySlot, CopyPlan, ScopedOperation } from './types';
export const briefPurposes: string[];
export function normalizeBrief(raw: Partial<CampaignBrief>): CampaignBrief;
export function recommendTemplates(templates:Template[],brief:CampaignBrief):Template[];
export function rulePlan(brief:CampaignBrief,slots:CopySlot[]):CopyPlan;
export function validatePlan(plan:unknown,slots:CopySlot[]):CopyPlan;
export function assertScopedOperations(ops:unknown,allowedIds:string[]):ScopedOperation[];
