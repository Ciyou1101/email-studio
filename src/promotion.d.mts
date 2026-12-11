import type {CampaignBrief} from './types';
export const promotionTemplateId:string;
export type PromotionProduct={name:string;price?:string;image?:string;url?:string};
export type PromotionInput={brand:string;offer:string;terms?:string;action?:string;ctaUrl?:string;language?:string;products?:PromotionProduct[];logo?:string;accent?:string;website?:string;description?:string};
export function productGrid(products:PromotionProduct[],language?:string):string;
export function composePromotion(source:string,raw:PromotionInput):{html:string;subject:string;preheader:string;generation:{mode:'rules';usage:undefined;inputCharacters:number;cached:boolean};brief:CampaignBrief};
