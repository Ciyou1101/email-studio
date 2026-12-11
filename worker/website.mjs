import {parseBrand} from '../server/brand-extract.mjs';
const cache=new Map();
export function publicWebsite(value){
  let url;try{url=new URL(value);}catch{throw Error('https_public_website_required');}
  if(url.protocol!=='https:'||url.username||url.password||url.port&&url.port!=='443')throw Error('https_public_website_required');
  const host=url.hostname.toLowerCase().replace(/^\[|\]$/g,'').replace(/\.$/,'');
  if(!host.includes('.')&&!host.includes(':')||/(?:^|\.)(localhost|local|internal|invalid|test)$/.test(host))throw Error('public_website_required');
  if(/^\d+(?:\.\d+){3}$/.test(host))throw Error('public_website_required');
  if(host.includes(':'))throw Error('public_website_required');
  url.hash='';return url;
}
async function limitedHtml(response){
  if(!response.body)throw Error('website_not_readable');let length=0;const chunks=[],reader=response.body.getReader();
  try{while(true){const{done,value}=await reader.read();if(done)break;length+=value.length;if(length>1500000){await reader.cancel();throw Error('website_too_large');}chunks.push(value);}}finally{reader.releaseLock();}
  const bytes=new Uint8Array(length);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length;}return new TextDecoder().decode(bytes);
}
export async function readWebsite(value,transport=fetch){
  let url=publicWebsite(value);const key=url.href;const hit=cache.get(key);if(hit&&Date.now()-hit.time<600000)return {...hit.value,cached:true};
  const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),22000);
  try{
    for(let redirects=0;redirects<=3;redirects++){
      const response=await transport(url.href,{redirect:'manual',signal:controller.signal,headers:{'User-Agent':'Mozilla/5.0 (compatible; EmailStudio-BrandReader/0.3)','Accept':'text/html'}});
      if([301,302,303,307,308].includes(response.status)){await response.body?.cancel();if(redirects===3)throw Error('website_redirect_limit');url=publicWebsite(new URL(response.headers.get('location')||'',url).href);continue;}
      if([401,403,429].includes(response.status)){await response.body?.cancel();throw Error('website_access_denied');}
      if(!response.ok||!response.headers.get('content-type')?.includes('text/html')){await response.body?.cancel();throw Error('website_not_readable');}
      const html=await limitedHtml(response);const data=parseBrand(html,url.href);
      if(!data.brand||/^(just a moment|access denied|verify you are human|attention required)/i.test(data.brand))throw Error('website_access_denied');
      const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(html));data.evidence.sha256=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
      if(cache.size>=20)cache.delete(cache.keys().next().value);cache.set(key,{time:Date.now(),value:data});return {...data,cached:false};
    }
    throw Error('website_redirect_limit');
  }catch(error){if(controller.signal.aborted)throw Error('website_timeout');if(/^(website_|public_website_|https_public_)/.test(error.message))throw error;throw Error('website_network_failed');}
  finally{clearTimeout(timer);}
}
