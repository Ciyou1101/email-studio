import { lookup } from 'node:dns/promises';
import https from 'node:https';
import { isIP } from 'node:net';
import { load } from 'cheerio';
import { createHash } from 'node:crypto';
const cache=new Map();
export function publicAddress(ip){
  if(isIP(ip)===4){const a=ip.split('.').map(Number);return !(a[0]===0||a[0]===10||a[0]===127||a[0]>=224||a[0]===169&&a[1]===254||a[0]===172&&a[1]>=16&&a[1]<=31||a[0]===192&&[0,168].includes(a[1])||a[0]===100&&a[1]>=64&&a[1]<=127||a[0]===198&&[18,19,51].includes(a[1])||a[0]===203&&a[1]===0);}
  // Only ordinary globally routed IPv6; mapped/translated/local/multicast forms are excluded.
  return isIP(ip)===6 && /^[23][0-9a-f]{3}:/i.test(ip) && !/^2001:(?:0:|db8:)/i.test(ip);
}
export async function readPublicSite(value,redirects=0){
  const url=new URL(value);
  if(url.protocol!=='https:'||url.username||url.password||url.port&&url.port!=='443'||redirects>3)throw Error('https_public_website_required');
  const hostname=url.hostname.replace(/^\[|\]$/g,'');
  const addresses=isIP(hostname)?[{address:hostname,family:isIP(hostname)}]:await lookup(hostname,{all:true});
  if(!addresses.length||addresses.some(a=>!publicAddress(a.address)))throw Error('public_website_required');
  const first=addresses[0];
  const response=await new Promise((resolve,reject)=>{
    const req=https.get(url,{headers:{'User-Agent':'EmailStudio-BrandReader/0.2','Accept':'text/html'},lookup:(_h,_o,cb)=>cb(null,first.address,first.family),timeout:12000},res=>{
      if(res.statusCode>=300&&res.statusCode<400){res.resume();resolve({redirect:new URL(res.headers.location||'',url).href});return;}
      if(res.statusCode!==200||!String(res.headers['content-type']).includes('text/html')){res.resume();reject(Error('website_not_readable'));return;}
      let size=0;const chunks=[];res.on('data',b=>{size+=b.length;if(size>1000000){req.destroy(Error('website_too_large'));return;}chunks.push(b);});res.on('end',()=>resolve({html:Buffer.concat(chunks).toString('utf8'),url:url.href}));res.on('error',reject);
    });req.on('timeout',()=>req.destroy(Error('website_timeout')));req.on('error',reject);
  });
  return response.redirect?readPublicSite(response.redirect,redirects+1):response;
}
export function extractBrand(html,url){
  const $=load(html);$('script,style,noscript,iframe,form,nav,footer').remove();
  const absolute=value=>{try{const u=new URL(value,url);return u.protocol==='https:'?u.href:'';}catch{return '';}};
  const title=$('meta[property="og:site_name"]').attr('content')||$('title').text().split(/[|｜–—]/)[0].trim();
  const description=$('meta[name="description"]').attr('content')||$('meta[property="og:description"]').attr('content')||$('main p').first().text();
  const logo=$('img').filter((_,el)=>/logo/i.test([$(el).attr('alt'),$(el).attr('src'),$(el).attr('class')].join(' '))).first().attr('src');
  const hero=$('meta[property="og:image"]').attr('content');
  const theme=$('meta[name="theme-color"]').attr('content')||'';
  const colors=[...html.matchAll(/#[0-9a-f]{6}\b/gi)].map(x=>x[0].toLowerCase()).filter(x=>!/^#(?:ffffff|000000|f[0-9a-f]f[0-9a-f]f[0-9a-f])$/.test(x));
  const frequencies=new Map();for(const color of colors)frequencies.set(color,(frequencies.get(color)||0)+1);
  const accent=/^#[0-9a-f]{6}$/i.test(theme)?theme:[...frequencies].sort((a,b)=>b[1]-a[1])[0]?.[0]||'';
  return {brand:title.slice(0,100),website:url,description:String(description||'').trim().slice(0,1000),logo:logo?absolute(logo):'',hero:hero?absolute(hero):'',accent,evidence:{url,sha256:createHash('sha256').update(html).digest('hex'),method:'static_html_metadata',reviewRequired:true}};
}
export async function getBrand(url){const hit=cache.get(url);if(hit&&Date.now()-hit.time<600000)return {...hit.value,cached:true};const page=await readPublicSite(url),value=extractBrand(page.html,page.url);if(cache.size>=20)cache.delete(cache.keys().next().value);cache.set(url,{time:Date.now(),value});return {...value,cached:false};}
