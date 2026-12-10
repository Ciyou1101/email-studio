import juice from 'juice';
import JSZip from 'jszip';
import { minify } from 'csso';
import type { Editor } from 'grapesjs';
import type { Draft, Template } from './types';
import { collectReport, escapeHtml, compactEditorAttributes } from './core.mjs';

export async function buildEmail(editor: Editor, draft: Draft, template: Template) {
  const css = minify((editor.getCss({ keepUnusedStyles: true }) || '').replace(/\*\s*\{\s*box-sizing:\s*border-box;?\s*\}/g,''), { restructure:false }).css;
  const license = await fetch(template.source.license_path).then(r => { if (!r.ok) throw new Error('License could not be loaded'); return r.text(); });
  const bodyMarkup = editor.getHtml({ cleanId: false });
  const bodyOpen = bodyMarkup.match(/^<body\b[^>]*>/i)?.[0] || '<body>';
  const content = bodyMarkup.replace(/^<body\b[^>]*>/i,'').replace(/<\/body>\s*$/i,'');
  const raw = `<!doctype html><html lang="${escapeHtml(draft.outputLanguage || 'en')}" xmlns="http://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="x-apple-disable-message-reformatting"><title>${escapeHtml(draft.subject || draft.title)}</title>${draft.headComments.join('\n')}<style>${css}</style></head>${bodyOpen}<!-- Adapted from ${template.source.url}\n${license.replaceAll('-->', '-- >')} -->${draft.preheader ? `<div style="display:none;max-height:0;overflow:hidden;mso-hide:all">${escapeHtml(draft.preheader)}</div>` : ''}${content}</body></html>`;
  const inlined = juice(raw, { preserveMediaQueries: true, preserveFontFaces: true, preserveImportant: true, removeStyleTags: true, applyWidthAttributes: true, applyHeightAttributes: true });
  // GrapesJS normalizes declarations into longhands. Compact them again to avoid inflated emails.
  const html = compactEditorAttributes(inlined.replace(/style="([^"]*)"/g, (_, declarations:string) => `style="${minify('x{'+declarations.replaceAll('&quot;','"')+'}',{restructure:false}).css.slice(2,-1).replaceAll('"','&quot;')}"`));
  return { html, report: collectReport(html, template.id, draft.revision, true), license };
}

export function download(data: Blob | string, name: string, mime = 'text/plain') {
  const blob = typeof data === 'string' ? new Blob([data], { type: mime }) : data;
  const url = URL.createObjectURL(blob); const anchor = document.createElement('a');
  anchor.href = url; anchor.download = name; anchor.click(); setTimeout(() => URL.revokeObjectURL(url), 3000);
}

export async function emailPackage(html: string, draft: Draft, template: Template, license: string) {
  const zip = new JSZip(); let result = html; let count = 0;
  const scan=html.replaceAll('&quot;','"').replaceAll('&#39;',"'");
  const local = [...new Set([...scan.matchAll(/(?:src|background)=["']([^"']+)["']/gi)].map(x => x[1]).concat([...scan.matchAll(/url\(["']?([^)'"\s]+)["']?\)/gi)].map(x=>x[1])).filter(x => x.startsWith('/assets/') || x.startsWith('data:image/')))];
  for (const src of local) {
    const response = await fetch(src); if (!response.ok) throw new Error('Image could not be packaged');
    const blob = await response.blob(); const ext = blob.type.split('/')[1]?.replace('jpeg','jpg') || 'bin';
    const name = `assets/image-${++count}.${ext}`; zip.file(name, await blob.arrayBuffer()); result = result.split(src).join(name);
  }
  // Background URLs are often CSS rather than image attributes.
  const backgrounds = [...new Set([...result.matchAll(/url\(["']?(\/assets\/[^)'"\s]+)["']?\)/gi)].map(x => x[1]))];
  for (const src of backgrounds) {
    const response = await fetch(src); if (!response.ok) throw new Error('Background could not be packaged');
    const name = `assets/background-${++count}.jpg`; zip.file(name, await response.arrayBuffer()); result = result.split(src).join(name);
  }
  zip.file('email.html', result); zip.file('preview.html', result);
  zip.file('project.json', JSON.stringify(draft, null, 2));
  zip.file('LICENSE-source.txt', license);
  const credits = await fetch('/assets/credits.json').then(r => r.text()); zip.file('image-credits.json', credits);
  zip.file('configuration-report.json', JSON.stringify(collectReport(result, template.id, draft.revision, true), null, 2));
  zip.file('README.txt', `EMAIL STUDIO / 邮件交付包\n\nThis is a draft for configuration and testing. All template copy is sample content. Review facts, replace brand assets, host images on HTTPS, replace relative image paths and URL placeholders, then test in your email platform and inboxes.\n这是配置与测试草稿，模板文案均为示例。请核对事实、替换品牌内容，将配图托管到 HTTPS 并替换相对地址及链接变量，再进行邮件平台和真实收件测试。\n\nSource: ${template.source.url}\n`);
  return zip.generateAsync({ type: 'blob' });
}
