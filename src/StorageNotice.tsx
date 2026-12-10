import { useState,useSyncExternalStore } from 'react';
import type { Lang } from './types';
import { getStorageState,subscribeStorage,retryPersistence } from './storage';
export default function StorageNotice({lang,onRecovered}:{lang:Lang;onRecovered:()=>void}){
  const state=useSyncExternalStore(subscribeStorage,getStorageState),[busy,setBusy]=useState(false);
  if(state.mode!=='session')return null;
  const en=lang==='en';
  return <div className="storage-notice" role="status"><div><strong>{en?'Local saving is unavailable':'本地保存暂不可用'}</strong><p>{en?'Editing still works in this tab. Export a project JSON before closing. If an older version is open, close that tab, then retry saving.':'可以继续在当前标签页编辑，关闭前请导出项目 JSON。若旧版页面仍开着，请关闭旧页面后重试保存。'}</p></div><button className="secondary-button" disabled={busy} onClick={async()=>{setBusy(true);try{if(await retryPersistence())onRecovered();}finally{setBusy(false);}}}>{busy?'…':en?'Retry local saving':'重试本地保存'}</button></div>;
}
