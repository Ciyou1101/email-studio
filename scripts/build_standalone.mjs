import { readFile, readdir, writeFile } from 'node:fs/promises';
import { resolve, join, extname } from 'node:path';
const root=resolve('.'); const dist=join(root,'dist');
const index=await readFile(join(dist,'index.html'),'utf8');
const scriptPath=index.match(/<script[^>]*src="([^"]+)"/)?.[1];
const cssPath=index.match(/<link[^>]*href="([^"]+\.css)"/)?.[1];
if(!scriptPath||!cssPath)throw Error('Run npm run build first');
const js=await readFile(join(dist,scriptPath),'utf8');
const css=(await readFile(join(dist,cssPath),'utf8')).replace(/@import\s+url\([^)]*\)\s*;/g,'').replace(/@import\s*["'][^"']+["']\s*;/g,'');
const resources={},assets={};
async function walk(dir){for(const entry of await readdir(dir,{withFileTypes:true})){const path=join(dir,entry.name);if(entry.isDirectory())await walk(path);else{const relative='/'+path.slice(join(root,'public').length+1).replaceAll('\\','/');const bytes=await readFile(path);const ext=extname(path);const mime={'.jpg':'image/jpeg','.png':'image/png','.json':'application/json','.html':'text/html'}[ext]||'text/plain';resources[relative]={base64:bytes.toString('base64'),mime};if(mime.startsWith('image/'))assets[relative]=`data:${mime};base64,${bytes.toString('base64')}`;}}}
await walk(join(root,'public'));
const bootstrap=`(()=>{const resources=${JSON.stringify(resources)};const assets=${JSON.stringify(assets)};window.__EMAIL_STUDIO_ASSETS__=assets;const nativeFetch=window.fetch.bind(window);window.fetch=async(input,options)=>{const raw=typeof input==='string'?input:input.url;let key;try{key=new URL(raw,location.href).pathname;}catch{return nativeFetch(input,options)}const item=resources[key];if(!item)return nativeFetch(input,options);const bytes=Uint8Array.from(atob(item.base64),x=>x.charCodeAt(0));if(item.mime==='text/html'){let text=new TextDecoder().decode(bytes);for(const [path,url] of Object.entries(assets))text=text.split(path).join(url);return new Response(text,{headers:{'content-type':item.mime}})}return new Response(bytes,{headers:{'content-type':item.mime}})};})();`;
const output=process.argv[2]||join(root,'..','Email-Studio-Internal-Preview.html');
const script=`data:text/javascript;base64,${Buffer.from(js).toString('base64')}`;
const notices=JSON.stringify(await readFile(join(root,'THIRD_PARTY_NOTICES.txt'),'utf8')).replaceAll('<','\\u003c');
await writeFile(output,`<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Email Studio · Internal Preview</title><style>${css}</style></head><body><div id="root"></div><script type="application/json" id="third-party-notices">${notices}</script><script>${bootstrap}</script><script type="module" src="${script}"></script></body></html>`);
console.log(JSON.stringify({file:output,embeddedResources:Object.keys(resources).length,networkRequired:false}));
