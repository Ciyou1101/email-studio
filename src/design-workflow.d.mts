import type {CampaignBrief,Draft,DesignBrief} from './types';
export const designDirections:DesignBrief['direction'][];
export function createPlanningDraft(brief:CampaignBrief,options?:Partial<DesignBrief>&{id?:string;revision?:number}):Draft;
export function restorePlanningDraft(draft:unknown):Draft;
