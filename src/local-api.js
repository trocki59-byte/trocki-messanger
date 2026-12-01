import {createLocalStore} from './local-store.js';
import {validateFile} from './domain.js';
import {persistMediaRecord} from './local-media.js';
export const isLocal=true;
let store;
const workspace=()=>store||(store=createLocalStore(localStorage));
let mutation=Promise.resolve();
function exclusive(fn){if(navigator.locks?.request)return navigator.locks.request('trocki-workspace',fn);const next=mutation.then(fn,fn);mutation=next.catch(()=>{});return next;}
export async function openWorkspace(){return exclusive(()=>workspace().open());}
export async function saveProfile(id,values){return exclusive(()=>workspace().saveProfile(id,values));}
export async function loadState(me,selected,limit=200){const s=workspace().state();s.messages=selected?s.messages.filter(m=>m.chat_id===selected).slice(-limit):[];return s;}
export async function sendText(chat,me,text){return exclusive(()=>workspace().send(chat,me,'text',text));}
const unavailable=()=>{throw new Error('Bu sürüm yerel çalışıyor. Diğer kişilere mesaj ve grup sohbeti için sunucu bağlantısı gerekir.');};
export const findProfile=unavailable,addContact=unavailable,createChat=unavailable,setBlock=unavailable;
export async function markChat(){}
export function watchChanges(callback){const handler=event=>{if(event.key==='trocki-local-v1')callback();};window.addEventListener('storage',handler);return ()=>window.removeEventListener('storage',handler);}
function mediaDatabase(){return new Promise((resolve,reject)=>{const req=indexedDB.open('trocki-local-media',1);req.onupgradeneeded=()=>req.result.createObjectStore('files');req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(new Error('Medya depolaması açılamadı.'));});}
async function writeBlob(key,file){const db=await mediaDatabase();try{await new Promise((resolve,reject)=>{const t=db.transaction('files','readwrite');t.objectStore('files').put(file,key);t.oncomplete=resolve;t.onerror=()=>reject(new Error('Medya kaydedilemedi. Depolama dolu olabilir.'));t.onabort=()=>reject(new Error('Medya kaydı tamamlanamadı.'));});}finally{db.close();}}
async function removeBlob(key){const db=await mediaDatabase();try{await new Promise((resolve,reject)=>{const t=db.transaction('files','readwrite');t.objectStore('files').delete(key);t.oncomplete=resolve;t.onerror=()=>reject(t.error);t.onabort=()=>reject(t.error);});}finally{db.close();}}
export async function sendMedia(chat,me,file){const kind=validateFile(file);const key=crypto.randomUUID();return persistMediaRecord({write:writeBlob,remove:removeBlob,save:()=>exclusive(()=>workspace().send(chat,me,kind,key))},key,file);}
const urls=new Map();
export async function mediaUrl(key){if(urls.has(key))return urls.get(key);const db=await mediaDatabase();try{const blob=await new Promise((resolve,reject)=>{const r=db.transaction('files').objectStore('files').get(key);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(new Error('Medya okunamadı.'));});if(!blob)throw new Error('Bu cihazda medya bulunamadı.');const url=URL.createObjectURL(blob);urls.set(key,url);return url;}finally{db.close();}}
window.addEventListener('pagehide',event=>{if(event.persisted)return;for(const u of urls.values())URL.revokeObjectURL(u);urls.clear();});
