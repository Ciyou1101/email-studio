import type { BrandProfile, Draft } from './types';
const DB='email-studio-v1';
type Store='drafts'|'brands';
type RecordValue=Draft|BrandProfile;
let connection:Promise<IDBDatabase>|undefined;
let active:IDBDatabase|undefined;
let unavailable=false;
let state={mode:'persistent' as 'persistent'|'session',reason:''};
const listeners=new Set<()=>void>();
const memory:Record<Store,Map<string,RecordValue>>={drafts:new Map(),brands:new Map()};
const pending:Record<Store,Map<string,RecordValue|null>>={drafts:new Map(),brands:new Map()};
export const getStorageState=()=>state;
export function subscribeStorage(listener:()=>void){listeners.add(listener);return()=>{listeners.delete(listener);};}
function session(error:unknown){unavailable=true;active?.close();active=undefined;connection=undefined;state={mode:'session',reason:error instanceof Error?error.message:'storage_unavailable'};listeners.forEach(fn=>fn());}
function open():Promise<IDBDatabase>{
  if(!connection)connection=new Promise((resolve,reject)=>{
    let settled=false;
    const finish=(error?:Error,db?:IDBDatabase)=>{if(settled){db?.close();return;}settled=true;clearTimeout(timer);if(error)reject(error);else resolve(db!);};
    const timer=setTimeout(()=>finish(Error('storage_open_timeout')),1800);
    try{
      const request=indexedDB.open(DB,2);
      request.onblocked=()=>finish(Error('storage_upgrade_blocked'));
      request.onupgradeneeded=()=>{
        if(settled){request.transaction?.abort();return;}
        for(const name of ['drafts','brands'])if(!request.result.objectStoreNames.contains(name))request.result.createObjectStore(name,{keyPath:'id'});
      };
      request.onsuccess=()=>{const db=request.result;if(settled){db.close();return;}active=db;db.onversionchange=()=>{db.close();if(active===db){active=undefined;connection=undefined;}};finish(undefined,db);};
      request.onerror=()=>finish(request.error||Error('storage_open_failed'));
    }catch(error){finish(error instanceof Error?error:Error('storage_unavailable'));}
  });
  return connection;
}
function transaction<T>(db:IDBDatabase,store:Store,mode:IDBTransactionMode,operation:(objectStore:IDBObjectStore)=>IDBRequest<T>):Promise<T>{
  return new Promise((resolve,reject)=>{
    const tx=db.transaction(store,mode);let value:T;
    const timer=setTimeout(()=>{tx.abort();reject(Error('storage_transaction_timeout'));},2000);
    try{const request=operation(tx.objectStore(store));request.onsuccess=()=>{value=request.result;};tx.oncomplete=()=>{clearTimeout(timer);resolve(value);};tx.onerror=tx.onabort=()=>{clearTimeout(timer);reject(tx.error||Error('storage_transaction_failed'));};}
    catch(error){clearTimeout(timer);tx.abort();reject(error);}
  });
}
async function database(){if(unavailable)return null;try{return await open();}catch(error){session(error);return null;}}
async function list<T extends RecordValue>(store:Store):Promise<T[]>{
  const db=await database();
  if(db)try{const values=await transaction<RecordValue[]>(db,store,'readonly',s=>s.getAll());for(const value of values)if(!pending[store].has(value.id))memory[store].set(value.id,value);}catch(error){session(error);}
  return [...memory[store].values()].map(value=>structuredClone(value)) as T[];
}
async function put(store:Store,value:RecordValue){
  const copy=structuredClone(value);memory[store].set(value.id,copy);pending[store].set(value.id,copy);
  const db=await database();
  if(db)try{await transaction(db,store,'readwrite',s=>s.put(copy));if(pending[store].get(value.id)===copy)pending[store].delete(value.id);}catch(error){session(error);}
}
export async function retryPersistence(){
  unavailable=false;connection=undefined;
  const db=await database();if(!db)return false;
  try{
    for(const store of ['drafts','brands'] as Store[])for(const[id,value]of pending[store]){if(value===null)await transaction(db,store,'readwrite',s=>s.delete(id));else await transaction(db,store,'readwrite',s=>s.put(value));if(pending[store].get(id)===value)pending[store].delete(id);}
    state={mode:'persistent',reason:''};listeners.forEach(fn=>fn());return true;
  }catch(error){session(error);return false;}
}
export async function listBrands(){return(await list<BrandProfile>('brands')).sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt));}
export async function saveBrand(profile:BrandProfile){await put('brands',profile);}
export async function saveDraft(draft:Draft){await put('drafts',draft);}
export async function listDrafts(){return(await list<Draft>('drafts')).sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt));}
export async function deleteDraft(id:string){
  memory.drafts.delete(id);pending.drafts.set(id,null);const db=await database();
  if(db)try{await transaction(db,'drafts','readwrite',s=>s.delete(id));if(pending.drafts.get(id)===null)pending.drafts.delete(id);}catch(error){session(error);}
}
