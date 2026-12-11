import {load} from 'cheerio/slim';
export function parseBrand(html,url){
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
  return {...value,evidence:{url,method:'static_html_metadata',reviewRequired:true,missing:['brand','description','logo','hero','accent'].filter(key=>!value[key])}};
}
