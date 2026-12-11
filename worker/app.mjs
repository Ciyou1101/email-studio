import {configuration,callModel} from '../server/model.mjs';
import {readWebsite} from './website.mjs';
function json(value,status=200){return Response.json(value,{status,headers:{'Cache-Control':'no-store'}});}
async function readJson(request){if(!request.headers.get('content-type')?.startsWith('application/json'))throw Error('json_post_required');const size=Number(request.headers.get('content-length')||0);if(size>100000)throw Error('request_too_large');if(!request.body)throw Error('invalid_json');const reader=request.body.getReader(),decoder=new TextDecoder();let length=0,text='';try{while(true){const{done,value}=await reader.read();if(done)break;length+=value.length;if(length>100000){await reader.cancel();throw Error('request_too_large');}text+=decoder.decode(value,{stream:true});}text+=decoder.decode();}finally{reader.releaseLock();}try{return JSON.parse(text);}catch{throw Error('invalid_json');}}
export function createApp(assets,{transport}={}){return {
 async fetch(request,env={}){
  const url=new URL(request.url);const signedIn=request.headers.get('oai-authenticated-user-id');
  // Sites dispatch validates the account and owner-private audience before these headers reach us.
  if(!signedIn){if(url.pathname.startsWith('/api/'))return json({error:'sign_in_required'},401);return Response.redirect(new URL('/signin-with-chatgpt?return_to=%2F',url),302);}
  if(url.pathname.startsWith('/api/')){
    const origin=request.headers.get('origin');if(origin&&origin!==url.origin&&origin!==env.APP_ORIGIN)return json({error:'same_origin_required'},403);
    try{
      if(url.pathname==='/api/status'&&request.method==='GET')return json({...configuration(env),deployment:'hosted'});
      if(request.method!=='POST')return json({error:'json_post_required'},405);
      const input=await readJson(request);
      if(url.pathname==='/api/brand')return json(await readWebsite(input.url,transport));
      if(url.pathname==='/api/draft')return json(await callModel('draft',input,env,transport));
      if(url.pathname==='/api/refine')return json(await callModel('refine',input,env,transport));
      return json({error:'not_found'},404);
    }catch(error){const message=/^(model_|invalid_|brand_and_|https_public_|public_website_|website_|request_|json_post_)/.test(error.message)?error.message:'assistant_request_failed';return json({error:message},400);}
  }
  if(!['GET','HEAD'].includes(request.method))return new Response('Method not allowed',{status:405});
  const path=url.pathname==='/'?'/index.html':url.pathname;const asset=assets[path];if(!asset)return new Response('Not found',{status:404});
  // Keep bundled storage compressed, but let the hosting transport choose wire encoding.
  // Dispatch may normalize Content-Encoding; forwarding gzip bytes made HTML render as binary.
  const etag='"identity-v1-'+asset.etag.slice(1);
  if(request.headers.get('if-none-match')===etag)return new Response(null,{status:304,headers:{ETag:etag}});
  const body=request.method==='HEAD'?null:new Blob([Uint8Array.from(atob(asset.data),c=>c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Response(body,{headers:{'Content-Type':asset.type,'Cache-Control':path==='/index.html'?'no-store':'private,max-age=300',ETag:etag,'X-Content-Type-Options':'nosniff','Referrer-Policy':'same-origin'}});
 }
};}
