import {normalizeBrief} from './assistant-core.mjs';

export const designDirections=['auto','editorial','product','spotlight','concise'];
export function createPlanningDraft(brief,options={}){
 const campaign=normalizeBrief(brief);
 const choice=(value,values,fallback)=>values.includes(value)?value:fallback;
 const designBrief={version:1,step:choice(options.step,[0,1,2],0),direction:choice(options.direction,designDirections,'auto'),length:choice(options.length,['short','standard'],'standard'),imageMode:choice(options.imageMode,['auto','brand','generate','text'],'auto'),styleNotes:String(options.styleNotes||'').slice(0,1200),referenceId:String(options.referenceId||'').slice(0,100)};
 return {id:options.id||crypto.randomUUID(),title:campaign.brand,templateId:'__design_brief__',updatedAt:new Date().toISOString(),revision:Math.max(0,Number(options.revision)||0)+1,data:{},headComments:[],subject:'',preheader:'',outputLanguage:campaign.language,snapshots:[],campaign,designBrief,needsReview:true};
}
export function restorePlanningDraft(draft){
 if(!draft||draft.templateId!=='__design_brief__'||draft.designBrief?.version!==1||typeof draft.id!=='string'||!draft.id)throw Error('invalid_design_brief');
 return createPlanningDraft(draft.campaign,{...draft.designBrief,id:draft.id,revision:draft.revision});
}
