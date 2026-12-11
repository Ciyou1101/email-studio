import PromotionStart from './PromotionStart';
import {promotionTemplateId} from './promotion.mjs';
import {editingPilots} from './email-editing';
import { useEffect, useRef, useState } from 'react';
import { ArrowDownToLine, ArrowRight, ArrowUpRight, BookOpen, ChevronLeft, Clock3, Globe2, LayoutGrid, Mail, Plus, Search, Sparkles, Trash2, X } from 'lucide-react';
import type { Draft, Lang, Template } from './types';
import { translator, purposes } from './i18n';
import { deleteDraft, listDrafts } from './storage';
import EditorWorkspace from './EditorWorkspace';
import QuickStart from './QuickStart';
import type { PreparedDraft } from './QuickStart';
import StorageNotice from './StorageNotice';
import { fetchWithTimeout } from './loading';
import { assertSafeProject, matchesTemplate } from './core.mjs';

export default function App() {
  const [lang, setLang] = useState<Lang>(() => localStorage.getItem('email-studio-language') === 'en' ? 'en' : 'zh-CN');
  const [templates, setTemplates] = useState<Template[]>([]);
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [previewErrors,setPreviewErrors]=useState(0);
  const [error, setError] = useState(''); const [ready, setReady] = useState(false);
  const [view, setView] = useState<'gallery' | 'drafts'>('gallery');
  const [query, setQuery] = useState(''); const [purpose, setPurpose] = useState('all');
  const [preview, setPreview] = useState<Template | null>(null);
  const [active, setActive] = useState<{ template: Template; draft?: Draft; prepared?:PreparedDraft } | null>(null);
  const [quickStart,setQuickStart]=useState(false);
  const [promotionOpen,setPromotionOpen]=useState(false);
  function openTemplate(template:Template){if(template.id===promotionTemplateId)setPromotionOpen(true);else setActive({template});}
  const importRef = useRef<HTMLInputElement>(null);
  const t = translator(lang);

  const load = async () => {
    try {
      setError('');
      const response=await fetchWithTimeout('/catalog.json');const catalog=await response.json();
      const items=catalog.templates as Template[];setTemplates(items);setReady(true);setPreviewErrors(0);
      void listDrafts().then(setDrafts).catch(()=>{});
      void Promise.allSettled(items.map(async template=>{
        try{const html=await fetchWithTimeout(template.html).then(r=>r.text());setTemplates(current=>current.map(t=>t.id===template.id?{...t,previewHtml:html}:t));}
        catch{setPreviewErrors(n=>n+1);}
      }));
    } catch (e) { setError(String(e)); }
  };
  useEffect(() => { void load(); }, []);
  function changeLanguage() { const next = lang === 'en' ? 'zh-CN' : 'en'; setLang(next); localStorage.setItem('email-studio-language', next); }
  const matches = templates.filter(template => (purpose === 'all' || template.purpose === purpose) && matchesTemplate(template,query));

  async function importProject(file?: File) {
    if (!file) return;
    try {
      if (file.size > 20 * 1024 * 1024) throw Error('Project is too large');
      const raw = await file.text();
      const draft = assertSafeProject(JSON.parse(raw)) as Draft;
      if (!draft.data || !draft.templateId || !draft.id || !Array.isArray(draft.snapshots) || !Array.isArray(draft.headComments)) throw Error('Invalid project format');
      const template = templates.find(x => x.id === draft.templateId); if (!template) throw Error('Template not available');
      setActive({ template, draft: { ...draft, id: crypto.randomUUID(), title: draft.title + (lang === 'en' ? ' · imported' : ' · 导入'), revision: Number(draft.revision) || 0 } });
    } catch (e) { setError(String(e)); }
    if (importRef.current) importRef.current.value = '';
  }

  if (active) return <><StorageNotice lang={lang} onRecovered={()=>{}}/><EditorWorkspace template={active.template} initialDraft={active.draft} prepared={active.prepared} lang={lang} onLanguage={changeLanguage} onBack={async () => { setActive(null); setDrafts(await listDrafts()); }} /></>;

  return <div className="app-shell"><StorageNotice lang={lang} onRecovered={()=>void listDrafts().then(setDrafts)}/>
    <aside className="sidebar">
      <a className="wordmark" href="#" onClick={e => { e.preventDefault(); setView('gallery'); }}><span className="brand-symbol"><Mail size={20} /></span>Email<span>studio</span><i /></a>
      <div className="workspace-label">{t('internal')}</div>
      <nav><button className="primary-button nav-create" onClick={()=>setQuickStart(true)} disabled={!ready}><Sparkles size={17}/>{lang==='en'?'Create an email':'新建邮件'}</button>
        <button className={view === 'gallery' ? 'nav-item active' : 'nav-item'} onClick={() => setView('gallery')}><LayoutGrid size={18}/>{t('gallery')}<span className="nav-count">{templates.length}</span></button>
        <button className={view === 'drafts' ? 'nav-item active' : 'nav-item'} onClick={() => setView('drafts')}><Clock3 size={18}/>{t('drafts')}<span className="nav-count">{drafts.length}</span></button>
      </nav>
      <div className="sidebar-note"><span className="mini-spark">✦</span><strong>{lang === 'en' ? 'Good design, made yours.' : '把好设计，变成你的。'}</strong><p>{lang === 'en' ? 'Every template is a starting point. Your brand brings it to life.' : '每份模板都是起点。让你的品牌赋予它新的表达。'}</p><a href="https://github.com/Ciyou1101/email-studio" target="_blank" rel="noreferrer"><BookOpen size={14}/>{lang === 'en' ? 'Project & documentation' : '项目与使用文档'}<ArrowUpRight size={13}/></a></div>
      <div className="sidebar-footer"><div className="avatar">ES</div><div><strong>{lang === 'en' ? 'Internal team' : '内部团队'}</strong><small>{t('workspace')}</small></div><span className="local-dot"/></div>
    </aside>
    <main className="main-shell">
      <header className="topbar"><div className="breadcrumb">{t('workspace')}<span>/</span><strong>{view === 'gallery' ? t('gallery') : t('drafts')}</strong></div><div className="top-actions"><button className="language-button" onClick={changeLanguage}><Globe2 size={15}/>{lang === 'en' ? '简体中文' : 'English'}</button><span className="beta-pill">EARLY ACCESS</span></div></header>
      <section className="library-main">
        <div className="hero-row"><div><div className="eyebrow"><span/> EMAIL STUDIO / COLLECTION 001</div><h1>{(view === 'gallery' ? t('hero') : t('noDrafts')).split('\n').map((line, i) => <span key={i}>{line}<br/></span>)}</h1><p>{view === 'gallery' ? t('heroSub') : t('noDraftsSub')}</p></div><div className="hero-art" aria-hidden="true"><div className="art-envelope"><div className="art-paper"><span/><span/><b/></div><Mail size={95} strokeWidth={1}/></div><span className="art-star">✦</span><span className="art-ring"/></div></div>
        <div className="quick-banner"><div><strong>{lang==='en'?'Tell us the goal. Start with a complete draft.':'说清目标，先得到一封完整草稿。'}</strong><p>{lang==='en'?'Brand + purpose + campaign details. We select the template and fill the content.':'提供品牌、邮件目的和活动内容，自动选模板并填入内容。'}</p></div><button className="primary-button" onClick={()=>setQuickStart(true)} disabled={!ready}><Sparkles size={16}/>{lang==='en'?'Create an email':'新建邮件'}</button></div><div className="library-toolbar"><div className="search-box"><Search size={18}/><input aria-label={t('search')} placeholder={t('search')} value={query} onChange={e => setQuery(e.target.value)}/>{query && <button aria-label={t('clear')} onClick={() => setQuery('')}><X size={14}/></button>}</div><button className="secondary-button" onClick={() => importRef.current?.click()}><ArrowDownToLine size={16}/>{lang === 'en' ? 'Import project' : '导入项目'}</button><input type="file" accept="application/json,.json" hidden ref={importRef} onChange={e => void importProject(e.target.files?.[0])}/></div>
        {view === 'gallery' && <div className="filter-row">{purposes.map(p => <button key={p} className={purpose === p ? 'filter active' : 'filter'} onClick={() => setPurpose(p)}>{t(p)}</button>)}</div>}
        {previewErrors>0&&<div className="preview-warning" role="status">{lang==='en'?'Some previews could not load. Other templates remain available.':'部分预览未能加载，其他模板仍可使用。'}<button className="text-button" onClick={()=>void load()}>{t('retry')}</button></div>}
        {error && <div className="error-box">{t('error')}<small>{error}</small><button onClick={() => void load()}>{t('retry')}</button></div>}
        {!ready && !error && <div className="loading-state"><span className="spinner"/>{t('loading')}</div>}
        {ready && view === 'gallery' && <>
          <div className="results-label"><span><strong>{matches.length}</strong> {t('imported')}</span><span>{t('target')}<span className="status-divider">·</span>{lang === 'en' ? 'Source preserved' : '保留原始源码'}</span></div>
          {templates.find(t=>t.id===promotionTemplateId)&&<div className="promotion-feature"><div><small>{lang==='en'?'PROMOTION WORKSHOP':'促销邮件工作台'}</small><strong>{lang==='en'?'Your offer deserves a better email.':'好优惠，值得一封好邮件。'}</strong><p>{lang==='en'?'Brand + offer. Optional products. A complete, editable promotion.':'品牌＋优惠，先得到一封完整邮件。商品按需添加，每个区块都可编辑。'}</p></div><button className="primary-button" onClick={()=>setPromotionOpen(true)}>{lang==='en'?'Create a promotion':'制作促销邮件'}</button></div>}<div className="editing-trial-entry"><div><strong>{lang==='en'?'Try the improved editor':'试用增强编辑体验'}</strong><p>{lang==='en'?'Image replacement, canvas drag handles and responsive columns.':'换图预览、画布拖动手柄、区块分栏。'}</p></div><div>{templates.filter(t=>editingPilots.includes(t.id)).map(item=><button className="secondary-button" key={item.id} onClick={()=>openTemplate(item)}>{item.title[lang]}</button>)}</div></div><div className="template-grid">{matches.map((template, index) => <article className="template-card" key={template.id} style={{'--card-accent': template.accent} as React.CSSProperties}>
            <div className="template-art" onClick={() => setPreview(template)}><div className="template-number">{String(templates.indexOf(template)+1).padStart(2,'0')}</div><div className="mini-email"><iframe srcDoc={template.previewHtml||`<p style="font:18px Arial;color:#999;padding:40px">${lang==='en'?'Preparing preview…':'正在准备预览…'}</p>`} sandbox="" title={template.title[lang]} tabIndex={-1} loading={index > 5 ? 'lazy' : 'eager'}/></div><div className="card-overlay"><button onClick={e => { e.stopPropagation(); openTemplate(template); }}>{t('use')}<ArrowRight size={16}/></button></div></div>
            <div className="card-info">{editingPilots.includes(template.id)&&<span className="editing-trial-badge">{lang==='en'?'Enhanced editing':'增强编辑体验'}</span>}<div className="card-category"><span/>{template.industry[lang]}</div><div className="card-title-row"><h2>{template.title[lang]}</h2><button className="icon-button" aria-label={`${t('preview')} ${template.title[lang]}`} onClick={() => setPreview(template)}><ArrowUpRight size={18}/></button></div><p>{template.layout[lang]}</p><div className="card-footer"><span>{template.source.repository.split('/')[0]}</span><button onClick={() => setActive({template})}>{t('use')}<ArrowRight size={14}/></button></div></div>
          </article>)}</div>
          {matches.length === 0 && <div className="empty-state"><Search size={30}/><h2>{t('empty')}</h2><button className="primary-button" onClick={() => { setQuery(''); setPurpose('all'); }}>{t('clear')}</button></div>}
          <div className="collection-footer"><div className="footer-spark"><Sparkles size={22}/></div><div><strong>{t('sourceBacked')}</strong><p>{t('sourceSub')}</p></div><span className="outline-pill">{lang === 'en' ? 'Collected with care' : '认真筛选，逐套验证'}</span></div>
        </>}
        {ready && view === 'drafts' && <div className="draft-grid">{drafts.filter(d => d.title.toLowerCase().includes(query.toLowerCase())).map(d => <article className="draft-card" key={d.id}><span className="draft-icon"><Mail size={25}/></span><h2>{d.title}</h2><p>{t('lastEdited')} {new Date(d.updatedAt).toLocaleString(lang)}</p><div><button className="primary-button" onClick={() => { const template = templates.find(x => x.id === d.templateId); if (template) setActive({ template, draft: d }); }}>{lang === 'en' ? 'Continue editing' : '继续编辑'}<ArrowRight size={15}/></button><button className="icon-button danger" aria-label={`${t('remove')} ${d.title}`} onClick={async () => { if (confirm(t('confirmDelete'))) { await deleteDraft(d.id); setDrafts(await listDrafts()); } }}><Trash2 size={16}/></button></div></article>)}{drafts.length === 0 && <div className="empty-state"><Mail size={34}/><h2>{t('noDrafts')}</h2><button className="primary-button" onClick={() => setView('gallery')}><Plus size={16}/>{t('newDraft')}</button></div>}</div>}
      </section>
    </main>
    {promotionOpen&&templates.find(t=>t.id===promotionTemplateId)&&<PromotionStart template={templates.find(t=>t.id===promotionTemplateId)!} lang={lang} onClose={()=>setPromotionOpen(false)} onCreate={(template,prepared)=>{setPromotionOpen(false);setActive({template,prepared});}}/>}
    {quickStart&&<QuickStart templates={templates} lang={lang} onClose={()=>setQuickStart(false)} onCreate={(template,prepared)=>{setQuickStart(false);setActive({template,prepared});}}/>}
    {preview && <div className="modal-backdrop" onClick={() => setPreview(null)}><section className="preview-modal" role="dialog" aria-modal="true" aria-label={t('fullPreview')} onClick={e => e.stopPropagation()}><div className="modal-header"><div><small>{t('fullPreview')}</small><h2>{preview.title[lang]}</h2></div><button className="icon-button" aria-label={t('close')} onClick={() => setPreview(null)}><X size={22}/></button></div><div className="preview-body"><div className="preview-frame"><iframe srcDoc={preview.previewHtml} sandbox="" title={t('fullPreview')}/></div><aside><div className="eyebrow">{t('designStory')}</div><h3>{preview.layout[lang]}</h3><p>{preview.adaptation[lang]}</p><span className="evidence-tag">{t('actualTests')}</span><a href={preview.source.url} target="_blank" rel="noreferrer">{t('source')}<ArrowUpRight size={14}/></a><button className="primary-button" onClick={() => { openTemplate(preview); setPreview(null); }}>{t('use')}<ArrowRight size={16}/></button></aside></div></section></div>}
  </div>;
}
