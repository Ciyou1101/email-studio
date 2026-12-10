import type { BrandProfile, Draft } from './types';
const DB = 'email-studio-v1';
let connection: Promise<IDBDatabase> | undefined;
function open() {
  if (!connection) connection = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB, 2);
    request.onupgradeneeded = () => {for(const name of ['drafts','brands'])if(!request.result.objectStoreNames.contains(name))request.result.createObjectStore(name, { keyPath: 'id' });};
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  return connection;
}
export async function listBrands():Promise<BrandProfile[]> {
  const db=await open();return new Promise((resolve,reject)=>{const r=db.transaction('brands','readonly').objectStore('brands').getAll();r.onsuccess=()=>resolve(r.result.sort((a:BrandProfile,b:BrandProfile)=>b.updatedAt.localeCompare(a.updatedAt)));r.onerror=()=>reject(r.error);});
}
export async function saveBrand(profile:BrandProfile):Promise<void> {
  const db=await open();return new Promise((resolve,reject)=>{const tx=db.transaction('brands','readwrite');tx.objectStore('brands').put(profile);tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error);});
}
export async function saveDraft(draft: Draft): Promise<void> {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('drafts', 'readwrite'); tx.objectStore('drafts').put(structuredClone(draft));
    tx.oncomplete = () => resolve(); tx.onerror = () => reject(tx.error); tx.onabort = () => reject(tx.error);
  });
}
export async function listDrafts(): Promise<Draft[]> {
  const db = await open();
  return new Promise((resolve, reject) => {
    const request = db.transaction('drafts', 'readonly').objectStore('drafts').getAll();
    request.onsuccess = () => resolve((request.result as Draft[]).sort((a,b) => b.updatedAt.localeCompare(a.updatedAt)));
    request.onerror = () => reject(request.error);
  });
}
export async function deleteDraft(id: string) {
  const db = await open();
  return new Promise<void>((resolve, reject) => {
    const tx = db.transaction('drafts', 'readwrite'); tx.objectStore('drafts').delete(id);
    tx.oncomplete = () => resolve(); tx.onerror = () => reject(tx.error);
  });
}
