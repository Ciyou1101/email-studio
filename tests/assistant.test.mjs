import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeBrief,recommendTemplates,rulePlan,validatePlan,assertScopedOperations } from '../src/assistant-core.mjs';
import { requestFor,callModel,configuration,assistantMiddleware } from '../server/assistant.mjs';
import { extractBrand,publicAddress,readPublicSite,pinnedLookup } from '../server/site.mjs';
import { createServer } from 'node:http';
const brief=normalizeBrief({brand:'Demo Beauty',facts:'A cleanser with no added fragrance.\nUSD 19. Offer ends 2026-12-20.',purpose:'welcome',language:'en'});
const slots=[{id:'a',role:'heading',sample:'A sample headline'},{id:'b',role:'body',sample:'Sale 80% for everyone'},{id:'c',role:'body',sample:'A sample paragraph'},{id:'d',role:'cta',sample:'Shop now'},{id:'e',role:'unsubscribe',sample:'Unsubscribe'}];
test('minimal brief preserves facts, validates links, and recommends by purpose without a model',()=>{
 assert.equal(brief.ctaUrl,'');assert.throws(()=>normalizeBrief({brand:'Brand',facts:'Facts',ctaUrl:'javascript:alert(1)'}));
 const templates=[{id:'a',purpose:'notice',content_slots:10},{id:'b',purpose:'welcome',content_slots:15},{id:'c',purpose:'welcome',content_slots:150},{id:'d',purpose:'event'}];
 assert.deepEqual(recommendTemplates(templates,brief).map(t=>t.id),['b','c','a']);
 const plan=validatePlan(rulePlan(brief,slots),slots);assert.equal(plan.slots.find(s=>s.id==='b').text,'A cleanser with no added fragrance.');assert(!JSON.stringify(plan).includes('80%'));assert(plan.subject.includes('Demo Beauty'));
});
test('plans and scoped operations reject missing/duplicate IDs, foreign nodes and executable CSS',()=>{
 assert.throws(()=>validatePlan({subject:'x',preheader:'',slots:[{id:'a',text:'x'},{id:'a',text:'y'}]},slots));
 assert.throws(()=>assertScopedOperations([{id:'outside',kind:'text',value:'x'}],['inside']));
 for(const value of ['url(https://x)','red;display:none','expression(x)'])assert.throws(()=>assertScopedOperations([{id:'inside',kind:'style',property:'color',value}],['inside']));
});
test('model context contains only compact slots/confirmed brief and no images or conversation history',()=>{
 const input=requestFor('draft',{brief:{...brief,logo:'data:image/png;base64,PRIVATE',hero:'https://example.com/photo.jpg'},slots});
 assert(!input.prompt.includes('PRIVATE'));assert(!input.prompt.includes('photo.jpg'));assert(input.prompt.includes('USD 19'));assert(!input.prompt.includes('<table'));
 assert.equal(configuration({}).configured,false);
});
test('model transport validates structured result, records actual usage, caches repeated requests, handles refusal',async()=>{
 const env={EMAIL_AI_API_KEY:'test-only',EMAIL_AI_MODEL:'fixture-model',EMAIL_AI_BASE_URL:'https://fixture.example/v1'};let calls=0;
 const transport=async(url,options)=>{calls++;assert.equal(String(url),'https://fixture.example/v1/chat/completions');assert.equal(JSON.parse(options.body).store,false);return Response.json({choices:[{finish_reason:'stop',message:{content:JSON.stringify(rulePlan(brief,slots))}}],usage:{prompt_tokens:420,completion_tokens:190}});};
 const one=await callModel('draft',{brief,slots},env,transport);const two=await callModel('draft',{brief,slots},env,transport);assert.equal(calls,1);assert.equal(one.usage.prompt_tokens,420);assert.equal(two.cached,true);
 await assert.rejects(callModel('draft',{brief:{...brief,brand:'Other'},slots},env,async()=>Response.json({choices:[{finish_reason:'stop',message:{refusal:'refused'}}]})),/incomplete_or_refused/);
});
test('selection model cannot overwrite a layout container with text',async()=>{
 const env={EMAIL_AI_API_KEY:'test-only',EMAIL_AI_MODEL:'fixture-scope'};
 await assert.rejects(callModel('refine',{instruction:'shorter',nodes:[{id:'table',text:'',textEditable:false}]},env,async()=>Response.json({choices:[{finish_reason:'stop',message:{content:JSON.stringify({operations:[{id:'table',kind:'text',property:'',value:'replacement'}]})}}]})),/invalid_text_scope/);
});
test('website extractor reads static brand metadata; public reader rejects local networks',async()=>{
 const p=extractBrand('<title>Acme | Home</title><meta name="description" content="Original description"><meta name="theme-color" content="#765432"><img alt="logo" src="/logo.png"><meta property="og:image" content="/hero.jpg"><script>secret()</script>','https://brand.example/');
 assert.equal(p.brand,'Acme');assert.equal(p.logo,'https://brand.example/logo.png');assert.equal(p.accent,'#765432');assert(!p.description.includes('secret'));
 for(const ip of ['127.0.0.1','10.0.0.1','172.16.2.3','192.168.1.1','169.254.169.254','::1','::ffff:127.0.0.1','fc00::1'])assert.equal(publicAddress(ip),false,ip);
 assert.equal(publicAddress('8.8.8.8'),true);await assert.rejects(readPublicSite('https://127.0.0.1/'),/public_website/);
});
test('local middleware exposes no key and rejects cross-origin requests and oversized posts',async()=>{
 const handler=assistantMiddleware({});const server=createServer((req,res)=>void handler(req,res,()=>{res.statusCode=404;res.end();}));await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const origin='http://127.0.0.1:'+server.address().port;
 try{const status=await fetch(origin+'/api/status').then(r=>r.json());assert.equal(status.configured,false);assert(!('apiKey' in status));
 const cross=await fetch(origin+'/api/draft',{method:'POST',headers:{Origin:'https://evil.example','Content-Type':'application/json'},body:'{}'});assert.equal(cross.status,403);
 const missing=await fetch(origin+'/api/draft',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({brief,slots})}).then(r=>r.json());assert.equal(missing.error,'model_not_configured');
 const big=await fetch(origin+'/api/draft',{method:'POST',headers:{'Content-Type':'application/json'},body:' '.repeat(100001)}).then(r=>r.json());assert.equal(big.error,'request_too_large');
 }finally{await new Promise(resolve=>server.close(resolve));}
});
test('JSON-LD brand identity is retained while unrelated review and icon colors stay unconfirmed',()=>{
 const source='<title>Brand | Home</title><script type="application/ld+json">{"@graph":[{"@type":"Organization","name":"Brand","logo":"https://cdn.example/brand.svg"}]}</script><style>.review{color:#676986}.icon{fill:#ff6600}</style>';
 const p=extractBrand(source,'https://brand.example/');assert.equal(p.brand,'Brand');assert.equal(p.logo,'https://cdn.example/brand.svg');assert.equal(p.accent,'');assert.equal(p.hero,'');assert(p.evidence.missing.includes('accent'));
});

test('pinned website DNS lookup supports both Node address callback modes',()=>{
 const addresses=[{address:'8.8.8.8',family:4},{address:'2001:4860:4860::8888',family:6}];const lookup=pinnedLookup(addresses);
 lookup('brand.example',{all:true},(error,result)=>{assert.equal(error,null);assert.deepEqual(result,addresses);});
 lookup('brand.example',{},(error,address,family)=>{assert.equal(error,null);assert.equal(address,'8.8.8.8');assert.equal(family,4);});
});
