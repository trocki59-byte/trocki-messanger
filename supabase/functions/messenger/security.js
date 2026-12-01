export class ApiError extends Error{constructor(message,status=400){super(message);this.status=status;}}
export function validId(id){if(typeof id!=='string'||!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(id))throw new ApiError('Geçersiz kimlik.');return id;}
export function readDeviceToken(header){const token=header?.match(/^Bearer ([a-f0-9]{64})$/i)?.[1];if(!token)throw new ApiError('Cihaz bağlantısı bulunamadı. Sayfayı yenile.',401);return token;}
export function requireMember(members,id){if(!members.some(m=>m.user_id===id))throw new ApiError('Bu sohbete erişim yok.',403);}
export function validateMessage(text){if(typeof text!=='string'||!text.trim()||text.trim().length>4000)throw new ApiError('Mesaj 1–4000 karakter olmalı.');return text.trim();}
export function allowedOrigin(origin){return ['https://trocki-messanger.trocki59.chatgpt.site','https://trocki59-byte.github.io'].includes(origin);}
export async function digest(value){const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value));return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');}
export function randomToken(){return Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,'0')).join('');}
