import{readFile,readdir,writeFile,mkdir,rm,copyFile}from'node:fs/promises';
import{spawnSync}from'node:child_process';
import{gzipSync}from'node:zlib';
import{createHash}from'node:crypto';
import{extname,join}from'node:path';
function run(args,env={}){const result=spawnSync(process.execPath,args,{stdio:'inherit',env:{...process.env,...env}});if(result.status!==0)process.exit(result.status||1);}
await rm('dist',{recursive:true,force:true});
run(['node_modules/typescript/bin/tsc','-b']);
run(['node_modules/vite/bin/vite.js','build','--outDir','dist/client'],{VITE_EMAIL_STUDIO_HOSTED:'1'});
const catalog=JSON.parse(await readFile('public/catalog.json','utf8'));
const required=new Set(['/index.html','/catalog.json','/assets/credits.json',...catalog.templates.flatMap(t=>[t.html,t.source.license_path])]);
const assets={};
async function walk(dir){for(const f of await readdir(dir,{withFileTypes:true})){const path=join(dir,f.name);if(f.isDirectory())await walk(path);else{const key='/'+path.slice('dist/client/'.length);if(!required.has(key)&&!key.startsWith('/assets/'))continue;const bytes=await readFile(path);const type={'.html':'text/html;charset=utf-8','.json':'application/json','.js':'application/javascript','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp'}[extname(path)]||'text/plain;charset=utf-8';assets[key]={type,data:gzipSync(bytes,{level:9}).toString('base64'),etag:'"'+createHash('sha256').update(bytes).digest('hex')+'"'};}}}
await walk('dist/client');
await writeFile('worker/generated-assets.json',JSON.stringify(assets));
run(['node_modules/vite/bin/vite.js','build','--config','vite.worker.config.ts']);
await rm('dist/client',{recursive:true,force:true});await mkdir('dist/.openai',{recursive:true});await copyFile('.openai/hosting.json','dist/.openai/hosting.json');
console.log(JSON.stringify({kind:'private-worker',embeddedAssets:Object.keys(assets).length,templates:catalog.templates.length,workerBytes:(await readFile('dist/server/index.js')).length}));
