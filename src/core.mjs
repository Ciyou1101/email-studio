export function escapeHtml(value) { return String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
export function isSafeUrl(value, image = false) {
  if (!value || /^\{\{[\w.\-]+\}\}$/.test(value)) return true;
  if (image && /^data:image\/(png|jpeg|gif|webp);base64,[a-zA-Z0-9+/=\s]+$/.test(value)) return true;
  if (image && /^\/(?!\/)[\w/%.\-]+$/.test(value)) return true;
  try { const u = new URL(value); return ['https:', 'http:'].includes(u.protocol) && !u.username && !u.password && !/[\u0000-\u0020\\]/.test(value); } catch { return false; }
}
export function assertCurrentRevision(proposed, current) { if (proposed !== current) throw new Error('stale_revision'); }
export function matchesTemplate(template, query) {
  const q=query.trim().toLowerCase();if(!q)return true;
  const hay=JSON.stringify([template.title,template.industry,template.layout,template.purpose]).toLowerCase();
  if(hay.includes(q))return true;
  const aliases={promotion:['promotion','sale','offer','促销','优惠'],notice:['notice','transactional','receipt','通知','订单','验证'],welcome:['welcome','onboarding','新用户','欢迎','启用'],launch:['launch','new product','新品','上新','发布'],newsletter:['newsletter','digest','通讯','简报','杂志'],recovery:['winback','win-back','cart','召回','挽回','购物车'],service:['service','服务','功能介绍'],event:['event','活动','邀请','报名'],lifecycle:['birthday','anniversary','生日','周年','感谢']};
  return (aliases[template.purpose]||[]).some(alias=>q.includes(alias));
}
export function compactEditorAttributes(html) {
  const css=[...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)].map(x=>x[1]).join('\n');
  return html.replace(/\sdata-studio-[\w-]+="[^"]*"/g,'')
    .replace(/\sclass="([^"]*)"/g,(_,classes)=>{
      const keep=classes.split(/\s+/).filter(c=>c&&(!/^c\d+$/.test(c)||css.includes('.'+c)));
      return keep.length?` class="${keep.join(' ')}"`:'';
    })
    .replace(/\sid="([^"]+)"/g,(attribute,id)=>css.includes('#'+id)||html.includes('href="#'+id+'"')?attribute:'')
    .replace(/>\s+</g,'><');
}
export function assertSafeProject(draft) {
  if (!draft || typeof draft.id !== 'string' || typeof draft.templateId !== 'string' || !draft.data || !Array.isArray(draft.snapshots) || !Array.isArray(draft.headComments)) throw new Error('Invalid project format');
  function visit(value, key = '') {
    if ((key === 'script' || key === 'script-export') && value) throw new Error('Executable component script is not allowed');
    if (key === 'tagName' && /^(script|iframe|object|embed|form|link|meta)$/i.test(String(value))) throw new Error('Unsafe component type');
    if (typeof value === 'string' && /<\s*(script|iframe|object|embed)\b|javascript\s*:|\bexpression\s*\(|\bon[a-z]+\s*=/i.test(value)) throw new Error('Unsafe project content');
    if (value && typeof value === 'object') {
      for (const [name, item] of Object.entries(value)) {
        if (/^on[a-z]+$/i.test(name) && item) throw new Error('Event attributes are not allowed');
        if ((name === 'src' || name === 'href') && typeof item === 'string' && !isSafeUrl(item, name === 'src')) throw new Error('Unsafe project URL');
        visit(item, name);
      }
    }
  }
  visit(draft); return draft;
}
export function collectReport(html, templateId, revision, demoContent = true) {
  html=html.replaceAll('&quot;','"').replaceAll('&#39;',"'");
  const unresolved = [...new Set(html.match(/\{\{[\w.\-]+\}\}/g) || [])];
  const imageValues = [...html.matchAll(/(?:src|background)=["']([^"']+)["']/gi)].map(x => x[1]).concat([...html.matchAll(/url\(["']?([^)'"\s]+)["']?\)/gi)].map(x => x[1]));
  const localImages = [...new Set(imageValues.filter(x => /^(\/|assets\/|data:)/.test(x)))];
  const urls = [...html.matchAll(/(?:href|src)=["']([^"']+)["']/gi)].map(x => x[1]);
  const unsafeUrls = urls.filter(x => !isSafeUrl(x, true) && !x.startsWith('assets/'));
  const hasScripts = /<script\b|\bon\w+=|(?:href|src)=["']\s*javascript:/i.test(html);
  return {status: unresolved.length || localImages.length || unsafeUrls.length || hasScripts || demoContent ? 'draft_needs_configuration' : 'ready_for_platform_test', bytes: new TextEncoder().encode(html).length, unresolved, localImages, unsafeUrls, hasScripts, hasMediaQueries: /@media/.test(html), hasOutlookBranches: /\[if[^\]]*mso/i.test(html), actualInboxTested: false, templateId, revision, demoContent};
}
