import {validateText,validateFile} from './domain.js';
export const isLocal=false;
const endpoint='https://jcavmmyzrssgchloagii.supabase.co/functions/v1/messenger';
const storageKey='trocki-device-token-v1';
let token=null;
async function request(action,body={}){const response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json',...(token?{Authorization:`Bearer ${token}`}:{})},body:JSON.stringify({action,...body})});const data=await response.json().catch(()=>({error:'Sunucudan yanıt alınamadı.'}));if(!response.ok)throw new Error(data.error||'İşlem tamamlanamadı.');return data;}
let opening;
export function openWorkspace(){if(opening)return opening;const open=async()=>{token=localStorage.getItem(storageKey);if(token)return request('me');const data=await request('bootstrap');localStorage.setItem(storageKey,data.token);token=data.token;return data.profile;};opening=(navigator.locks?.request?navigator.locks.request('trocki-device-identity',open):open()).catch(error=>{opening=null;throw error;});return opening;}
export async function saveProfile(id,values){return request('profile',{values});}
export async function loadState(me,selected,limit=200){return request('state',{selected,limit});}
export async function findProfile(query){return request('find',{query});}
export async function addContact(me,id){return request('contact',{id});}
export async function createChat(users,title=null){return request('chat',{users,title});}
export async function setBlock(me,id,blocked){return request('block',{id,blocked});}
export async function sendText(chat,me,text){return request('send',{chat,text:validateText(text)});}
export async function markChat(chat,read,through){return request('mark',{chat,read,through});}
export async function sendMedia(chat,me,file){validateFile(file);const type=file.type.split(';')[0];const form=new FormData();form.append('chat',chat);form.append('file',new File([file],'media',{type}));const response=await fetch(endpoint+'/upload',{method:'POST',headers:{Authorization:`Bearer ${token}`},body:form});const data=await response.json();if(!response.ok)throw new Error(data.error||'Dosya gönderilemedi.');return data;}
const urls=new Map();
export async function mediaUrl(path){const item=urls.get(path);if(item&&item.expires>Date.now())return item.url;const {signedUrl}=await request('media',{path});urls.set(path,{url:signedUrl,expires:Date.now()+3000000});return signedUrl;}
export function watchChanges(callback){let stopped=false,timer;const tick=async()=>{if(stopped)return;try{await callback();}finally{if(!stopped)timer=setTimeout(tick,document.visibilityState==='visible'?4000:15000);}};timer=setTimeout(tick,4000);return ()=>{stopped=true;clearTimeout(timer);};}
