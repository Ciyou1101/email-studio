import { useEffect, useRef, useState } from 'react';
import grapesjs from 'grapesjs';
import type { Component, Editor } from 'grapesjs';
import newsletter from 'grapesjs-preset-newsletter';
import 'grapesjs/dist/css/grapes.min.css';
import { AlignCenter, AlignLeft, AlignRight, ArrowDown, ArrowLeft, ArrowUp, ArrowUpRight, Check, ChevronRight, Clock3, Code2, Columns2, Copy, Download, Globe2, GripVertical, Image, Layers3, LayoutGrid, Mail, Monitor, MousePointer2, Plus, Redo2, Save, Settings2, ShieldCheck, Smartphone, Sparkles, Trash2, Type, Undo2, Upload, X } from 'lucide-react';
import type { Draft, ExportReport, Lang, Template } from './types';
import { translator } from './i18n';
import { saveDraft,getStorageState } from './storage';
import { fetchWithTimeout } from './loading';
import { escapeHtml, isSafeUrl, assertCurrentRevision } from './core.mjs';
import { assertScopedOperations } from './assistant-core.mjs';
import type { PreparedDraft } from './QuickStart';
import SelectionAssistant from './SelectionAssistant';
import type { ScopedOperation } from './types';
import { buildEmail, download, emailPackage } from './export';
import { assetUrl, resolveHtmlAssets } from './resources';
import ImageReplaceDialog from './ImageReplaceDialog';
import type {ProjectAsset} from './ImageReplaceDialog';
import {editingPilots,prepareEditingDocument,outline,documentImages,imageTarget,applyImage,ancestor,lookup,moveUnit,layoutInfo,changeLayout,editingCss,installCanvasControls} from './email-editing';
import type {ImageTarget,OutlineEntry} from './email-editing';

type Props = { template: Template; initialDraft?: Draft; prepared?:PreparedDraft; lang: Lang; onLanguage: () => void; onBack: () => void };
type Selected = { id: string; tag: string; name: string; type: string; text: string; href: string; src: string; alt: string; style: Record<string,string> };
const fieldStyleKeys = ['font-size','line-height','font-family','color','background-color','padding','width','border-radius'];

export default function EditorWorkspace({ template, initialDraft, prepared, lang, onLanguage, onBack }: Props) {
  const en=lang==='en'; const pilot=editingPilots.includes(template.id)&&(!initialDraft||initialDraft.editorVersion===2);
  const [replacementFile,setReplacementFile]=useState<File>(); const [images,setImages]=useState<ImageTarget[]>([]);
  const [replacement,setReplacement]=useState<ImageTarget|null>(null); const [activeImage,setActiveImage]=useState<ImageTarget|null>(null); const [dragOver,setDragOver]=useState('');
  const templateSource=useRef('');
  const t = translator(lang); const canvas = useRef<HTMLDivElement>(null); const editorRef = useRef<Editor | null>(null);
  const draftRef = useRef<Draft>(initialDraft || { id: crypto.randomUUID(), title: prepared?`${prepared.brief.brand} · ${template.title[lang]}`:template.title[lang], templateId: template.id, updatedAt: new Date().toISOString(), revision: 0, data: {}, headComments: [], subject:prepared?.subject||'', preheader:prepared?.preheader||'',outputLanguage:prepared?.brief.language||'en',snapshots:[], campaign:prepared?.brief,generation:prepared?.generation,needsReview:true });
  const [draft, setDraft] = useState(draftRef.current); const [ready, setReady] = useState(false);
  const [panel, setPanel] = useState<'layers'|'blocks'|'assets'|'assistant'>('layers');
  const [propertyTab, setPropertyTab] = useState<'content'|'design'|'settings'>('content');
  const [selection, setSelection] = useState<Selected | null>(null); const [revision, setRevision] = useState(draft.revision);
  const [sections, setSections] = useState<OutlineEntry[]>([]); const [device, setDevice] = useState('Desktop');
  const [saveState, setSaveState] = useState('saved'); const [toast, setToast] = useState('');
  const [error, setError] = useState(''); const [versionName, setVersionName] = useState(''); const [versionsOpen, setVersionsOpen] = useState(false);
  const [exportData, setExportData] = useState<{ html:string; report:ExportReport; license:string } | null>(null); const [busy, setBusy] = useState(false);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null); const dragging = useRef('');
  const alive = useRef(true); const [linkUrl, setLinkUrl] = useState('');

  function notify(message: string) { setToast(message); window.setTimeout(() => setToast(''), 2600); }
  function currentSelection() {
    const component = editorRef.current?.getSelected();
    if (!component || component.is('wrapper')) { setSelection(null); setActiveImage(null); return; }
    const attrs = component.getAttributes(); const el = component.getEl();
    const computed = el && el.ownerDocument.defaultView?.getComputedStyle(el);
    const style: Record<string,string> = { ...component.getStyle() } as Record<string,string>;
    fieldStyleKeys.forEach(key => { if (!style[key] && computed) style[key] = computed.getPropertyValue(key); });
    const text = el?.textContent || component.get('content') || '';
    setSelection({ id:component.getId(), tag:component.get('tagName') || 'div', name:component.getName(), type:component.get('type') || '', text, href:attrs.href || '', src:attrs.src || '', alt:attrs.alt || '', style });
    setActiveImage(imageTarget(component)); setLinkUrl(attrs.href || '');
  }
  function sectionList() {
    const wrapper = editorRef.current?.getWrapper(); if (!wrapper) return;setImages(documentImages(editorRef.current!));
    if(pilot){setSections(outline(editorRef.current!,en));return;}
    const marked=wrapper.find('[data-studio-section]');
    const components=marked.length?marked:wrapper.components().models.filter(c=>c.get('type')!=='comment');
    setSections(components.map((c,i)=>({id:c.getId(),name:`${en?'Section':'区块'} ${i+1}`,items:[]})));
  }
  async function saveNow() {
    const editor = editorRef.current; if (!editor) return draftRef.current;
    const value = { ...draftRef.current, data:editor.getProjectData(), updatedAt:new Date().toISOString() };
    draftRef.current = value; if (alive.current) setSaveState('saving');
    try { await saveDraft(value); if (alive.current) { setDraft(value); setSaveState(getStorageState().mode==='session'?'session':'saved'); } }
    catch (e) { if (alive.current) { setSaveState('error'); setError(String(e)); } }
    return value;
  }
  function changed() {
    draftRef.current = { ...draftRef.current, revision:draftRef.current.revision+1 };
    setRevision(draftRef.current.revision); setSaveState('saving'); sectionList();
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => void saveNow(), 650);
  }

  useEffect(() => {
    alive.current = true;
    let cancelled = false; let disposeCanvas=()=>{};
    (async () => {
      try {
        const response = await fetchWithTimeout(template.html); if (!response.ok) throw Error('Template unavailable');
        templateSource.current=await response.text();const source = prepared?.html || templateSource.current; if (cancelled || !canvas.current) return;
        const parsed = new DOMParser().parseFromString(source,'text/html');
        const style = [...parsed.head.querySelectorAll('style')].map(el => el.textContent).join('\n');
        const headRaw = source.match(/<head[^>]*>([\s\S]*?)<\/head>/i)?.[1] || '';
        const headComments = headRaw.match(/<!--\[if[\s\S]*?<!\[endif\]-->/g) || [];
        if(pilot&&!parsed.body.querySelector('[data-studio-column]'))prepareEditingDocument(parsed);
        let i = 0;
        if(!pilot)parsed.body.querySelectorAll('div[style*="max-width:600px"],div[style*="max-width: 600px"]').forEach(el => {
          el.setAttribute('data-studio-section','true'); el.setAttribute('data-gjs-name',`Section ${String(++i).padStart(2,'0')}`);
        });
        const editor = grapesjs.init({
          container:canvas.current, height:'100%', width:'auto', fromElement:false,
          storageManager:false, panels:{ defaults:[] }, telemetry:false, avoidInlineStyle:false,
          selectorManager:{ componentFirst:true }, styleManager:{ sectors:[] },
          plugins:[newsletter], pluginsOpts:{ 'grapesjs-preset-newsletter': { blocks:[], useCustomTheme:false } },
          deviceManager:{ devices:[{id:'Desktop',name:'Desktop',width:''},{id:'Mobile',name:'Mobile',width:'375px',widthMedia:'480px'}] },
          canvas:{ styles:[], scripts:[], frameStyle:'body { margin:0; }' },
          parser:{ optionsHtml:{ allowScripts:false, allowUnsafeAttr:false, allowUnsafeAttrValue:false } },
        });
        editorRef.current = editor;
        editor.on('load', async () => {
          if (cancelled) return;
          if (initialDraft?.data && Object.keys(initialDraft.data).length) editor.loadProjectData(initialDraft.data);
          else {
            editor.setStyle(style); editor.setComponents(parsed.body.innerHTML);
            editor.getWrapper()?.setStyle({ background:parsed.body.style.backgroundColor || '#f2f2f2', padding:'24px 0' });
            draftRef.current = { ...draftRef.current, headComments };
          }
          if(pilot){editor.addStyle(editingCss);draftRef.current={...draftRef.current,editorVersion:2};}
          editor.UndoManager.clear();
          editor.on('update', changed);
          editor.on('component:selected', currentSelection); editor.on('component:deselected', () => setSelection(null));
          editor.on('component:update:style', currentSelection); editor.on('component:update:attributes', currentSelection);
          if(pilot)disposeCanvas=installCanvasControls(editor,{en,replace:(target,file)=>{setReplacementFile(file);setReplacement(target);setPropertyTab('content');},changed:()=>{currentSelection();sectionList();}});
          setReady(true); sectionList(); await saveNow();
        });
      } catch (e) { setError(String(e)); }
    })();
    return () => { disposeCanvas(); cancelled = true; alive.current = false; if (saveTimer.current) clearTimeout(saveTimer.current); const ed = editorRef.current; if (ed) { void saveDraft({ ...draftRef.current, data:ed.getProjectData(), updatedAt:new Date().toISOString() }); ed.destroy(); editorRef.current = null; } };
  }, [template.id]);

  function metadata(key: 'title'|'subject'|'preheader'|'outputLanguage', value: string) { draftRef.current = { ...draftRef.current, [key]:value }; setDraft(draftRef.current); changed(); }
  function style(key: string, value: string) { editorRef.current?.getSelected()?.addStyle({[key]:value}); currentSelection(); }
  function find(id: string): Component | undefined { return editorRef.current?.getWrapper()?.find(`#${CSS.escape(id)}`)[0]; }
  function moveSection(from: string, to: string) { const item=find(from), target=find(to); if (!item || !target || item===target || !target.parent()) return; item.move(target.parent()!, {at:target.index()}); sectionList(); }
  function editingUnit(){const c=editorRef.current?.getSelected();return pilot?(ancestor(c,'item')||ancestor(c,'section')||c):c;}
  function moveSelected(direction: number) { const c=editingUnit(), parent=c?.parent(); if (!c || !parent) return; const next=Math.max(0,Math.min(parent.components().length,c.index()+(direction>0?2:-1))); c.move(parent,{at:next}); sectionList(); }
  function duplicate() { const c=editingUnit(), parent=c?.parent(); if (!c || !parent) return; const clone=c.clone(); parent.components().add(clone,{at:c.index()+1}); editorRef.current?.select(clone); sectionList(); }
  function remove() { editingUnit()?.remove(); setSelection(null); sectionList(); }

  function openImage(target=activeImage){setReplacementFile(undefined);if(!target){notify(en?'Select an image or background first.':'请先选中图片或背景图。');return;}setReplacement({...target});}
  function replaceImage(src:string,alt:string,fit:'contain'|'cover',asset?:ProjectAsset){const ed=editorRef.current;if(!ed||!replacement)return;try{applyImage(ed,replacement,src,alt,fit);if(asset){draftRef.current={...draftRef.current,assets:[asset,...(draftRef.current.assets||[]).filter(a=>a.src!==src)]};setDraft(draftRef.current);}setReplacement(null);currentSelection();void saveNow();notify(t('imageApplied'));}catch{notify(en?'The target changed. Select the image again.':'目标图片已变化，请重新选择。');}}
  function reorder(from:string,to:string,after=false){const ed=editorRef.current;if(ed&&moveUnit(ed,from,to,after)){currentSelection();sectionList();}}
  function selectElement(id:string){let c=find(id);if(c){if(pilot&&c.getAttributes()['data-studio-item']){const image=imageTarget(c);const text=c.find('h1,h2,h3,p,a,div').filter(n=>n.is('text'));if(image)c=lookup(editorRef.current!,image.id)||c;else if(text.length===1)c=text[0];}editorRef.current?.select(c);setPropertyTab('content');c.getEl()?.scrollIntoView({block:'nearest',behavior:'smooth'});}}
  function rowDrop(event:React.DragEvent,id:string){event.preventDefault();event.stopPropagation();reorder(dragging.current,id,event.currentTarget.getBoundingClientRect().top+event.currentTarget.getBoundingClientRect().height/2<event.clientY);setDragOver('');}
  function addPromotionModule(kind:string){const ed=editorRef.current;if(!ed)return;const selectors:Record<string,string>={offer:'[data-promo-field="offer"]',products:'[data-promo-products]',terms:'[data-promo-field="terms"]'};let source=ed.getWrapper()?.find(selectors[kind])[0];source=source?ancestor(source,'section'):undefined;if(!source){const doc=new DOMParser().parseFromString(templateSource.current,'text/html');const sample=doc.querySelector(selectors[kind])?.closest('[data-studio-section]');if(sample){const selected=ancestor(ed.getSelected(),'section');const closing=ancestor(ed.getWrapper()?.find('[data-promo-field="closing"]')[0],'section');const anchor=selected||closing;const added=(anchor?.parent()||ed.getWrapper())?.append(resolveHtmlAssets(sample.outerHTML),anchor?{at:anchor.index()+(selected?1:0)}:{});if(added?.[0])ed.select(added[0]);sectionList();notify(en?'Sample module added. Replace its content.':'已添加示例模块，请替换内容。');}return;}const selected=ancestor(ed.getSelected(),'section');const clone=source.clone();(selected?.parent()||source.parent())?.append(clone,{at:selected?selected.index()+1:source.index()+1});ed.select(clone);sectionList();notify(t('inserted'));}
  function addBlock(kind: string) {
    const td='style="padding:24px 32px;font-family:Arial,sans-serif;color:#28252e;font-size:16px;line-height:1.6"';
    const common=`role="presentation" width="600" align="center" data-studio-section="true" data-gjs-name="${kind}" style="width:100%;max-width:600px;background:#fff"`;
    const content: Record<string,string> = {
      text:`<p>${lang==='en'?'A few considered words. Make them your own.':'在这里写下你的内容，让每句话都有意义。'}</p>`,
      heading:`<h2 style="font-size:30px;line-height:1.3;margin:0">${lang==='en'?'Your next big idea.':'把想法，变成下一步。'}</h2>`,
      image:'<img src="/assets/interior.jpg" alt="Sample image" width="536" style="display:block;max-width:100%;height:auto"/>',
      button:`<table role="presentation"><tr><td bgcolor="#7257dc" style="background:#7257dc"><a href="{{primary_cta_url}}" style="display:inline-block;padding:16px 28px;color:#fff;text-decoration:none;font-family:Arial,sans-serif;font-weight:bold">${lang==='en'?'Explore more':'了解更多'}</a></td></tr></table>`,
      divider:'<div style="height:1px;background:#ddd8e6;width:100%"></div>',
      section:`<p>${lang==='en'?'A new section, ready for your story.':'新的区块，等待你的故事。'}</p>`,
      columns:`<table role="presentation" width="100%"><tr><td width="50%" style="padding:12px;vertical-align:top"><h3>${lang==='en'?'First idea':'第一个亮点'}</h3><p>${lang==='en'?'Tell your story here.':'在这里介绍内容。'}</p></td><td width="50%" style="padding:12px;vertical-align:top"><h3>${lang==='en'?'Second idea':'第二个亮点'}</h3><p>${lang==='en'?'Make every detail count.':'让细节更有价值。'}</p></td></tr></table>`,
    };
    let html=`<table ${common}><tbody><tr><td ${td}>${content[kind]}</td></tr></tbody></table>`;
    if(pilot){const groups=kind==='columns'?[content.text,content.text]:[content[kind]];html=`<div data-studio-section="true" style="max-width:600px;margin:0 auto;background:#fff;font-size:0">${groups.map(value=>`<div data-studio-column="true" class="studio-column-${groups.length}" style="display:inline-block;vertical-align:top;width:${100/groups.length}%;font-size:0;text-align:left"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tbody><tr data-studio-item="true"><td ${td}>${value}</td></tr></tbody></table></div>`).join('')}</div>`;}
    const editor=editorRef.current, selected=editor?.getSelected();
    let section=selected;
    while(section && !section.getAttributes()['data-studio-section']) section=section.parent();
    const parent=section?.parent() || editor?.getWrapper();
    parent?.append(resolveHtmlAssets(html),section?{at:section.index()+1}:{}); sectionList(); notify(t('inserted'));
  }
  async function saveVersion() {
    const editor=editorRef.current; if(!editor)return;
    const snapshot={id:crypto.randomUUID(),name:versionName.trim() || `${lang==='en'?'Version':'版本'} ${draftRef.current.snapshots.length+1}`,savedAt:new Date().toISOString(),data:structuredClone(editor.getProjectData()),revision:draftRef.current.revision};
    draftRef.current={...draftRef.current,snapshots:[snapshot,...draftRef.current.snapshots].slice(0,10)};
    setVersionName(''); await saveNow(); notify(t('savedVersion'));
  }
  async function restoreVersion(id: string) {
    const snapshot=draftRef.current.snapshots.find(x=>x.id===id);if(!snapshot || !editorRef.current)return;
    editorRef.current.loadProjectData(structuredClone(snapshot.data)); changed(); setSelection(null); await saveNow(); notify(t('restoreDone'));
  }
  async function openExport() { if(!editorRef.current)return;setBusy(true);try{const value=await saveNow();setExportData(await buildEmail(editorRef.current,value,template));}catch(e){setError(String(e));}finally{setBusy(false);} }
  function assistantScope(){
    const selected=editorRef.current?.getSelected();if(!selected)throw Error(lang==='en'?'Select a section or text first.':'请先选中一个区块或文字。');
    const nodes:{id:string;tag:string;text:string;textEditable:boolean;style:Record<string,unknown>}[]=[];
    function visit(c:Component){const el=c.getEl();if(el&&c.get('type')!=='comment'&&c.get('type')!=='textnode')nodes.push({id:c.getId(),tag:el.tagName,text:(el.childElementCount===0?el.textContent||'':'').slice(0,1800),textEditable:el.childElementCount===0&&/^(P|SPAN|A|H[1-6]|STRONG|EM|B|I|LI|DIV)$/.test(el.tagName),style:c.getStyle()});c.components().models.forEach(visit);}
    visit(selected);if(nodes.length>60)throw Error(lang==='en'?'Select a smaller section.':'请选中更小的区块。');
    return {revision:draftRef.current.revision,nodes,language:draftRef.current.outputLanguage};
  }
  async function applyAssistant(baseRevision:number,allowedIds:string[],operations:ScopedOperation[]){
    const ed=editorRef.current;if(!ed)return;assertCurrentRevision(baseRevision,draftRef.current.revision);assertScopedOperations(operations,allowedIds);
    const resolved=operations.map(op=>({op,c:find(op.id)}));if(resolved.some(x=>!x.c))throw Error('selection_changed');
    if(resolved.some(({op,c})=>op.kind==='text'&&(!c!.getEl()||c!.getEl()!.childElementCount!==0)))throw Error('text_scope_changed');
    draftRef.current={...draftRef.current,snapshots:[{id:crypto.randomUUID(),name:lang==='en'?'Before AI edit':'AI 修改前',savedAt:new Date().toISOString(),data:structuredClone(ed.getProjectData()),revision:draftRef.current.revision},...draftRef.current.snapshots].slice(0,10)};
    for(const {op,c} of resolved){if(op.kind==='text'){const el=c!.getEl();if(!el||el.childElementCount!==0)throw Error('text_scope_changed');c!.components(escapeHtml(op.value));}else c!.addStyle({[op.property]:op.value});}
    currentSelection();sectionList();await saveNow();notify(lang==='en'?'Changes applied. The previous version is saved.':'修改已应用，并保存了修改前版本。');
  }
  const blocks=[['heading',Type,'headingBlock'],['text',Type,'textBlock'],['image',Image,'imageBlock'],['button',MousePointer2,'buttonBlock'],['section',LayoutGrid,'sectionBlock'],['columns',Columns2,'columnsBlock']] as const;

  return <div className="editor-shell">
    <header className="editor-header"><div className="editor-title-group"><button className="icon-button" aria-label={t('back')} onClick={async()=>{await saveNow();onBack();}}><ArrowLeft size={18}/></button><span className="brand-symbol small"><Mail size={17}/></span><div><input aria-label={t('projectTitle')} value={draft.title} onChange={e=>metadata('title',e.target.value)}/><small className={saveState==='error'?'save-error':''}>{saveState==='saving'?<span className="tiny-spinner"/>:<Check size={11}/>} {(getStorageState().mode==='session'?(lang==='en'?'Kept in this tab only':'仅保留在当前标签页'):t(saveState==='error'?'saveError':saveState==='saving'?'saving':'saved'))}</small></div></div><div className="device-switch"><button className={device==='Desktop'?'active':''} onClick={()=>{setDevice('Desktop');editorRef.current?.setDevice('Desktop');}} aria-label={t('desktop')}><Monitor size={16}/>{t('desktop')}</button><button className={device==='Mobile'?'active':''} onClick={()=>{setDevice('Mobile');editorRef.current?.setDevice('Mobile');}} aria-label={t('mobile')}><Smartphone size={16}/>{t('mobile')}</button></div><div className="editor-actions"><button className="icon-button" aria-label={t('undo')} title={t('undo')} disabled={!ready||!editorRef.current?.UndoManager.hasUndo()} onClick={()=>{editorRef.current?.UndoManager.undo();currentSelection();sectionList();}}><Undo2 size={17}/></button><button className="icon-button" aria-label={t('redo')} title={t('redo')} disabled={!ready||!editorRef.current?.UndoManager.hasRedo()} onClick={()=>{editorRef.current?.UndoManager.redo();currentSelection();sectionList();}}><Redo2 size={17}/></button><span className="toolbar-divider"/><button className="icon-button" aria-label={t('snapshots')} title={t('snapshots')} onClick={()=>setVersionsOpen(!versionsOpen)}><Clock3 size={17}/></button><button className="icon-button" aria-label="Switch language" onClick={onLanguage}><Globe2 size={17}/></button><button className="primary-button compact" disabled={!ready||busy} onClick={()=>void openExport()}><Download size={15}/>{busy?'…':t('export')}</button></div></header>
    <div className="editor-main"><aside className="editor-left"><div className="editor-panel-tabs">{([['layers',Layers3],['blocks',Plus],['assets',Image],['assistant',Sparkles]] as const).map(([id,Icon])=><button key={id} className={panel===id?'active':''} aria-label={t(id)} title={t(id)} onClick={()=>setPanel(id)}><Icon size={18}/></button>)}</div><div className="panel-title"><h2>{t(panel)}</h2>{panel==='layers'&&<span>{sections.length}</span>}</div>
      {panel==='layers'&&<><p className="panel-description">{pilot?(en?'Drag a handle on the canvas, or reorder sections and content here.':'拖动画布手柄，或在这里调整区块与内容顺序。'):t('sectionHelp')}</p><div className="layers-list">{sections.map((s,index)=><div key={s.id} className="outline-group"><div className={`layer-item ${selection?.id===s.id?'selected':''} ${dragOver===s.id?'drop-target':''}`} draggable onDragStart={e=>{dragging.current=s.id;e.dataTransfer.setData('text/plain',s.id);e.dataTransfer.effectAllowed='move';}} onDragEnd={()=>{dragging.current='';setDragOver('');}} onDragOver={e=>{e.preventDefault();setDragOver(s.id);}} onDrop={e=>{if(pilot)rowDrop(e,s.id);else{e.preventDefault();moveSection(dragging.current,s.id);setDragOver('');}}}><GripVertical size={15}/><button onClick={()=>selectElement(s.id)}><span>{s.name}</span></button><div className="layer-order"><button aria-label={`${t('up')} ${index+1}`} disabled={index===0} onClick={()=>pilot?reorder(s.id,sections[index-1].id):moveSection(s.id,sections[index-1].id)}><ArrowUp size={14}/></button><button aria-label={`${t('down')} ${index+1}`} disabled={index===sections.length-1} onClick={()=>pilot?reorder(s.id,sections[index+1].id,true):moveSection(s.id,sections[index+1].id)}><ArrowDown size={14}/></button></div></div>{s.items.map(item=><div key={item.id} className={`outline-content ${(selection?.id===item.id||ancestor(editorRef.current?.getSelected(),'item')?.getId()===item.id)?'selected':''} ${dragOver===item.id?'drop-target':''}`} draggable onDragStart={e=>{e.stopPropagation();dragging.current=item.id;e.dataTransfer.setData('text/plain',item.id);}} onDragEnd={()=>{dragging.current='';setDragOver('');}} onDragOver={e=>{e.preventDefault();e.stopPropagation();setDragOver(item.id);}} onDrop={e=>rowDrop(e,item.id)}><GripVertical size={13}/><button onClick={()=>selectElement(item.id)}>{item.name}</button></div>)}</div>)}{!sections.length&&<p className="panel-description">{t('noLayers')}</p>}</div><div className="left-source"><Code2 size={15}/><span>{template.source.repository}</span><a aria-label={t('source')} href={template.source.url} target="_blank" rel="noreferrer"><ArrowUpRight size={14}/></a></div></>}
      {panel==='blocks'&&<div className="block-grid">{template.id==='cl-27'&&(['offer','products','terms']as const).map(kind=><button className="block-button" key={kind} onClick={()=>addPromotionModule(kind)}><Copy size={22}/><span>{({offer:en?'Offer module':'优惠主区',products:en?'Product selection':'商品精选',terms:en?'Offer details':'活动细则'})[kind]}</span></button>)}{blocks.map(([kind,Icon,key])=><button key={kind} className="block-button" onClick={()=>addBlock(kind)}><Icon size={24} strokeWidth={1.5}/><span>{t(key)}</span></button>)}<button className="block-button" onClick={()=>addBlock('divider')}><span className="divider-icon"/><span>{t('dividerBlock')}</span></button></div>}
      {panel==='assets'&&<div className="assets-panel"><p>{en?'Select the image to replace, then choose a project image or sample.':'先选中要替换的图片，再选择项目图片或示例图。'}</p><button className="upload-zone" onClick={()=>openImage()}><Upload size={24}/><strong>{en?'Replace selected image':'替换选中图片'}</strong><small>{t('imageHelp')}</small></button><h3>{en?'Images in this email':'邮件内的图片'}</h3><div className="asset-grid">{images.map((image,i)=><button key={image.id} title={image.kind==='background'?(en?'Background':'背景图'):image.alt} onClick={()=>openImage(image)}><img src={image.src} alt={(image.kind==='background'?(en?'Background':'背景图'):(image.alt||'Image'))+' '+(i+1)}/></button>)}</div>{(draft.assets||[]).length>0&&<><h3>{en?'Project images':'本项目图片'}</h3><div className="asset-grid">{draft.assets?.map(a=><button key={a.id} title={a.name} onClick={()=>{if(activeImage){setReplacement({...activeImage,candidate:a.src});}else notify(t('select'));}}><img src={a.src} alt={a.name}/></button>)}</div></>}<h3>{en?'Sample images':'示例图片'}</h3><div className="asset-grid">{['food','interior','travel','fashion','work','coffee'].map(name=><button key={name} onClick={()=>{if(activeImage){setReplacement({...activeImage,candidate:assetUrl(`/assets/${name}.jpg`)});}else notify(t('select'));}}><img src={assetUrl(`/assets/${name}.jpg`)} alt={name}/></button>)}</div></div>}
      {panel==='assistant'&&<SelectionAssistant lang={lang} getScope={assistantScope} onApply={applyAssistant} revision={revision}/>}
    </aside>
    <section className="canvas-area"><div className="canvas-meta"><span className="sample-badge">{draft.campaign?(draft.generation?.mode==='model'?(lang==='en'?'AI draft · review required':'AI 草稿 · 待核对'):(lang==='en'?'Rules draft · review required':'规则草稿 · 待核对')):t('demo')}</span><span>{device==='Desktop'?'600 px':'375 px'}</span><span>{pilot?(en?'Enhanced editing trial':'增强编辑体验'):template.source.license+' source'}</span></div><div className="canvas-holder"><div ref={canvas} className="grapes-host" data-testid="editor-canvas"/>{!ready&&!error&&<div className="canvas-loading"><span className="spinner"/>{t('loading')}</div>}</div><div className="canvas-bottom"><MousePointer2 size={13}/>{lang==='en'?'Click to select · Double-click text to edit':'单击选中 · 双击文字直接编辑'}<span>rev. {revision}</span></div></section>
    <aside className="properties-panel"><div className="properties-tabs">{(['content','design','settings'] as const).map(id=><button key={id} className={propertyTab===id?'active':''} onClick={()=>setPropertyTab(id)}>{id==='settings'?<Settings2 size={16}/>:t(id)}</button>)}</div>
      {propertyTab==='settings'?<div className="property-content"><div className="property-section"><h3>{t('settings')}</h3><label>{t('subject')}<input value={draft.subject} onChange={e=>metadata('subject',e.target.value)}/></label><label>{t('preheader')}<textarea rows={3} value={draft.preheader} onChange={e=>metadata('preheader',e.target.value)}/></label><label>{t('language')}<select value={draft.outputLanguage} onChange={e=>metadata('outputLanguage',e.target.value)}><option value="en">English</option><option value="zh-Hant">繁體中文</option><option value="zh-Hans">简体中文</option></select></label></div><p className="context-note">{t('demoNote')}</p><div className="property-section"><h3>{t('license')}</h3><p>{template.source.repository}</p><a href={template.source.url} target="_blank" rel="noreferrer">{t('source')}<ArrowUpRight size={13}/></a><p className="small-muted">MIT · {template.source.commit.slice(0,8)}</p></div></div>:!selection?<div className="selection-empty"><MousePointer2 size={31} strokeWidth={1.3}/><h3>{t('select')}</h3><p>{t('selectSub')}</p></div>:<div className="property-content" key={selection.id}><div className="selected-label"><strong>{activeImage?(activeImage.kind==='image'?(en?'Image':'图片'):(en?'Background':'背景')):(ancestor(editorRef.current?.getSelected(),'item')?.getId()===selection.id?(en?'Content':'内容'):ancestor(editorRef.current?.getSelected(),'section')?.getId()===selection.id?(en?'Section':'区块'):selection.name)}</strong></div><div className="selection-actions">{[[Copy,t('duplicate'),duplicate],[ArrowUp,t('up'),()=>moveSelected(-1)],[ArrowDown,t('down'),()=>moveSelected(1)],[ChevronRight,t('parent'),()=>{const c=editorRef.current?.getSelected();const p=pilot?(ancestor(c?.parent(),'item')||ancestor(c?.parent(),'section')):c?.parent();if(p)editorRef.current?.select(p);}],[Trash2,t('remove'),remove]].map(([Icon,label,action],index)=>{const I=Icon as typeof Copy;return <button key={index} className={`icon-button ${index===4?'danger':''}`} aria-label={String(label)} title={String(label)} onClick={action as ()=>void}><I size={15}/></button>;})}</div>
        {pilot&&selection&&layoutInfo(ancestor(editorRef.current?.getSelected(),'section'))&&<div className="property-section"><h3>{en?'Section layout':'区块布局'}</h3><p className="small-muted">{en?'Content is preserved. Columns stack on mobile.':'保留现有内容，手机端自动纵向排列。'}</p><div className="layout-presets">{([1,2] as const).map(count=><button className="secondary-button" key={count} onClick={()=>{const ed=editorRef.current,section=ancestor(ed?.getSelected(),'section');if(ed&&section){changeLayout(ed,section,count);currentSelection();sectionList();notify(en?'Layout updated':'布局已更新');}}}>{count===1?<LayoutGrid size={17}/>:<Columns2 size={17}/ >}{count===1?(en?'One column':'单栏'):(en?'Two columns':'双栏')}</button>)}</div></div>}
        {propertyTab==='content'&&<div className="property-section">
          {(selection.type==='text'||['h1','h2','h3','h4','p','span','a','button'].includes(selection.tag))&&<label>{t('text')}<textarea aria-label={t('text')} rows={6} value={selection.text} onChange={e=>{const c=editorRef.current?.getSelected();c?.components(escapeHtml(e.target.value).replaceAll('\n','<br>'));setSelection({...selection,text:e.target.value});}}/></label>}
          {activeImage&&<><img className="selected-image" src={activeImage.src} alt={activeImage.alt}/><button className="primary-button full" onClick={()=>openImage()}><Upload size={15}/>{activeImage.kind==='background'?(en?'Replace background':'替换背景图'):(en?'Replace image':'替换图片')}</button>{activeImage.kind==='image'&&<label>{t('alt')}<input value={activeImage.alt} onChange={e=>{const c=lookup(editorRef.current!,activeImage.id);c?.addAttributes({alt:e.target.value});currentSelection();}}/></label>}</>}
          {(selection.tag==='a'||selection.href)&&<label>{t('href')}<input value={linkUrl} onChange={e=>setLinkUrl(e.target.value)} onBlur={()=>{if(isSafeUrl(linkUrl)){editorRef.current?.getSelected()?.addAttributes({href:linkUrl});currentSelection();}else notify(t('unsafe'));}}/></label>}
          {!['text','image'].includes(selection.type)&&!['h1','h2','h3','h4','p','span','a','button'].includes(selection.tag)&&<p className="context-note">{t('selectSub')}</p>}
        </div>}
        {propertyTab==='design'&&<><div className="property-section"><h3>{t('typography')}</h3><label>Font family<select value={selection.style['font-family']?.includes('Georgia')?'Georgia, serif':'Arial, sans-serif'} onChange={e=>style('font-family',e.target.value)}><option value="Arial, sans-serif">Arial / Sans serif</option><option value="Georgia, serif">Georgia / Serif</option><option value="'PingFang TC', 'Microsoft JhengHei', sans-serif">繁體中文 / Sans serif</option></select></label><div className="property-pair"><label>{t('size')}<input aria-label={t('size')} value={selection.style['font-size']||''} onChange={e=>style('font-size',e.target.value)}/></label><label>{t('lineHeight')}<input value={selection.style['line-height']||''} onChange={e=>style('line-height',e.target.value)}/></label></div><label>{t('color')}<div className="color-input"><input type="color" aria-label={t('color')} value={/^#[0-9a-f]{6}$/i.test(selection.style.color)?selection.style.color:'#28252e'} onChange={e=>style('color',e.target.value)}/><input value={selection.style.color||''} onChange={e=>style('color',e.target.value)}/></div></label><label>{t('align')}<div className="align-controls">{[['left',AlignLeft],['center',AlignCenter],['right',AlignRight]].map(([align,Icon])=>{const I=Icon as typeof AlignLeft;return <button key={String(align)} className="icon-button" aria-label={String(align)} onClick={()=>style('text-align',String(align))}><I size={17}/></button>;})}</div></label></div><div className="property-section"><h3>{t('design')}</h3><label>{t('background')}<input value={selection.style['background-color']||''} onChange={e=>style('background-color',e.target.value)}/></label><label>{t('padding')}<input aria-label={t('padding')} value={selection.style.padding||''} onChange={e=>style('padding',e.target.value)}/></label><label>{t('width')}<input aria-label={t('width')} value={selection.style.width||''} onChange={e=>{style('width',e.target.value);if(selection.type==='image'&&/^\d+(px)?$/.test(e.target.value))editorRef.current?.getSelected()?.addAttributes({width:e.target.value.replace('px','')});}}/></label><label>{t('radius')}<input value={selection.style['border-radius']||''} onChange={e=>style('border-radius',e.target.value)}/></label></div></>}
      </div>}
    </aside></div>
    {replacement&&<ImageReplaceDialog key={replacement.id} target={replacement} en={en} assets={draft.assets||[]} initialFile={replacementFile} onClose={()=>setReplacement(null)} onApply={replaceImage}/>}
    {toast&&<div className="toast"><Check size={16}/>{toast}</div>}
    {error&&<div className="floating-error"><span>{error}</span><button className="icon-button" aria-label={t('close')} onClick={()=>setError('')}><X size={16}/></button></div>}
    {versionsOpen&&<div className="modal-backdrop" onClick={()=>setVersionsOpen(false)}><section className="history-modal" role="dialog" aria-modal="true" aria-label={t('snapshots')} onClick={e=>e.stopPropagation()}><div className="modal-header"><h2>{t('snapshots')}</h2><button className="icon-button" aria-label={t('close')} onClick={()=>setVersionsOpen(false)}><X size={20}/></button></div><div className="history-content"><div className="save-version"><input aria-label={t('versionName')} placeholder={t('versionName')} value={versionName} onChange={e=>setVersionName(e.target.value)}/><button className="primary-button" onClick={()=>void saveVersion()}><Save size={15}/>{t('saveVersion')}</button></div>{draft.snapshots.map(s=><div className="version-row" key={s.id}><Clock3 size={18}/><div><strong>{s.name}</strong><small>{new Date(s.savedAt).toLocaleString(lang)}</small></div><button className="secondary-button" onClick={()=>void restoreVersion(s.id)}>{t('restore')}</button></div>)}{!draft.snapshots.length&&<p className="context-note">{t('noVersions')}</p>}</div></section></div>}
    {exportData&&<div className="modal-backdrop" onClick={()=>setExportData(null)}><section className="export-modal" role="dialog" aria-modal="true" aria-label={t('export')} onClick={e=>e.stopPropagation()}><div className="modal-header"><div><small>EMAIL STUDIO / EXPORT</small><h2>{t('exportTitle')}</h2></div><button className="icon-button" aria-label={t('close')} onClick={()=>setExportData(null)}><X size={20}/></button></div><div className="export-body"><p>{t('exportSub')}</p><div className="export-checks"><div><ShieldCheck size={18}/><strong>{t('tableSafety')}</strong><span className="sample-badge">{t(exportData.report.status==='draft_needs_configuration'?'pendingLabel':'verifiedLabel')}</span></div><dl><dt>{t('bytes')}</dt><dd>{(exportData.report.bytes/1024).toFixed(1)} KB</dd><dt>{t('pending')}</dt><dd>{exportData.report.unresolved.length}</dd><dt>{t('localImages')}</dt><dd>{exportData.report.localImages.length}</dd></dl>{exportData.report.unresolved.length>0&&<div className="placeholder-list">{exportData.report.unresolved.map(p=><code key={p}>{p}</code>)}</div>}<p>{t('demoNote')}</p><p>{t('inbox')}</p></div><button className="primary-button full" onClick={async()=>{setBusy(true);try{download(await emailPackage(exportData.html,draftRef.current,template,exportData.license),'email-studio-package.zip');}catch(e){setError(String(e));}finally{setBusy(false);}}} disabled={busy}><Download size={17}/>{busy?'…':t('package')}</button><div className="export-secondary"><button className="secondary-button" onClick={()=>download(exportData.html,'email.html','text/html')}><Code2 size={16}/>{t('html')}</button><button className="secondary-button" onClick={()=>download(JSON.stringify(draftRef.current,null,2),'email-project.json','application/json')}><Download size={16}/>{t('project')}</button></div></div></section></div>}
  </div>;
}
