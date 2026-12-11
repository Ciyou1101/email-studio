import type {Component,Editor} from 'grapesjs';
import {isSafeUrl} from './core.mjs';
export const editingPilots=['cl-06','cl-14','mt-01','cl-27'];
export type ImageTarget={id:string;kind:'image'|'background';src:string;alt:string;candidate?:string};
export type OutlineEntry={id:string;name:string;items:{id:string;name:string}[]};
const children=(c:Component)=>c.components().models;
export const has=(c:Component,key:string)=>Boolean(c.getAttributes()[`data-studio-${key}`]);
export function ancestor(c:Component|undefined,key:string):Component|undefined {while(c){if(has(c,key))return c;c=c.parent();}}
export function lookup(ed:Editor,id:string){return ed.getWrapper()?.find(`#${CSS.escape(id)}`)[0];}
export function outlookOpening(comment:string){const start=comment.indexOf('<table');return start<0?'':comment.slice(start).replace(/<!\[endif\]\s*$/,'');}
export function prepareEditingDocument(doc:Document){
 const sections=Array.from(doc.body.querySelectorAll<HTMLElement>('div[style]')).filter(e=>/max-width:\s*600px/.test(e.getAttribute('style')||'')).filter(e=>!e.parentElement?.closest('[data-studio-section]'));
 for(const [i,el] of sections.entries()){
  // MJML's outer Outlook tables bridge adjacent sections. Make each pair travel with its section.
  let previous=el.previousSibling;while(previous?.nodeType===3&&!previous.textContent?.trim())previous=previous.previousSibling;let opening='';
  if(previous?.nodeType===8){opening=outlookOpening(previous.textContent||'');}
  const group=doc.createElement('div');group.setAttribute('data-studio-section','true');group.setAttribute('data-gjs-name',`Section ${i+1}`);group.style.cssText='max-width:600px;margin:0 auto;';
  el.before(group);group.append(el);
  if(opening){group.prepend(doc.createComment(`[if mso | IE]>${opening}<![endif]`));group.append(doc.createComment('[if mso | IE]></td></tr></table><![endif]'));}
 }
 // Remove only the now-replaced outer conditional tables, never conditional content inside a section.
 for(const group of Array.from(doc.querySelectorAll('[data-studio-section]'))){const parent=group.parentNode;if(!parent)continue;for(const node of Array.from(parent.childNodes)){if(node.nodeType===8&&/\[if mso \| IE\]/.test(node.textContent||'')&&/<\/?table/.test(node.textContent||''))node.remove();}}
 for(const col of Array.from(doc.querySelectorAll<HTMLElement>('div[class*="mj-column-per-"]'))){col.setAttribute('data-studio-column','true');const body=col.querySelector(':scope > table > tbody');if(!body)continue;for(const row of Array.from(body.children)){if(row.tagName==='TR'){row.setAttribute('data-studio-item','true');}}}
}
function title(c:Component,en:boolean){const el=c.getEl();if(!el)return en?'Content':'内容';const image=el.tagName==='IMG'?el:el.querySelector('img');const txt=(el.textContent||'').replace(/\s+/g,' ').trim();if(image&&!txt)return (en?'Image · ':'图片 · ')+(image.getAttribute('alt')||'').slice(0,30);return txt.slice(0,38)||(image?(en?'Image':'图片'):(en?'Content':'内容'));}
export function outline(ed:Editor,en:boolean):OutlineEntry[]{return(ed.getWrapper()?.find('[data-studio-section]')||[]).filter(c=>!ancestor(c.parent(),'section')).map((c,i)=>({id:c.getId(),name:`${en?'Section':'区块'} ${i+1} · ${title(c,en)}`,items:c.find('[data-studio-item]').map(row=>({id:row.getId(),name:title(row,en)}))}));}
export function imageTarget(c:Component|undefined):ImageTarget|null {
 if(!c)return null;const a=c.getAttributes();if(c.is('image')||c.get('tagName')==='img')return{id:c.getId(),kind:'image',src:a.src||String(c.get('src')||''),alt:a.alt||''};
 const style=c.getStyle();const bg=String(style['background-image']||style.background||'');const src=a.background||bg.match(/url\(["']?([^)'"\s]+)["']?\)/)?.[1];
 if(src)return{id:c.getId(),kind:'background',src,alt:''};
 const imgs=c.find('img');if(imgs.length===1&&!c.find('p,h1,h2,h3').length)return imageTarget(imgs[0]);return null;
}
export function applyImage(ed:Editor,target:ImageTarget,src:string,alt:string,fit:'contain'|'cover'){
 if(!src||!isSafeUrl(src,true))throw Error('unsafe_image');const c=lookup(ed,target.id);if(!c)throw Error('image_target_missing');
 if(target.kind==='image'){if(!(c.is('image')||c.get('tagName')==='img'))throw Error('image_target_changed');c.addAttributes({src,alt});c.addStyle({'object-fit':fit});}
 else{const current=imageTarget(c);if(!current||current.kind!=='background')throw Error('image_target_changed');const scope=ancestor(c,'section')||c;for(const node of [scope,...descendants(scope)]){const attrs=node.getAttributes();const style={...node.getStyle()};let changed=false;for(const key of ['background','background-image'])if(typeof style[key]==='string'&&String(style[key]).includes(target.src)){style[key]=String(style[key]).split(target.src).join(src);changed=true;}if(node===c||changed){if(!style['background-image']&&!String(style.background).includes('url('))style['background-image']=`url("${src}")`;style['background-size']=fit;node.setStyle(style);}if(attrs.background===target.src)node.addAttributes({background:src});if(node.get('tagName')==='v:fill'&&attrs.src===target.src)node.addAttributes({src});if(node.get('type')==='comment'){const content=String(node.get('content')||'');if(content.includes(target.src))node.set('content',content.split(target.src).join(src));}}}
 ed.select(c);
}
function descendants(c:Component):Component[]{return children(c).flatMap(x=>[x,...descendants(x)]);}
export function documentImages(ed:Editor){return descendants(ed.getWrapper()!).filter(c=>c.is('image')||c.get('tagName')==='img'||c.getAttributes().background||/url\(/.test(String(c.getStyle()['background-image']||c.getStyle().background||''))).map(c=>imageTarget(c)).filter((t):t is ImageTarget=>Boolean(t));}
export function moveUnit(ed:Editor,fromId:string,toId:string,after=false){const from=lookup(ed,fromId),to=lookup(ed,toId);if(!from||!to||from===to)return false;const section=has(from,'section');if(section!==has(to,'section')||(!section&&(!has(from,'item')||!has(to,'item'))))return false;const parent=to.parent();if(!parent||ancestor(parent,'item')===from)return false;if(section&&from.parent()!==parent)return false;for(let cursor:Component|undefined=parent;cursor;cursor=cursor.parent())if(cursor===from)return false;let at=to.index()+(after?1:0);if(from.parent()===parent&&(from.index()===at||from.index()===at-1))return false;from.move(parent,{at});if(has(to,'empty'))to.remove();ed.select(from);return true;}
export function layoutInfo(section:Component|undefined){if(!section)return null;const cols=section.find('[data-studio-column]').filter(c=>!c.find('[data-studio-column]').length);if(!cols.length||cols.some(c=>c.parent()!==cols[0].parent()))return null;return {cols,parent:cols[0].parent()!};}
export function changeLayout(ed:Editor,section:Component,count:1|2){
 const info=layoutInfo(section);if(!info)throw Error('layout_not_supported');
 const groups=info.cols.map(c=>c.find('[data-studio-item]').filter(r=>!has(r,'empty')));const all=groups.flat();
 const rows=count===1?[all]:groups.length===2?groups:[all.slice(0,Math.ceil(all.length/2)),all.slice(Math.ceil(all.length/2))];
 const old=[...children(info.parent)];const width=Math.max(100,Math.round((info.parent.getEl()?.clientWidth||540)/count));
 const comment=(content:string)=>({type:'comment',content});
 info.parent.append(comment('[if mso | IE]><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><![endif]'));
 rows.forEach(group=>{
  info.parent.append(comment(`[if mso | IE]><td width="${width}" valign="top"><![endif]`));
  const column=info.parent.append({tagName:'div',attributes:{'data-studio-column':'true',class:`studio-column-${count}`},style:{display:'inline-block','vertical-align':'top',width:`${100/count}%`,'font-size':'0','text-align':'left'},components:[{tagName:'table',attributes:{role:'presentation',width:'100%',cellpadding:'0',cellspacing:'0'},components:[{tagName:'tbody'}]}]})[0];
  const body=children(children(column)[0])[0];
  if(group.length)group.forEach(row=>row.move(body));
  else body.append({tagName:'tr',attributes:{'data-studio-item':'true','data-studio-empty':'true'},components:[{tagName:'td',style:{padding:'24px','font-size':'16px'},components:'&nbsp;'}]});
  info.parent.append(comment('[if mso | IE]></td><![endif]'));
 });
 info.parent.append(comment('[if mso | IE]></tr></table><![endif]'));
 old.forEach(c=>c.remove());ed.select(section);
}
export const editingCss='@media only screen and (min-width:481px){.studio-column-1{width:100%!important}.studio-column-2{width:50%!important}}@media only screen and (max-width:480px){.studio-column-1,.studio-column-2{width:100%!important;display:block!important}}';

// Canvas controls live outside component models. They are never serialized or exported.
export function installCanvasControls(ed:Editor,options:{en:boolean;replace:(target:ImageTarget,file?:File)=>void;changed:()=>void}){
 const doc=ed.Canvas.getDocument()!,win=ed.Canvas.getWindow()!;if(!doc||!win)return()=>{};
 const root=doc.createElement('div');root.setAttribute('data-studio-controls','true');root.style.cssText='position:absolute;left:0;top:0;z-index:99999;pointer-events:none;font:13px Arial,sans-serif;';doc.body.append(root);
 const sheet=doc.createElement('style');sheet.textContent='[data-studio-controls] button{pointer-events:auto;border:0;background:#6347c7;color:white;padding:6px 9px;border-radius:5px;cursor:grab;font:13px Arial,sans-serif;box-shadow:0 2px 8px #0002;white-space:nowrap}';doc.head.append(sheet);
 let selected:Component|undefined,raf=0,active=false;let cleanupDrag=()=>{};
 function control(label:string,x:number,y:number,down?:(e:PointerEvent)=>void,click?:()=>void){const b=doc.createElement('button');b.type='button';b.textContent=label;b.setAttribute('aria-label',label);b.style.cssText=`position:absolute;left:${x}px;top:${y}px`;b.onpointerdown=e=>{e.stopPropagation();if(down)down(e);};b.onclick=e=>{e.preventDefault();e.stopPropagation();click?.();};root.append(b);return b;}
 function start(e:PointerEvent,unit:Component){if(e.button!==0)return;e.preventDefault();cleanupDrag();active=true;(e.currentTarget as HTMLElement)?.setPointerCapture?.(e.pointerId);ed.select(unit);const line=doc.createElement('div');line.style.cssText='position:absolute;height:4px;background:#7654d9;z-index:999999;pointer-events:none;border-radius:3px;';root.append(line);let target:Component|undefined,after=false,moved=false,lastY=e.clientY,lastX=e.clientX,scrollFrame=0;const startY=e.clientY;
 const candidates=()=>has(unit,'section')?(ed.getWrapper()?.find('[data-studio-section]')||[]).filter(c=>c.parent()===unit.parent()):ed.getWrapper()?.find('[data-studio-item]')||[];
 function update(x:number,y:number){lastX=x;lastY=y;if(x<0||x>win.innerWidth){target=undefined;line.style.display='none';return;}line.style.display='block';if(Math.abs(y-startY)>4)moved=true;let best:Component|undefined,dist=Infinity;for(const c of candidates()){if(c===unit)continue;const el=c.getEl();if(!el)continue;const r=el.getBoundingClientRect();if(!r.height)continue;const dx=x<r.left?r.left-x:x>r.right?x-r.right:0;const d=Math.abs(y-(r.top+r.height/2))+dx*2;if(d<dist){dist=d;best=c;}}target=best;if(best){const r=best.getEl()!.getBoundingClientRect();after=y>r.top+r.height/2;line.style.left=`${r.left+win.scrollX}px`;line.style.top=`${(after?r.bottom:r.top)+win.scrollY}px`;line.style.width=`${r.width}px`;}}
 const move=(event:PointerEvent)=>{update(event.clientX,event.clientY);};
 const stop=()=>{const dest=target;const position=after;cleanupDrag();if(moved&&dest&&moveUnit(ed,unit.getId(),dest.getId(),position))options.changed();paint();};
 function autoScroll(){if(lastY<65)win.scrollBy(0,-14);else if(lastY>win.innerHeight-65)win.scrollBy(0,14);update(lastX,lastY);scrollFrame=win.requestAnimationFrame(autoScroll);}
 const host=doc.defaultView!.parent;win.addEventListener('pointermove',move,true);win.addEventListener('pointerup',stop,{once:true,capture:true});host.addEventListener('pointerup',stop,{once:true,capture:true});const cancel=(event:KeyboardEvent)=>{if(event.key==='Escape'){cleanupDrag();paint();}};win.addEventListener('keydown',cancel);host.addEventListener('keydown',cancel);
 cleanupDrag=()=>{active=false;win.cancelAnimationFrame(scrollFrame);win.removeEventListener('pointermove',move,true);win.removeEventListener('pointerup',stop,true);host.removeEventListener('pointerup',stop,true);win.removeEventListener('keydown',cancel);host.removeEventListener('keydown',cancel);line.remove();cleanupDrag=()=>{};};scrollFrame=win.requestAnimationFrame(autoScroll);
 }
 function paint(){if(active)return;root.replaceChildren();for(const section of ed.getWrapper()?.find('[data-studio-section]')||[]){const r=section.getEl()?.getBoundingClientRect();if(!r||r.height<8)continue;control(options.en?'⋮⋮ Move section':'⋮⋮ 拖动区块',Math.max(0,r.left+win.scrollX),r.top+win.scrollY,e=>start(e,section),()=>ed.select(section));}
 if(selected){const unit=ancestor(selected,'item');const image=imageTarget(selected);const r=selected.getEl()?.getBoundingClientRect();if(r&&image)control(options.en?'Replace image':'替换图片',r.left+win.scrollX+Math.max(0,r.width-100),r.top+win.scrollY,undefined,()=>options.replace(image));if(unit){const b=unit.getEl()?.getBoundingClientRect();if(b)control(options.en?'⋮⋮ Move content':'⋮⋮ 拖动内容',Math.max(0,b.left+win.scrollX),b.top+win.scrollY+28,e=>start(e,unit));}}
 }
 const schedule=()=>{win.cancelAnimationFrame(raf);raf=win.requestAnimationFrame(paint);};const select=(c:Component)=>{selected=c;schedule();};const deselect=()=>{selected=undefined;schedule();};
 ed.on('component:selected',select);ed.on('component:deselected',deselect);ed.on('update',schedule);win.addEventListener('resize',schedule);const observer=new ResizeObserver(schedule);observer.observe(doc.body);
 const click=(event:MouseEvent)=>{const el=event.target as Element;if(el.closest('[data-studio-controls]'))return;const img=el.closest('img');if(img){const c=lookup(ed,img.id);if(c)ed.select(c);}};doc.addEventListener('click',click);
 const dragover=(event:DragEvent)=>{if(event.dataTransfer?.types.includes('Files'))event.preventDefault();};
 const drop=(event:DragEvent)=>{if(!event.dataTransfer?.files.length)return;event.preventDefault();event.stopPropagation();const el=event.target as Element;const image=el.closest('img');const c=image?lookup(ed,image.id):el.id?lookup(ed,el.id):undefined;const target=imageTarget(c);if(target)options.replace(target,event.dataTransfer.files[0]);};
 const doubleClick=(event:MouseEvent)=>{const el=event.target as Element;const image=el.closest('img');if(!image)return;event.preventDefault();event.stopImmediatePropagation();const c=lookup(ed,image.id),target=imageTarget(c);if(target)options.replace(target);};
 doc.addEventListener('dragover',dragover);doc.addEventListener('drop',drop,true);doc.addEventListener('dblclick',doubleClick,true);schedule();
 return()=>{cleanupDrag();win.cancelAnimationFrame(raf);observer.disconnect();ed.off('component:selected',select);ed.off('component:deselected',deselect);ed.off('update',schedule);win.removeEventListener('resize',schedule);doc.removeEventListener('click',click);doc.removeEventListener('dragover',dragover);doc.removeEventListener('drop',drop,true);doc.removeEventListener('dblclick',doubleClick,true);root.remove();sheet.remove();};
}
