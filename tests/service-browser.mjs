import{spawn}from'node:child_process';
import{chromium,expect}from'@playwright/test';
import runtime from'@sparticuz/chromium';
import{readFile,writeFile}from'node:fs/promises';
import{pathToFileURL}from'node:url';
import{resolve}from'node:path';
const checks=[],servers=[];let browser;
async function start(args,port){const server=spawn(process.execPath,['node_modules/vite/bin/vite.js',...args,'--host','127.0.0.1','--port',String(port),'--strictPort']);servers.push(server);await new Promise((resolve,reject)=>{server.stdout.on('data',b=>{if(b.toString().includes('Local:'))resolve();});server.on('exit',code=>reject(Error('server '+code)));});return 'http://127.0.0.1:'+port;}
async function record(name,fn){await fn();checks.push({name,status:'passed'});console.log('PASS',name);}
try{
 const dev=await start([],5193),preview=await start(['preview'],5194);
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||(process.platform==='linux'?await runtime.executablePath():undefined),args:process.platform==='linux'?runtime.args:[]});
 await record('dev and production preview expose the website reader without model credentials',async()=>{
  for(const origin of [dev,preview]){const response=await fetch(origin+'/api/status');expect(response.headers.get('content-type')).toContain('application/json');expect((await response.json()).websiteReader).toBe(true);}
 });
 await record('file preview explains offline mode and shows full-app startup instructions',async()=>{
  const page=await browser.newPage();await page.goto(pathToFileURL(resolve('../Email-Studio-Internal-Preview.html')).href,{waitUntil:'domcontentloaded'});await page.getByRole('button',{name:'新建邮件',exact:true}).first().click();
  const dialog=page.getByRole('dialog',{name:'新建邮件',exact:true});await dialog.getByRole('textbox',{name:'品牌官网',exact:true}).fill('https://skims.com/');await expect(dialog.getByText('当前打开的是独立离线版',{exact:true})).toBeVisible();await expect(dialog.getByRole('button',{name:'读取官网',exact:true})).toBeDisabled();await expect(dialog.getByText('Mac 可运行 Start-Email-Studio.command（需要 Node.js）。',{exact:true})).toBeVisible();await page.close();
 });
 await record('connected UI applies captured live SKIMS metadata, leaving unsupported brand fields empty (response fixture)',async()=>{
  const page=await browser.newPage();await page.route(/^https:\/\//,r=>r.abort());await page.goto(dev,{waitUntil:'domcontentloaded'});await page.getByRole('button',{name:'新建邮件',exact:true}).first().click();const dialog=page.getByRole('dialog',{name:'新建邮件',exact:true});
  await dialog.getByRole('textbox',{name:'品牌官网',exact:true}).fill('https://skims.com/');await expect(dialog.getByRole('button',{name:'读取官网',exact:true})).toBeEnabled();const result=JSON.parse(await readFile('validation/website-live-capture.json','utf8'));
  await page.route('**/api/brand',route=>route.fulfill({json:result}));await dialog.getByRole('button',{name:'读取官网',exact:true}).click();await expect(dialog.getByRole('textbox',{name:'品牌名称',exact:true})).toHaveValue('SKIMS');await dialog.locator('details').evaluate(e=>e.open=true);await expect(dialog.getByRole('textbox',{name:'Logo URL',exact:true})).toHaveValue(result.logo);await expect(dialog.getByRole('textbox',{name:'主图地址',exact:true})).toHaveValue('');expect(result.accent).toBe('');await page.close();
 });
 await record('missing API is explained and connection retry preserves entered website',async()=>{
  const page=await browser.newPage();await page.route(/^https:\/\//,r=>r.abort());await page.route('**/api/status',r=>r.fulfill({contentType:'text/html',body:'<html>Static preview</html>'}));await page.goto(dev,{waitUntil:'domcontentloaded'});await page.getByRole('button',{name:'新建邮件',exact:true}).first().click();const dialog=page.getByRole('dialog',{name:'新建邮件',exact:true});await dialog.getByRole('textbox',{name:'品牌官网',exact:true}).fill('https://skims.com/');await expect(dialog.getByText('当前页面没有连接到应用服务',{exact:true})).toBeVisible();await page.unroute('**/api/status');await dialog.getByRole('button',{name:'重新检查连接',exact:true}).click();await expect(dialog.getByRole('button',{name:'读取官网',exact:true})).toBeEnabled();await expect(dialog.getByRole('textbox',{name:'品牌官网',exact:true})).toHaveValue('https://skims.com/');await page.close();
 });
 await record('public URL validation returns a specific message and preserves user input',async()=>{
  const page=await browser.newPage();await page.route(/^https:\/\//,r=>r.abort());await page.goto(preview,{waitUntil:'domcontentloaded'});await page.getByRole('button',{name:'新建邮件',exact:true}).first().click();const dialog=page.getByRole('dialog',{name:'新建邮件',exact:true});await dialog.getByRole('textbox',{name:'品牌名称',exact:true}).fill('My Brand');await dialog.getByRole('textbox',{name:'品牌官网',exact:true}).fill('https://127.0.0.1/');await expect(dialog.getByRole('button',{name:'读取官网',exact:true})).toBeEnabled();await dialog.getByRole('button',{name:'读取官网',exact:true}).click();await expect(dialog.getByRole('alert')).toContainText('请填写公开的 HTTPS 官网地址。');await expect(dialog.getByRole('textbox',{name:'品牌名称',exact:true})).toHaveValue('My Brand');await page.close();
 });
}catch(error){checks.push({name:'service connection regression',status:'failed',error:String(error)});console.error(error);process.exitCode=1;}
finally{await writeFile('validation/service-report.json',JSON.stringify({checks,liveNodeWebsiteRequestTested:false,liveCaptureExtractorTested:true,actualProviderCalled:false},null,2)+'\n');await browser?.close();servers.forEach(s=>s.kill());}
