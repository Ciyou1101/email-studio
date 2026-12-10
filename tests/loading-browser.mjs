import {spawn} from 'node:child_process';
import {chromium,expect} from '@playwright/test';
import runtime from '@sparticuz/chromium';
import{writeFile}from'node:fs/promises';
const origin='http://127.0.0.1:5191';const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','--port','5191','--strictPort']);let browser;const checks=[];
const fixture=id=>({id,title:id,templateId:'cl-21',updatedAt:new Date().toISOString(),revision:0,data:{},headComments:[],subject:'',preheader:'',outputLanguage:'en',snapshots:[]});
async function record(name,fn){await fn();checks.push({name,status:'passed'});console.log('PASS',name);}
try{
 await new Promise((resolve,reject)=>{server.stdout.on('data',b=>{if(b.toString().includes('Local:'))resolve();});server.on('exit',code=>reject(Error('server '+code)));});
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||(process.platform==='linux'?await runtime.executablePath():undefined),args:process.platform==='linux'?runtime.args:[]});
 await record('old v1 tab cannot block gallery; session edits recover without deleting legacy drafts',async()=>{
  const context=await browser.newContext();await context.route(/^https:\/\//,r=>r.abort());
  const old=await context.newPage();await old.route(origin+'/holder',r=>r.fulfill({contentType:'text/html',body:'Legacy database holder'}));await old.goto(origin+'/holder');
  await old.evaluate(draft=>new Promise((resolve,reject)=>{const r=indexedDB.open('email-studio-v1',1);r.onupgradeneeded=()=>r.result.createObjectStore('drafts',{keyPath:'id'});r.onsuccess=()=>{window.legacyDB=r.result;const tx=r.result.transaction('drafts','readwrite');tx.objectStore('drafts').put(draft);tx.oncomplete=()=>resolve();};r.onerror=reject;}),fixture('Legacy draft'));
  const page=await context.newPage();await page.goto(origin,{waitUntil:'domcontentloaded'});
  await expect(page.locator('.template-card')).toHaveCount(40);await expect(page.locator('.storage-notice')).toBeVisible();await expect(page.locator('.loading-state')).toHaveCount(0);
  await page.evaluate(async draft=>{const storage=await import('/src/storage.ts');await storage.saveDraft(draft);if((await storage.listDrafts()).length!==1)throw Error('Session draft missing');},fixture('Session draft'));
  expect(await old.evaluate(()=>new Promise(resolve=>{const r=window.legacyDB.transaction('drafts','readonly').objectStore('drafts').getAll();r.onsuccess=()=>resolve(r.result.map(x=>x.id));}))).toEqual(['Legacy draft']);
  await old.close();await page.getByRole('button',{name:'重试本地保存',exact:true}).click();await expect(page.locator('.storage-notice')).toHaveCount(0);
  const ids=await page.evaluate(async()=>{const storage=await import('/src/storage.ts');return(await storage.listDrafts()).map(x=>x.id).sort();});expect(ids).toEqual(['Legacy draft','Session draft']);
  await page.reload({waitUntil:'domcontentloaded'});await expect(page.locator('.template-card')).toHaveCount(40);
  expect(await page.evaluate(async()=>{const s=await import('/src/storage.ts');return(await s.listDrafts()).map(x=>x.id).sort();})).toEqual(['Legacy draft','Session draft']);await context.close();
 });
 await record('denied IndexedDB still permits rules drafting and editable project export with a session-only notice',async()=>{
  const context=await browser.newContext();await context.route(/^https:\/\//,r=>r.abort());await context.addInitScript(()=>Object.defineProperty(window,'indexedDB',{get(){throw new DOMException('Denied','SecurityError');}}));
  const page=await context.newPage();await page.goto(origin,{waitUntil:'domcontentloaded'});await expect(page.locator('.template-card')).toHaveCount(40);await expect(page.locator('.storage-notice')).toBeVisible();
  await page.getByRole('button',{name:'新建邮件',exact:true}).first().click();const dialog=page.getByRole('dialog',{name:'新建邮件',exact:true});await dialog.getByRole('textbox',{name:'品牌名称',exact:true}).fill('Session Brand');await dialog.getByRole('textbox',{name:'活动内容',exact:true}).fill('Explore our product.');await dialog.getByRole('button',{name:'生成完整初稿',exact:true}).click();
  await expect(page.frameLocator('iframe.gjs-frame').getByText('Explore our product.',{exact:true})).toBeVisible();await expect(page.getByText('仅保留在当前标签页',{exact:true})).toBeVisible();
  await page.getByRole('button',{name:'导出',exact:true}).click();const wait=page.waitForEvent('download');await page.getByRole('button',{name:'可编辑项目（JSON）',exact:true}).click();expect((await wait).suggestedFilename()).toContain('.json');await context.close();
 });
 await record('one hanging preview does not delay the gallery and gets a bounded failure message',async()=>{
  const context=await browser.newContext();await context.route(/^https:\/\//,r=>r.abort());await context.route('**/templates/colorlib/1/adapted.html',async route=>{await new Promise(resolve=>setTimeout(resolve,11000));await route.abort().catch(()=>{});});
  const page=await context.newPage();await page.goto(origin,{waitUntil:'domcontentloaded'});await expect(page.locator('.template-card')).toHaveCount(40);await expect(page.locator('.loading-state')).toHaveCount(0);await expect(page.locator('.template-card').nth(1).locator('iframe')).toBeVisible();await expect(page.locator('.preview-warning')).toBeVisible({timeout:15000});await context.close();
 });
 await record('an IndexedDB open request with no events times out into session mode',async()=>{
  const context=await browser.newContext();await context.route(/^https:\/\//,r=>r.abort());await context.addInitScript(()=>Object.defineProperty(window,'indexedDB',{value:{open(){return {};}}}));
  const page=await context.newPage();await page.goto(origin,{waitUntil:'domcontentloaded'});await expect(page.locator('.template-card')).toHaveCount(40);await expect(page.locator('.storage-notice')).toBeVisible({timeout:5000});await context.close();
 });
}catch(error){checks.push({name:'loading recovery regression',status:'failed',error:String(error)});console.error(error);process.exitCode=1;}
finally{await writeFile('validation/loading-report.json',JSON.stringify({checks,actualInboxTested:false},null,2)+'\n');await browser?.close();server.kill();}
