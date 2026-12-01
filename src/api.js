import {createClient} from '@supabase/supabase-js';
import {validateText,validateFile} from './domain.js';
export const supabase=createClient('https://jcavmmyzrssgchloagii.supabase.co','sb_publishable_xkUhG6wonmRt_yX7fatBIg_JaJpnD7F');
export const checked=({data,error})=>{if(error)throw error;return data;};
export async function startGuest(){
 const {session}=checked(await supabase.auth.getSession());
 const user=session?.user||checked(await supabase.auth.signInAnonymously()).user;
 let profile=checked(await supabase.from('profiles').select('*').eq('id',user.id).maybeSingle());
 if(!profile){const result=await supabase.from('profiles').insert({id:user.id,username:`m_${user.id.replaceAll('-','').slice(0,20)}`}).select().single();
 if(result.error?.code==='23505')profile=checked(await supabase.from('profiles').select('*').eq('id',user.id).single());else profile=checked(result);}
 return profile;
}
export async function saveProfile(id,values){return checked(await supabase.from('profiles').update(values).eq('id',id).select().single());}
export async function loadState(me,selected,limit=200){
 const [chatResult,contactResult,blockResult]=await Promise.all([supabase.from('tm_chats').select('*').order('created_at',{ascending:false}),supabase.from('tm_contacts').select('*').eq('owner_id',me),supabase.from('tm_blocks').select('*').eq('owner_id',me)]);
 const chats=checked(chatResult),contacts=checked(contactResult),blocks=checked(blockResult);
 const members=chats.length?checked(await supabase.from('tm_members').select('*').in('chat_id',chats.map(c=>c.id))):[];
 const receipts=chats.length?checked(await supabase.from('tm_receipts').select('*').in('chat_id',chats.map(c=>c.id))):[];
 const ids=[...new Set([me,...members.map(m=>m.user_id),...contacts.map(c=>c.contact_id),...blocks.map(b=>b.blocked_id)])];
 const profiles=checked(await supabase.from('profiles').select('*').in('id',ids));
 await Promise.all(chats.map(async c=>{const [latest,incoming]=await Promise.all([supabase.from('tm_messages').select('*').eq('chat_id',c.id).order('created_at',{ascending:false}).limit(1),supabase.from('tm_messages').select('created_at').eq('chat_id',c.id).neq('sender',me).order('created_at',{ascending:false}).limit(1)]);c.latest=checked(latest)[0]||null;c.incoming=checked(incoming)[0]?.created_at||null;}));
 chats.sort((a,b)=>new Date(b.latest?.created_at||b.created_at)-new Date(a.latest?.created_at||a.created_at));
 const messages=selected?checked(await supabase.from('tm_messages').select('*').eq('chat_id',selected).order('created_at',{ascending:false}).limit(limit)).reverse():[];
 return {chats,contacts,blocks,members,receipts,profiles,messages};
}
export async function findProfile(query){let q=supabase.from('profiles').select('*');q=/^\d+$/.test(query)?q.eq('user_number',query):q.eq('username',query.toLowerCase());return checked(await q.maybeSingle());}
export async function addContact(me,id){checked(await supabase.from('tm_contacts').upsert({owner_id:me,contact_id:id},{onConflict:'owner_id,contact_id',ignoreDuplicates:true}));}
export async function createChat(users,title=null){return checked(await supabase.rpc('tm_create_chat',{p_users:users,p_title:title}));}
export async function setBlock(me,id,blocked){if(blocked)checked(await supabase.from('tm_blocks').upsert({owner_id:me,blocked_id:id},{ignoreDuplicates:true}));else checked(await supabase.from('tm_blocks').delete().eq('owner_id',me).eq('blocked_id',id));}
export async function sendText(chat,me,text){return checked(await supabase.from('tm_messages').insert({chat_id:chat,sender:me,kind:'text',body:validateText(text)}).select().single());}
export async function sendMedia(chat,me,file){const kind=validateFile(file);const type=file.type.split(';')[0];const ext=({ 'image/jpeg':'jpg','image/png':'png','image/webp':'webp','image/gif':'gif','audio/webm':'webm','audio/ogg':'ogg','audio/mp4':'m4a','audio/mpeg':'mp3'})[type];const path=`${chat}/${me}/${crypto.randomUUID()}.${ext}`;
 checked(await supabase.storage.from('messenger-media').upload(path,file,{contentType:type,upsert:false}));
 const result=await supabase.from('tm_messages').insert({chat_id:chat,sender:me,kind,body:path}).select().single();
 if(result.error){await supabase.storage.from('messenger-media').remove([path]);throw result.error;}return result.data;
}
const mediaCache=new Map();
export async function mediaUrl(path){const cached=mediaCache.get(path);if(cached&&cached.expires>Date.now())return cached.url;const {signedUrl}=checked(await supabase.storage.from('messenger-media').createSignedUrl(path,3600));mediaCache.set(path,{url:signedUrl,expires:Date.now()+3000000});return signedUrl;}
export async function markChat(chat,read,through){checked(await supabase.rpc('tm_mark_chat',{p_chat:chat,p_read:read,p_through:through}));}
