import type { CampaignBrief, CopyPlan, CopySlot } from './types';
import { normalizeBrief, rulePlan, validatePlan } from './assistant-core.mjs';
import {composePromotion} from './promotion.mjs';
import { resolveHtmlAssets } from './resources';
export async function api<T>(path:string,input?:unknown):Promise<T>{
  if(location.protocol==='file:')throw Error('offline_file');
  const controller=new AbortController();let timer:ReturnType<typeof setTimeout>|undefined;
  const work=(async()=>{
    const response=await fetch('/api/'+path,{...(input?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(input)}:{}),signal:controller.signal});
    if(!response.headers.get('content-type')?.includes('application/json'))throw Error('service_missing');
    const value=await response.json();if(!response.ok)throw Error(value.error||'service_unavailable');return value as T;
  })();
  try{return await Promise.race([work,new Promise<never>((_,reject)=>{timer=setTimeout(()=>{controller.abort();reject(Error('service_timeout'));},path==='status'?4000:path==='brand'?30000:65000);})]);}finally{if(timer)clearTimeout(timer);}
}
export type AssistantStatus={configured:boolean;model:string;websiteReader:boolean};
export function textSlots(source:string){
  const doc=new DOMParser().parseFromString(source,'text/html');
  doc.body.querySelectorAll('script,iframe,object,embed,form').forEach(x=>x.remove());
  doc.body.querySelectorAll('[style*="display:none"],[style*="display: none"]').forEach(el=>{if(!el.querySelector('img'))el.remove();});
  const walker=doc.createTreeWalker(doc.body,NodeFilter.SHOW_TEXT),nodes:Text[]=[];let node:Node|null;
  while((node=walker.nextNode()))if(node.textContent?.trim()&&!node.parentElement?.closest('style,script,noscript'))nodes.push(node as Text);
  const slots:CopySlot[]=[];
  nodes.forEach((text,index)=>{
    const parent=text.parentElement!,value=text.textContent!.trim(),link=parent.closest('a');
    let role:CopySlot['role']=/unsubscribe|取消訂閱|退订|取消订阅/i.test(value)?'unsubscribe':/copyright|all rights reserved|©|\baddress\b|@yourdomain|\b(?:ave|street|avenue|city|country|new york)\b/i.test(value)?'footer':/logo|brand/i.test(parent.className||'')?'brand':parent.closest('h1,h2,h3,h4,h5,h6')?'heading':link?(/home|about|contact|work|blog|shop|services/i.test(value)&&value.length<22?'navigation':'cta'):'body';
    if(parent.closest('.step-num')&&/^\d{1,2}$/.test(value))role='marker';
    if(link&&role==='cta'&&!link.style.backgroundColor&&!link.parentElement?.hasAttribute('bgcolor'))role='link';
    if(index===0&&link&&value.length<50&&!link.style.backgroundColor)role='brand';
    if(role==='body'&&value.length<160){let ancestor:HTMLElement|null=parent;while(ancestor&&ancestor!==doc.body){if(parseFloat(ancestor.style.fontSize)>=24){role='heading';break;}ancestor=ancestor.parentElement;}}
    if(index===0&&role==='body'&&value.length<50)role='brand';
    const span=doc.createElement('span');const id='copy-'+index;span.dataset.studioCopy=id;span.textContent=value;text.replaceWith(span);
    slots.push({id,role,sample:value.slice(0,400)});
  });return {doc,slots};
}
export async function composeDraft(source:string,input:CampaignBrief,useModel:boolean){
  const brief=normalizeBrief(input);if(source.includes('data-promo-template'))return composePromotion(source,{...brief,offer:brief.facts.split('\n')[0],terms:brief.facts.split('\n').slice(1).join('\n'),products:[]});
  const {doc,slots}=textSlots(source);
  const response=useModel?await api<{plan:CopyPlan;usage:Record<string,number>;inputCharacters:number;cached:boolean}>('draft',{brief:{...brief,logo:'',hero:''},slots}):{plan:rulePlan(brief,slots),usage:undefined,inputCharacters:0,cached:false};
  const plan=validatePlan(response.plan,slots);
  for(const slot of plan.slots){const el=doc.querySelector(`[data-studio-copy="${slot.id}"]`)!;el.textContent=slot.text;
    if(!slot.text){const p=el.parentElement;if(p&&/^(P|H[1-6]|LI)$/.test(p.tagName)&&!p.textContent?.trim()&&!p.querySelector('img'))p.remove();}
  }
  // Optional source rows disappear when the brief provides no content for them.
  for(const marker of doc.body.querySelectorAll('.step-num')){
    const group=marker.closest('table');
    if(group&&!([...group.querySelectorAll('[data-studio-copy]')].some(el=>slots.find(s=>s.id===el.getAttribute('data-studio-copy'))?.role!=='marker'&&el.textContent?.trim())))group.remove();
  }
  const remainingMarkers=[...doc.body.querySelectorAll('.step-num')];if(remainingMarkers.length===1)remainingMarkers[0].remove();
  for(const el of [...doc.body.querySelectorAll('a,div,table,tr,td,p,strong,span')].reverse()){
    if(!el.textContent?.trim()&&!el.querySelector('img,hr,[background],[style*="background-image"]'))el.remove();
  }
  // All links are explicit campaign choices. Never inherit sample destinations.
  for(const a of doc.body.querySelectorAll('a')){
    const slot=a.querySelector('[data-studio-copy]')?.getAttribute('data-studio-copy');
    const unsub=slots.find(s=>s.id===slot)?.role==='unsubscribe';
    a.setAttribute('href',unsub?'{{unsubscribe_url}}':brief.ctaUrl||'{{primary_cta_url}}');
    a.setAttribute('target','_blank');
    if(brief.accent&&a.textContent?.trim()&&!unsub){const container=a.closest('td');if(a.style.backgroundColor||container?.hasAttribute('bgcolor')||container?.style.backgroundColor){a.style.backgroundColor=brief.accent;a.style.color='#ffffff';if(container){container.style.backgroundColor=brief.accent;container.setAttribute('bgcolor',brief.accent);}}else a.style.color=brief.accent;}
  }
  const images=[...doc.body.querySelectorAll('img')];let logoUsed=false;
  for(const img of images){if((img.getAttribute('src')||'').includes('/mark.png')){
    if(img===images[0]){
      if(brief.logo){img.src=brief.logo;img.alt=brief.brand;img.style.maxWidth='140px';img.style.height='auto';logoUsed=true;}
      else {const name=doc.createElement('span');name.textContent=brief.brand;name.style.fontWeight='700';img.replaceWith(name);}
    }else if(Number(img.getAttribute('width'))<=32)img.remove();
  }else if(brief.hero){img.src=brief.hero;img.alt=brief.brand;}}
  if(brief.logo&&!logoUsed){
    const slot=slots.find(s=>s.role==='brand');const target=slot?doc.querySelector(`[data-studio-copy="${slot.id}"]`):null;
    const logo=doc.createElement('img');logo.src=brief.logo;logo.alt=brief.brand;logo.width=120;logo.style.cssText='display:block;max-width:140px;max-height:64px;width:auto;height:auto';
    if(target)target.replaceChildren(logo);else doc.body.prepend(logo);
  }
  if(brief.hero){for(const el of doc.body.querySelectorAll<HTMLElement>('[background],[style*="url("]')){if(el.hasAttribute('background'))el.setAttribute('background',brief.hero);if(el.style.backgroundImage)el.style.backgroundImage=`url("${brief.hero}")`;}}
  doc.documentElement.lang=brief.language;doc.title=plan.subject;
  // No source sample text is retained in ordinary editable text nodes. Conditional Outlook
  // markup still needs real-inbox review, independently of browser adaptation.
  return {html:resolveHtmlAssets('<!doctype html>'+doc.documentElement.outerHTML),subject:plan.subject,preheader:plan.preheader,generation:{mode:useModel?'model' as const:'rules' as const,usage:response.usage,inputCharacters:response.inputCharacters,cached:response.cached}};
}
