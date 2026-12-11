import { spawn } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { chromium, expect } from '@playwright/test';
import runtime from '@sparticuz/chromium';
import JSZip from 'jszip';

const origin='http://127.0.0.1:5177';
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','--host','127.0.0.1','--port','5177','--strictPort'],{stdio:['ignore','pipe','pipe']});
const logs=[];server.stderr.on('data',b=>logs.push(b.toString()));
await new Promise((resolve,reject)=>{server.stdout.on('data',b=>{if(b.toString().includes('Local:'))resolve();});server.on('error',reject);server.on('exit',code=>reject(Error('Server exited '+code+' '+logs.join(''))));});
await mkdir('validation',{recursive:true});
let browser;const checks=[];const renders=[];const errors=[];
async function record(name,fn){await fn();checks.push({name,status:'passed'});console.log('PASS',name);}
try{
  browser=await chromium.launch({headless:true,...(process.platform==='linux'?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH || await runtime.executablePath(),args:runtime.args}:{})});
  const context=await browser.newContext({viewport:{width:1440,height:1000},acceptDownloads:true});
  const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
  const catalog=JSON.parse(await readFile('catalog/index.json','utf8'));
  await page.goto(origin);await page.locator('.template-card').first().waitFor();
  if(!process.env.FLOW_ONLY){
  await record('complete source-backed templates appear in the bilingual searchable gallery',async()=>{
    await expect(page.locator('.template-card')).toHaveCount(catalog.templates.length);
    await page.getByRole('button',{name:'English',exact:true}).click();
    await expect(page.getByRole('button',{name:'All templates',exact:true})).toBeVisible();
    await page.getByRole('button',{name:'Newsletter',exact:true}).click();await expect(page.locator('.template-card')).toHaveCount(catalog.templates.filter(t=>t.purpose==='newsletter').length);
    await page.getByRole('button',{name:'简体中文',exact:true}).click();
    await page.getByRole('button',{name:'全部模板',exact:true}).click();
    await page.getByRole('textbox',{name:'搜索模板、布局或行业…'}).fill('旅游');await expect(page.locator('.template-card')).toHaveCount(catalog.templates.filter(t=>JSON.stringify([t.industry,t.layout]).includes('旅游')).length);
    await page.getByRole('textbox',{name:'搜索模板、布局或行业…'}).fill('新用户欢迎邮件');await expect(page.locator('.template-card')).toHaveCount(catalog.templates.filter(t=>t.purpose==='welcome').length);
    await page.getByRole('textbox',{name:'搜索模板、布局或行业…'}).fill('');
    await page.screenshot({path:'validation/library.png',fullPage:true});
  });
  await page.getByRole('button',{name:'开始改造',exact:true}).first().click();
  await page.waitForFunction(()=>document.querySelectorAll('.layer-item').length>0);
  const canvas=page.frameLocator('iframe.gjs-frame');
  await record('source layout retains 600px container and actual text styling on import',async()=>{
    const heading=canvas.getByText('We Serve Healthy & Delicious Foods',{exact:true});
    await expect(heading).toBeVisible();
    const style=await heading.evaluate(el=>({fontSize:getComputedStyle(el).fontSize,width:el.closest('[data-studio-section]')?.getBoundingClientRect().width}));
    expect(parseFloat(style.fontSize)).toBeGreaterThanOrEqual(28);expect(style.width).toBeLessThanOrEqual(602);
    await page.screenshot({path:'validation/editor.png',fullPage:true});
  });
  await record('text edits update the shared canvas and undo/redo restores content',async()=>{
    await canvas.getByText('We Serve Healthy & Delicious Foods',{exact:true}).click();
    const input=page.getByRole('textbox',{name:'文字内容',exact:true});
    await input.fill('A thoughtful new beginning');
    await expect(canvas.getByText('A thoughtful new beginning',{exact:true})).toBeVisible();
    await page.getByRole('button',{name:'撤销',exact:true}).click();
    await expect(canvas.getByText('We Serve Healthy & Delicious Foods',{exact:true})).toBeVisible();
    await page.getByRole('button',{name:'重做',exact:true}).click();
    await expect(canvas.getByText('A thoughtful new beginning',{exact:true})).toBeVisible();
  });
  await record('image replacement and width edit persist while editing another element',async()=>{
    const logo=canvas.getByRole('img',{name:'Sample brand mark',exact:true}).first();await logo.click();
    await page.getByRole('textbox',{name:'替代文字',exact:true}).fill('Internal team logo');
    await page.getByRole('button',{name:'替换图片',exact:true}).last().click();await page.getByRole('textbox',{name:'替换图片链接',exact:true}).fill('/assets/detail.png');await page.getByRole('button',{name:'确认替换',exact:true}).click();
    await page.getByRole('button',{name:'样式',exact:true}).click();
    await page.getByRole('textbox',{name:'宽度',exact:true}).fill('77px');
    await page.getByRole('button',{name:'内容',exact:true}).click();
    await canvas.getByText('A thoughtful new beginning',{exact:true}).click();
    await page.getByRole('textbox',{name:'文字内容',exact:true}).fill('A thoughtful new beginning, together');
    const updated=canvas.getByRole('img',{name:'Internal team logo',exact:true});
    await expect(updated).toHaveAttribute('src','/assets/detail.png');
    await expect(updated).toHaveAttribute('width','77');
  });
  await record('dragging a layer changes source section order',async()=>{
    const ids=await canvas.locator('[data-studio-section]').evaluateAll(els=>els.map(el=>el.id));
    await page.locator('.layer-item').nth(2).dragTo(page.locator('.layer-item').nth(1));
    const moved=await canvas.locator('[data-studio-section]').evaluateAll(els=>els.map(el=>el.id));
    expect(moved[1]).toBe(ids[2]);expect(moved[2]).toBe(ids[1]);
  });
  await record('section duplicate/delete and block insertion are real document edits',async()=>{
    const n=await page.locator('.layer-item').count();
    await page.locator('.layer-item').nth(2).locator(':scope > button').click();
    await page.getByRole('button',{name:'复制',exact:true}).click();await expect(page.locator('.layer-item')).toHaveCount(n+1);
    await page.getByRole('button',{name:'删除',exact:true}).click();await expect(page.locator('.layer-item')).toHaveCount(n);
    await page.getByRole('button',{name:'添加模块',exact:true}).click();await page.getByRole('button',{name:'双栏',exact:true}).click();
    await page.getByRole('button',{name:'图层',exact:true}).click();await expect(page.locator('.layer-item')).toHaveCount(n+1);
  });
  await record('saved versions recover edited content and mobile device mode changes the canvas',async()=>{
    await page.getByRole('button',{name:'版本历史',exact:true}).click();
    await page.getByRole('textbox',{name:'版本名称',exact:true}).fill('Before rewrite');await page.getByRole('button',{name:'保存版本',exact:true}).click();
    await expect(page.getByText('Before rewrite',{exact:true})).toBeVisible();await page.getByRole('button',{name:'关闭',exact:true}).click();
    await canvas.getByText('A thoughtful new beginning, together',{exact:true}).click();
    await page.getByRole('textbox',{name:'文字内容',exact:true}).fill('Temporary rewrite');
    await page.getByRole('button',{name:'版本历史',exact:true}).click();await page.getByRole('button',{name:'恢复',exact:true}).click();await page.getByRole('button',{name:'关闭',exact:true}).click();
    await expect(canvas.getByText('A thoughtful new beginning, together',{exact:true})).toBeVisible();
    await page.getByRole('button',{name:'手机',exact:true}).click();
    await expect(page.locator('.canvas-meta').getByText('375 px',{exact:true})).toBeVisible();
    await expect.poll(()=>canvas.locator('body').evaluate(el=>el.clientWidth)).toBe(375);
    await page.screenshot({path:'validation/editor-mobile.png',fullPage:true});
    await page.getByRole('button',{name:'桌面',exact:true}).click();
  });
  let project;
  await record('HTML and ZIP exports preserve edits, licenses, assets and honest draft status',async()=>{
    await page.getByRole('button',{name:'导出',exact:true}).click();await page.getByRole('dialog',{name:'导出',exact:true}).waitFor();
    await expect(page.getByText('草稿 · 配置待补齐',{exact:true})).toBeVisible();
    const htmlWait=page.waitForEvent('download');await page.getByRole('button',{name:'下载 HTML',exact:true}).click();const htmlDownload=await htmlWait;
    const html=await readFile(await htmlDownload.path(),'utf8');
    expect(html.includes('A thoughtful new beginning, together')).toBe(true);expect(html.includes('77px')).toBe(true);expect(html.includes('Permission is hereby granted')).toBe(true);expect(html.includes('{{primary_cta_url}}')).toBe(true);expect(html.includes('@media')).toBe(true);
    expect((html.match(/<body\b/gi)||[]).length).toBe(1);
    expect(html).not.toContain('data-gjs-type');
    await writeFile('validation/sample-export.html',html);
    const projectWait=page.waitForEvent('download');await page.getByRole('button',{name:'可编辑项目（JSON）',exact:true}).click();project=await readFile(await (await projectWait).path(),'utf8');
    const zipWait=page.waitForEvent('download');await page.getByRole('button',{name:'HTML＋配图（ZIP）',exact:true}).click();const zipBytes=await readFile(await (await zipWait).path());
    const zip=await JSZip.loadAsync(zipBytes);expect(zip.file('email.html')).toBeTruthy();expect(zip.file('LICENSE-source.txt')).toBeTruthy();
    expect(Object.keys(zip.files).filter(x=>x.startsWith('assets/')&&!zip.files[x].dir).length).toBeGreaterThan(0);
    const report=JSON.parse(await zip.file('configuration-report.json').async('string'));expect(report.actualInboxTested).toBe(false);expect(report.status).toBe('draft_needs_configuration');
    await page.getByRole('button',{name:'关闭',exact:true}).click();
  });
  await record('draft survives a reload and project backup imports into a separate draft',async()=>{
    await page.getByRole('button',{name:'返回模板库',exact:true}).click();await page.reload();
    await page.getByRole('button',{name:/我的草稿/}).click();await page.getByRole('button',{name:'继续编辑',exact:true}).first().click();
    await expect(canvas.getByText('A thoughtful new beginning, together',{exact:true})).toBeVisible();
    await page.getByRole('button',{name:'返回模板库',exact:true}).click();await page.getByRole('button',{name:/模板库/}).click();
    await page.locator('input[type=file]').setInputFiles({name:'project.json',mimeType:'application/json',buffer:Buffer.from(project)});
    await expect(canvas.getByText('A thoughtful new beginning, together',{exact:true})).toBeVisible();
    await expect(page.getByRole('textbox',{name:'草稿名称',exact:true})).toHaveValue(/导入/);
    await page.getByRole('button',{name:'返回模板库',exact:true}).click();
  });


  }
  await record('three-field brief creates a complete localized draft and saves reusable brand details',async()=>{
    await page.getByRole('button',{name:'新建邮件',exact:true}).first().click();
    const dialog=page.getByRole('dialog',{name:'新建邮件',exact:true});
    await dialog.getByRole('textbox',{name:'品牌名称',exact:true}).fill('Atelier Demo');
    await dialog.getByRole('textbox',{name:'活动内容',exact:true}).fill('低刺激潔面產品，不添加香精。\n首款潔面乳 USD 19，提供產品詳情與使用方法。');
    await expect(dialog.locator('.recommend-card')).toHaveCount(3);
    await expect(dialog.getByText('规则填稿模式',{exact:true})).toBeVisible();
    await page.screenshot({path:'validation/quick-start.png',fullPage:true});
    await dialog.getByRole('button',{name:'生成完整初稿',exact:true}).click();
    await page.waitForFunction(()=>document.querySelectorAll('.layer-item').length>0);
    const frame=page.frameLocator('iframe.gjs-frame');
    await expect(frame.getByText('低刺激潔面產品，不添加香精。',{exact:true})).toBeVisible();
    await expect(frame.getByText('首款潔面乳 USD 19，提供產品詳情與使用方法。',{exact:true})).toBeVisible();
    await expect(page.getByText('规则草稿 · 待核对',{exact:true})).toBeVisible();
    const body=await frame.locator('body').innerText();expect(body).not.toContain('Donation');
    expect(await frame.locator('img').count()).toBe(0);expect(await frame.locator('.step-num').count()).toBe(0);
    expect(await frame.getByText('Atelier Demo',{exact:true}).count()).toBeGreaterThan(0);
    await page.screenshot({path:'validation/generated-draft.png',fullPage:true});
    await page.getByRole('button',{name:'导出',exact:true}).click();
    const wait=page.waitForEvent('download');await page.getByRole('button',{name:'下载 HTML',exact:true}).click();
    const html=await readFile(await(await wait).path(),'utf8');expect(html).toContain('USD 19');expect(html).toContain('lang="zh-TW"');expect(html).toContain('{{primary_cta_url}}');
    await page.getByRole('button',{name:'关闭',exact:true}).click();await page.getByRole('button',{name:'返回模板库',exact:true}).click();
    await page.getByRole('button',{name:'新建邮件',exact:true}).first().click();
    const next=page.getByRole('dialog',{name:'新建邮件',exact:true});
    await next.getByRole('combobox',{name:'选择已保存品牌',exact:true}).selectOption({label:'Atelier Demo'});
    await expect(next.getByRole('textbox',{name:'品牌名称',exact:true})).toHaveValue('Atelier Demo');
    await expect(next.getByRole('textbox',{name:'活动内容',exact:true})).toHaveValue('');
    await next.getByRole('button',{name:'关闭',exact:true}).click();
  });
  await record('AI interface uses compact slots, scopes changes, protects newer edits and restores a pre-AI version (mock model)',async()=>{
    let draftRequest,refineRequest;
    await page.route('**/api/status',route=>route.fulfill({json:{configured:true,model:'mock-only',websiteReader:true}}));
    await page.route('**/api/draft',async route=>{
      draftRequest=route.request().postDataJSON();
      const {rulePlan}=await import('../src/assistant-core.mjs');const plan=rulePlan(draftRequest.brief,draftRequest.slots);
      const main=plan.slots.find(x=>draftRequest.slots.find(s=>s.id===x.id)?.role==='heading');if(main)main.text='A model-assisted welcome';
      await route.fulfill({json:{plan,usage:{prompt_tokens:700,completion_tokens:260},inputCharacters:JSON.stringify(draftRequest).length,cached:false}});
    });
    await page.route('**/api/refine',async route=>{
      refineRequest=route.request().postDataJSON();const node=refineRequest.nodes.find(n=>n.textEditable);
      await route.fulfill({json:{operations:[{id:node.id,kind:'text',property:'',value:'A more focused welcome'}],usage:{prompt_tokens:210,completion_tokens:60},cached:false}});
    });
    await page.getByRole('button',{name:'新建邮件',exact:true}).first().click();
    const dialog=page.getByRole('dialog',{name:'新建邮件',exact:true});
    await dialog.getByRole('textbox',{name:'品牌名称',exact:true}).fill('Different Brand');
    await dialog.getByRole('textbox',{name:'活动内容',exact:true}).fill('Discover our new service.\nAn introduction to the product.');
    await dialog.locator('details').evaluate(el=>{el.open=true;});await dialog.getByRole('textbox',{name:'Logo URL',exact:true}).fill('/assets/mark.png');
    await expect(dialog.getByText('AI 文案＋源码排版',{exact:true})).toBeVisible();
    await dialog.getByRole('button',{name:'生成完整初稿',exact:true}).click();await page.waitForFunction(()=>document.querySelectorAll('.layer-item').length>0);
    const frame=page.frameLocator('iframe.gjs-frame');
    const heading=frame.getByText('A model-assisted welcome',{exact:true});await expect(heading).toBeVisible();
    await expect(frame.getByRole('img',{name:'Different Brand',exact:true})).toBeVisible();
    expect(draftRequest.brief.logo).toBe('');expect(draftRequest.slots.length).toBeGreaterThan(3);expect(JSON.stringify(draftRequest)).not.toContain('<table');
    await heading.click();await page.getByRole('button',{name:'AI 助手',exact:true}).click();
    await page.getByRole('textbox',{name:'修改要求',exact:true}).fill('Make this heading more direct.');
    await page.getByRole('button',{name:'生成修改建议',exact:true}).click();await expect(page.locator('.ai-proposal')).toBeVisible();
    expect(refineRequest.nodes.length).toBeLessThan(15);expect(refineRequest.instruction).toContain('heading');
    await page.getByRole('textbox',{name:'文字内容',exact:true}).fill('A newer manual heading');
    await expect(page.getByRole('button',{name:'应用修改',exact:true})).toBeDisabled();
    await page.getByRole('button',{name:'生成修改建议',exact:true}).click();await expect(page.locator('.ai-proposal')).toBeVisible();
    await page.getByRole('button',{name:'应用修改',exact:true}).click();await expect(frame.getByText('A more focused welcome',{exact:true})).toBeVisible();
    await expect(frame.getByText('An introduction to the product.',{exact:true})).toBeVisible();
    await page.getByRole('button',{name:'版本历史',exact:true}).click();
    const history=page.getByRole('dialog',{name:'版本历史',exact:true});await expect(history.getByText('AI 修改前',{exact:true})).toBeVisible();
    await history.getByRole('button',{name:'恢复',exact:true}).first().click();await history.getByRole('button',{name:'关闭',exact:true}).click();
    await expect(frame.getByText('A newer manual heading',{exact:true})).toBeVisible();
    await page.getByRole('button',{name:'返回模板库',exact:true}).click();
    await page.unroute('**/api/status');await page.unroute('**/api/draft');await page.unroute('**/api/refine');
  });
  // Verify every actual source-backed template, including export through the real UI.
  for(const template of (process.env.QUICK_ONLY?[]:catalog.templates)){
    await page.locator('.template-card').filter({has:page.getByRole('heading',{name:template.title['zh-CN'],exact:true})}).getByRole('button',{name:'开始改造',exact:true}).last().click();
    await page.waitForFunction(()=>document.querySelectorAll('.layer-item').length>0);
    const frame=page.frameLocator('iframe.gjs-frame');
    const desktop=await frame.locator('body').evaluate(el=>({width:el.clientWidth,contentWidth:el.scrollWidth,text:el.innerText.length,images:[...el.querySelectorAll('img')].filter(i=>!i.complete||!i.naturalWidth).length}));
    await page.getByRole('button',{name:'导出',exact:true}).click();await page.getByRole('dialog',{name:'导出',exact:true}).waitFor();
    const wait=page.waitForEvent('download');await page.getByRole('button',{name:'下载 HTML',exact:true}).click();const html=await readFile(await (await wait).path(),'utf8');
    await page.getByRole('button',{name:'关闭',exact:true}).click();await page.getByRole('button',{name:'手机',exact:true}).click();
    await expect.poll(()=>frame.locator('body').evaluate(el=>el.clientWidth)).toBe(375);
    const mobile=await frame.locator('body').evaluate(el=>({width:el.clientWidth,contentWidth:el.scrollWidth,text:el.innerText.length}));
    renders.push({template:template.id,desktop,mobile,editable:desktop.text>100,export:html.includes('Permission is hereby granted')&&html.includes('{{primary_cta_url}}'),outlookBranches:/\[if[^\]]*mso/i.test(html),bytes:Buffer.byteLength(html),actualInboxTested:false});
    const imagePage=await context.newPage();await imagePage.setViewportSize({width:600,height:1000});await imagePage.goto(origin+template.html);await imagePage.screenshot({path:`validation/${template.id}-600.png`,fullPage:true});await imagePage.setViewportSize({width:375,height:900});await imagePage.screenshot({path:`validation/${template.id}-375.png`,fullPage:true});await imagePage.close();
    await page.getByRole('button',{name:'返回模板库',exact:true}).click();
    console.log('TEMPLATE',template.id,'editable',desktop.text,'export',html.length,'mobile',mobile.contentWidth,mobile.width);
  }
  expect(renders.every(x=>x.editable&&x.export)).toBe(true);expect(errors).toEqual([]);
  if(!process.env.QUICK_ONLY)checks.push({name:'all source-backed templates import and export through the editor',status:'passed'});
  console.log('Browser checks complete',checks.length);
}catch(e){checks.push({name:'browser workflow',status:'failed',error:String(e).slice(0,1800)});console.error(String(e).slice(0,1400));process.exitCode=1;}
finally{
  await writeFile(process.env.QUICK_ONLY?'validation/quick-flow-report.json':'validation/browser-report.json',JSON.stringify({renderer:'Chromium / Playwright',date:'2026-12-10',checks,renders,pageErrors:errors,actualInboxTested:false},null,2)+'\n');
  await browser?.close();server.kill('SIGTERM');
}
