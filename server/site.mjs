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
export function pinnedLookup(addresses){return(_hostname,options,callback)=>{if(options?.all)callback(null,addresses);else callback(null,addresses[0].address,addresses[0].family);};}
export async function readPublicSite(value,redirects=0){
  const url=new URL(value);
  if(url.protocol!=='https:'||url.username||url.password||url.port&&url.port!=='443'||redirects>3)throw Error('https_public_website_required');
  const hostname=url.hostname.replace(/^\[|\]$/g,'');
  let addresses;try{addresses=isIP(hostname)?[{address:hostname,family:isIP(hostname)}]:await Promise.race([lookup(hostname,{all:true}),new Promise((_,reject)=>{const timer=setTimeout(()=>reject(Error('website_dns_timeout')),5000);timer.unref();})]);}catch{throw Error('website_dns_failed');}
  if(!addresses.length||addresses.some(a=>!publicAddress(a.address)))throw Error('public_website_required');
  const response=await new Promise((resolve,reject)=>{
    const req=https.get(url,{headers:{'User-Agent':'Mozilla/5.0 (compatible; EmailStudio-BrandReader/0.2)','Accept':'text/html'},lookup:pinnedLookup(addresses),timeout:12000},res=>{
      if(res.statusCode>=300&&res.statusCode<400){res.resume();resolve({redirect:new URL(res.headers.location||'',url).href});return;}
      if(res.statusCode!==200||!String(res.headers['content-type']).includes('text/html')){res.resume();reject(Error([401,403,429].includes(res.statusCode)?'website_access_denied':'website_not_readable'));return;}
      let size=0;const chunks=[];res.on('data',b=>{size+=b.length;if(size>1000000){req.destroy(Error('website_too_large'));return;}chunks.push(b);});res.on('end',()=>resolve({html:Buffer.concat(chunks).toString('utf8'),url:url.href}));res.on('error',reject);
    });req.on('timeout',()=>req.destroy(Error('website_timeout')));req.on('error',reject);
  });
  return response.redirect?readPublicSite(response.redirect,redirects+1):response;
}
export function extractBrand(html,url){
  const $=load(html);const organizations=[];
  function visit(value,depth=0){if(depth>6||!value||typeof value!=='object')return;if(Array.isArray(value)){value.slice(0,100).forEach(v=>visit(v,depth+1));return;}const type=[value['@type']].flat();if(type.some(t=>t==='Organization'||t==='Brand'))organizations.push(value);if(value['@graph'])visit(value['@graph'],depth+1);}
  $('script[type="application/ld+json"]').each((_,el)=>{const text=$(el).text();if(text.length<=100000)try{visit(JSON.parse(text));}catch{}});
  $('script,style,noscript,iframe,form,nav,footer').remove();
  const absolute=value=>{try{const u=new URL(value,url);return u.protocol==='https:'&&!u.username&&!u.password?u.href:'';}catch{return '';}};
  const org=organizations[0]||{};
  const title=$('meta[property="og:site_name"]').attr('content')||org.name||$('title').text().split(/[|｜–—]/)[0].trim();
  const description=$('meta[name="description"]').attr('content')||$('meta[property="og:description"]').attr('content')||org.description||$('main p').first().text();
  const orgLogo=typeof org.logo==='string'?org.logo:org.logo?.url||org.logo?.contentUrl;
  const logo=orgLogo||$('img').filter((_,el)=>/logo/i.test([$(el).attr('alt'),$(el).attr('src'),$(el).attr('class')].join(' '))).first().attr('src');
  const hero=$('meta[property="og:image"]').attr('content');
  const theme=$('meta[name="theme-color"]').attr('content')||'';
  // Arbitrary colors in product pictures, review widgets and SVG icons are not brand colors.
  const brandColor=html.match(/--(?:brand|primary|accent)(?:-colou?r)?\s*:\s*(#[0-9a-f]{6})\b/i)?.[1];
  const accent=/^#[0-9a-f]{6}$/i.test(theme)?theme:brandColor||'';
  const value={brand:String(title).slice(0,100),website:url,description:String(description||'').trim().slice(0,1000),logo:logo?absolute(logo):'',hero:hero?absolute(hero):'',accent};
  return {...value,evidence:{url,sha256:createHash('sha256').update(html).digest('hex'),method:'static_html_metadata',reviewRequired:true,missing:['brand','description','logo','hero','accent'].filter(key=>!value[key])}};
}

export async function getBrand(url){const hit=cache.get(url);if(hit&&Date.now()-hit.time<600000)return {...hit.value,cached:true};const page=await readPublicSite(url),value=extractBrand(page.html,page.url);if(cache.size>=20)cache.delete(cache.keys().next().value);cache.set(url,{time:Date.now(),value});return {...value,cached:false};}
