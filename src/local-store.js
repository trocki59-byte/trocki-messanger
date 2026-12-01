import {validateText,THEMES} from './domain.js';
export function createLocalStore(storage){
 const key='trocki-local-v1';
 const read=()=>{try{const raw=storage.getItem(key);return raw?JSON.parse(raw):null;}catch{throw new Error('Tarayıcı depolamasına erişilemiyor. Site için depolamaya izin ver.');}};
 const write=value=>{try{storage.setItem(key,JSON.stringify(value));}catch{throw new Error('Tarayıcı depolaması dolu. Not kaydedilemedi.');}};
 function open(){let data=read();if(!data){const id=crypto.randomUUID(),chat=crypto.randomUUID();data={profile:{id,display_name:'Sen',username:'',user_number:null,theme:'gece',last_seen:null},chats:[{id:chat,title:'Kendime notlar',is_notes:true,is_group:false,created_by:id,created_at:new Date().toISOString()}],messages:[]};write(data);}return data.profile;}
 function state(){open();const d=read();return {chats:d.chats.map(c=>({...c,latest:d.messages.filter(m=>m.chat_id===c.id).at(-1)||null})),members:d.chats.map(c=>({chat_id:c.id,user_id:d.profile.id})),contacts:[],blocks:[],profiles:[d.profile],receipts:[],messages:d.messages};}
 function saveProfile(id,values){const d=read();if(d.profile.id!==id)throw new Error('Profil bulunamadı.');if(values.display_name!==undefined){const name=values.display_name.trim();if(!name||name.length>40)throw new Error('Ad 1–40 karakter olmalı.');d.profile.display_name=name;}if(values.theme!==undefined){if(!THEMES.includes(values.theme))throw new Error('Tema bulunamadı.');d.profile.theme=values.theme;}write(d);return d.profile;}
 function send(chat,sender,kind,body){const d=read();if(!d.chats.some(c=>c.id===chat)||sender!==d.profile.id)throw new Error('Not alanı bulunamadı.');const message={id:crypto.randomUUID(),chat_id:chat,sender,kind,body:kind==='text'?validateText(body):body,created_at:new Date().toISOString()};d.messages.push(message);write(d);return message;}
 return {open,state,saveProfile,send};
}
