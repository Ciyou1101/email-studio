import { isSafeUrl } from './core.mjs';

export const briefPurposes = ['welcome','promotion','launch','event','recovery','newsletter','service','notice','lifecycle'];
export function normalizeBrief(raw) {
  const clean=(v,n)=>String(v||'').trim().slice(0,n);
  const brief={brand:clean(raw.brand,100),website:clean(raw.website,500),description:clean(raw.description,1000),purpose:briefPurposes.includes(raw.purpose)?raw.purpose:'welcome',facts:clean(raw.facts,4000),action:clean(raw.action,80),ctaUrl:clean(raw.ctaUrl,500),language:['en','zh-TW','zh-HK','zh-CN'].includes(raw.language)?raw.language:'zh-TW',accent:/^#[\da-f]{6}$/i.test(raw.accent||'')?raw.accent:'',logo:clean(raw.logo,2500000),hero:clean(raw.hero,2500000)};
  if(!brief.brand || !brief.facts) throw Error('brand_and_facts_required');
  for(const key of ['website','ctaUrl']) if(brief[key]&&!isSafeUrl(brief[key])) throw Error('invalid_url');
  for(const key of ['logo','hero']) if(brief[key]&&!isSafeUrl(brief[key],true)) throw Error('invalid_image_url');
  return brief;
}
export function recommendTemplates(templates,brief) {
  const q=(brief.facts+' '+brief.description).toLowerCase();
  return templates.map((template,index)=>{
    let score=template.purpose===brief.purpose?100:0;
    if(brief.purpose==='promotion'&&template.purpose==='launch')score+=35;
    if(brief.purpose==='notice'&&template.purpose==='welcome')score+=25;
    for(const word of q.split(/[\s,，。;；]+/).filter(w=>w.length>2))if(JSON.stringify([template.industry,template.layout]).toLowerCase().includes(word))score+=5;
    // Prefer compact source layouts for the first automated draft; preserve alternatives.
    score+=Math.max(0,18-(template.content_slots||60)/6);
    if(!brief.hero){if(template.photo_count===0&&!template.has_hero_background)score+=20;else score-=Math.min(12,(template.photo_count||0)*4);}
    const beauty=/beauty|cosmetic|skin|makeup|美妆|美妝|肌膚|肌肤|護膚|护肤|潔面|洁面/.test(q);
    if(beauty&&/fashion|retail|时尚|時尚|零售/.test(JSON.stringify(template.industry).toLowerCase()))score+=10;
    if(template.validation?.export==='passed')score+=3;
    return {template,score,index};
  }).sort((a,b)=>b.score-a.score||a.index-b.index).slice(0,3).map(x=>x.template);
}
const labels={
  en:{welcome:['Welcome to','Start exploring','Your first step'],promotion:['Explore what’s on offer','View details','The details'],launch:['Discover what’s new','Discover more','A closer look'],event:['You’re invited','View event','About the event'],recovery:['Take another look','Explore again','Worth another look'],newsletter:['Your latest update','Read more','In this edition'],service:['Find your next step','Explore the service','How it works'],notice:['An update from','View details','What you need to know'],lifecycle:['A moment to celebrate','Explore more','For you'],unsubscribe:'Unsubscribe',brand:'From',more:'Explore the details and choose your next step.'},
  'zh-TW':{welcome:['歡迎加入','立即體驗','從這裡開始'],promotion:['這次值得關注的好消息','查看詳情','活動重點'],launch:['一起探索全新體驗','探索新品','新品亮點'],event:['邀請你一起參與','查看活動','活動內容'],recovery:['再來看看，有沒有適合你的選擇','立即探索','值得再看一眼'],newsletter:['本期值得一看的內容','閱讀更多','本期精選'],service:['找到適合你的下一步','了解服務','服務內容'],notice:['最新通知','查看詳情','你需要知道的事'],lifecycle:['一起慶祝這個時刻','查看詳情','為你準備'],unsubscribe:'取消訂閱',brand:'來自',more:'查看完整資訊，選擇適合你的下一步。'},
  'zh-HK':{welcome:['歡迎加入','立即體驗','由這裡開始'],promotion:['今次值得留意的好消息','查看詳情','活動重點'],launch:['一同探索全新體驗','探索新品','新品亮點'],event:['邀請你一同參與','查看活動','活動內容'],recovery:['再來看看，找到適合你的選擇','立即探索','值得再看一眼'],newsletter:['今期值得一看的內容','閱讀更多','今期精選'],service:['找到適合你的下一步','了解服務','服務內容'],notice:['最新通知','查看詳情','你需要知道的事'],lifecycle:['一同慶祝這個時刻','查看詳情','為你準備'],unsubscribe:'取消訂閱',brand:'來自',more:'查看完整資訊，選擇適合你的下一步。'},
  'zh-CN':{welcome:['欢迎加入','立即体验','从这里开始'],promotion:['这次值得关注的好消息','查看详情','活动重点'],launch:['一起探索全新体验','探索新品','新品亮点'],event:['邀请你一起参与','查看活动','活动内容'],recovery:['再来看看，找到适合你的选择','立即探索','值得再看一眼'],newsletter:['本期值得一看的内容','阅读更多','本期精选'],service:['找到适合你的下一步','了解服务','服务内容'],notice:['最新通知','查看详情','你需要知道的事'],lifecycle:['一起庆祝这个时刻','查看详情','为你准备'],unsubscribe:'取消订阅',brand:'来自',more:'查看完整信息，选择适合你的下一步。'}
};
export function rulePlan(brief,slots) {
  const l=labels[brief.language]||labels['zh-TW'],p=l[brief.purpose],facts=brief.facts.split(/\n+/).map(x=>x.trim()).filter(Boolean);
  let body=0,heading=0,cta=0;
  const title=brief.purpose==='welcome'?`${p[0]} ${brief.brand}`:`${brief.brand}｜${p[0]}`;
  return {subject:title,preheader:facts[0].slice(0,140),slots:slots.map(s=>({id:s.id,text:s.role==='brand'?brief.brand:s.role==='unsubscribe'?l.unsubscribe:s.role==='footer'?`${l.brand} ${brief.brand}`:s.role==='marker'?s.sample:s.role==='cta'?(cta++===0?(brief.action||p[1]):''):s.role==='heading'?(heading++===0?title:(body<facts.length?p[2]:'')):s.role==='navigation'||s.role==='link'?'':(facts[body++]||'')}))};
}
export function validatePlan(plan,slots) {
  if(!plan||typeof plan.subject!=='string'||typeof plan.preheader!=='string'||!Array.isArray(plan.slots)||plan.slots.length!==slots.length)throw Error('invalid_plan');
  const ids=new Set(slots.map(s=>s.id)),seen=new Set();
  for(const s of plan.slots){if(!ids.has(s.id)||seen.has(s.id)||typeof s.text!=='string'||s.text.length>1200)throw Error('invalid_slot');seen.add(s.id);}
  if(plan.subject.length>200||plan.preheader.length>300)throw Error('invalid_metadata');
  return plan;
}
export function assertScopedOperations(operations,allowedIds) {
  if(!Array.isArray(operations)||operations.length>60)throw Error('invalid_operations');
  const props=new Set(['color','background-color','font-size','line-height','padding','width','border-radius','text-align']);
  for(const op of operations){
    if(!allowedIds.includes(op.id)||!['text','style'].includes(op.kind)||typeof op.value!=='string'||op.value.length>1600)throw Error('invalid_operation_scope');
    if(op.kind==='style'&&(!props.has(op.property)||/[;{}<>]|url\s*\(|expression|javascript/i.test(op.value)))throw Error('invalid_style_operation');
    if(op.kind==='style'&&op.value.length>100)throw Error('invalid_style_value');
  }return operations;
}
