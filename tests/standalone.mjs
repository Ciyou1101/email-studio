import { chromium,expect } from '@playwright/test';
import runtime from '@sparticuz/chromium';
import { readFile,writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import JSZip from 'jszip';
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||(process.platform==='linux'?await runtime.executablePath():undefined),args:process.platform==='linux'?runtime.args:[]});
const page=await browser.newPage({viewport:{width:1440,height:1000}});const pageErrors=[],checks=[];let network=0;
page.on('pageerror',e=>pageErrors.push(e.message));await page.route(/^https?:\/\//,route=>{network++;return route.abort();});
try{
 await page.goto(pathToFileURL(resolve('../Email-Studio-Internal-Preview.html')).href);await expect(page.locator('.template-card')).toHaveCount(40);checks.push('40 templates load offline');
 await page.getByRole('button',{name:'新建邮件',exact:true}).first().click();const dialog=page.getByRole('dialog',{name:'新建邮件',exact:true});
 await dialog.getByRole('textbox',{name:'品牌名称',exact:true}).fill('Studio Sample');await dialog.getByRole('textbox',{name:'活动内容',exact:true}).fill('A fragrance-free cleanser.\nUSD 19. Learn how to use the product.');await dialog.getByRole('combobox',{name:'邮件语言',exact:true}).selectOption('en');
 await expect(dialog.locator('.recommend-card')).toHaveCount(3);await dialog.getByRole('button',{name:'生成完整初稿',exact:true}).click();await page.waitForFunction(()=>document.querySelectorAll('.layer-item').length>0);
 const frame=page.frameLocator('iframe.gjs-frame');await expect(frame.getByText('A fragrance-free cleanser.',{exact:true})).toBeVisible();await expect(frame.getByText('USD 19. Learn how to use the product.',{exact:true})).toBeVisible();checks.push('three-field rules-based draft');
 await frame.getByText('Welcome to Studio Sample',{exact:true}).click();await page.getByRole('textbox',{name:'文字内容',exact:true}).fill('A considered first step');await expect(frame.getByText('A considered first step',{exact:true})).toBeVisible();checks.push('actual text edit');
 await page.getByRole('button',{name:'手机',exact:true}).click();await expect.poll(()=>frame.locator('body').evaluate(el=>el.clientWidth)).toBe(375);checks.push('actual 375px canvas');
 await page.getByRole('button',{name:'导出',exact:true}).click();const wait=page.waitForEvent('download');await page.getByRole('button',{name:'HTML＋配图（ZIP）',exact:true}).click();const zip=await JSZip.loadAsync(await readFile(await(await wait).path()));const html=await zip.file('email.html').async('string');expect(html).toContain('A considered first step');expect(html).toContain('USD 19');expect(html).toContain('Permission is hereby granted');checks.push('ZIP with edited content and license');expect(pageErrors).toEqual([]);
 console.log('Standalone checks passed',checks.length);
}finally{await writeFile('validation/standalone-report.json',JSON.stringify({status:checks.length===5&&pageErrors.length===0?'passed':'failed',checks,networkRequestsBlocked:network,pageErrors,actualProviderCalled:false,actualInboxTested:false},null,2)+'\n');await browser.close();}
