import {createClient} from 'npm:@supabase/supabase-js@2.89.0';
import {ApiError,validId,readDeviceToken,requireMember,validateMessage,allowedOrigin,digest,randomToken} from './security.js';
const db=createClient(Deno.env.get('SUPABASE_URL'),Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'),{auth:{persistSession:false,autoRefreshToken:false}});
const table=name=>db.from('dm_'+name);
const profileColumns='id,user_number,username,display_name,theme,last_seen';
const checked=({data,error})=>{if(error)throw new ApiError(error.message);return data;};
const profile=async id=>checked(await table('devices').select(profileColumns).eq('id',id).single());
async function actor(req){const token=readDeviceToken(req.headers.get('authorization'));const hash=await digest(token);const s=checked(await table('sessions').select('user_id,expires_at').eq('token_hash',hash).maybeSingle());if(!s||new Date(s.expires_at)<new Date())throw new ApiError('Bu cihazın bağlantısı geçersiz veya süresi dolmuş.',401);return s.user_id;}
async function members(chat,me){validId(chat);const rows=checked(await table('members').select('*').eq('chat_id',chat));requireMember(rows,me);return rows;}
async function canSend(chat,me){const rows=await members(chat,me);const c=checked(await table('chats').select('is_group').eq('id',chat).single());if(!c.is_group){const other=rows.find(r=>r.user_id!==me)?.user_id;if(other){const b=checked(await table('blocks').select('owner_id,blocked_id').or(`and(owner_id.eq.${me},blocked_id.eq.${other}),and(owner_id.eq.${other},blocked_id.eq.${me})`).limit(1));if(b.length)throw new ApiError('Bu kişiyle mesajlaşma engellendi.',403);}}}
async function allRows(makeQuery){const result=[];for(let from=0;;from+=500){const batch=checked(await makeQuery().range(from,from+499));result.push(...batch);if(batch.length<500)return result;}}
async function byIds(name,columns,key,ids){const rows=[];for(let i=0;i<ids.length;i+=100){const chunk=ids.slice(i,i+100);rows.push(...await allRows(()=>table(name).select(columns).in(key,chunk).order(key)));}return rows;}
async function state(me,selected,limit){const mine=await allRows(()=>table('members').select('chat_id').eq('user_id',me).order('chat_id'));const ids=mine.map(r=>r.chat_id);if(selected&&!ids.includes(validId(selected)))throw new ApiError('Bu sohbete erişim yok.',403);
 const [chats,contacts,blocks]=await Promise.all([byIds('chats','*','id',ids),allRows(()=>table('contacts').select('*').eq('owner_id',me).order('contact_id')),allRows(()=>table('blocks').select('*').eq('owner_id',me).order('blocked_id'))]);
 const ms=await byIds('members','*','chat_id',ids);
 const receipts=await byIds('receipts','*','chat_id',ids);
 const users=[...new Set([me,...ms.map(m=>m.user_id),...contacts.map(c=>c.contact_id),...blocks.map(b=>b.blocked_id)])];
 const profiles=await byIds('devices',profileColumns,'id',users);
 await Promise.all(chats.map(async c=>{const [last,inc]=await Promise.all([table('messages').select('*').eq('chat_id',c.id).order('created_at',{ascending:false}).limit(1),table('messages').select('created_at').eq('chat_id',c.id).neq('sender',me).order('created_at',{ascending:false}).limit(1)]);c.latest=checked(last)[0]||null;c.incoming=checked(inc)[0]?.created_at||null;}));
 chats.sort((a,b)=>new Date(b.latest?.created_at||b.created_at)-new Date(a.latest?.created_at||a.created_at));
 const messages=selected?checked(await table('messages').select('*').eq('chat_id',selected).order('created_at',{ascending:false}).limit(Math.min(2000,Math.max(1,Number(limit)||200)))).reverse():[];
 return {chats,contacts,blocks,members:ms,receipts,profiles,messages};
}
const types={'image/jpeg':'jpg','image/png':'png','image/webp':'webp','image/gif':'gif','audio/webm':'webm','audio/ogg':'ogg','audio/mp4':'m4a','audio/mpeg':'mp3'};
async function upload(req,me){if(Number(req.headers.get('content-length')||0)>11*1024*1024)throw new ApiError('Dosya en fazla 10 MB olabilir.');const form=await req.formData();const chat=validId(form.get('chat'));const file=form.get('file');await canSend(chat,me);if(!(file instanceof File)||!file.size||file.size>10*1024*1024||!types[file.type])throw new ApiError('En fazla 10 MB boyutunda fotoğraf veya ses dosyası seç.');const kind=file.type.startsWith('image/')?'image':'audio';const path=`${chat}/${me}/${crypto.randomUUID()}.${types[file.type]}`;checked(await db.storage.from('device-messenger-media').upload(path,file,{contentType:file.type,upsert:false}));
 try{return checked(await db.rpc('dm_post',{p_actor:me,p_chat:chat,p_kind:kind,p_body:path}));}catch(error){await db.storage.from('device-messenger-media').remove([path]);throw error;}}
Deno.serve(async req=>{const origin=req.headers.get('origin');const headers={'Content-Type':'application/json','Cache-Control':'no-store','Vary':'Origin','Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'authorization, content-type, apikey, x-client-info',...(origin&&allowedOrigin(origin)?{'Access-Control-Allow-Origin':origin}:{})};const respond=(data,status=200)=>new Response(JSON.stringify(data),{status,headers});
 try{
 if(origin&&!allowedOrigin(origin))throw new ApiError('Bu kaynağa izin verilmiyor.',403);
 if(req.method==='OPTIONS')return new Response(null,{status:204,headers});
 if(req.method!=='POST')throw new ApiError('POST isteği gerekli.',405);
 const isUpload=new URL(req.url).pathname.endsWith('/upload');
 if(!isUpload&&Number(req.headers.get('content-length')||0)>20000)throw new ApiError('İstek çok büyük.');
 const body=isUpload?null:await req.json().catch(()=>{throw new ApiError('Geçersiz istek.');});
 if(body?.action==='bootstrap'){
  const token=randomToken();const ip=await digest(req.headers.get('x-forwarded-for')?.split(',')[0]||'unknown');
  const p=checked(await db.rpc('dm_bootstrap',{p_hash:await digest(token),p_ip:ip}));return respond({profile:p,token});
 }
 const me=await actor(req);
 if(isUpload)return respond(await upload(req,me));
 const a=body.action;
 if(a==='me')return respond(await profile(me));
 if(a==='state'){checked(await table('devices').update({last_seen:new Date().toISOString()}).eq('id',me));return respond(await state(me,body.selected||null,body.limit));}
 if(a==='profile'){const values={};if(body.values?.display_name!==undefined){const n=body.values.display_name;if(typeof n!=='string'||!n.trim()||n.trim().length>40)throw new ApiError('Ad 1–40 karakter olmalı.');values.display_name=n.trim();}if(body.values?.theme!==undefined){if(!['gece','sade','mor','sicak'].includes(body.values.theme))throw new ApiError('Geçersiz tema.');values.theme=body.values.theme;}values.last_seen=new Date().toISOString();return respond(checked(await table('devices').update(values).eq('id',me).select(profileColumns).single()));}
 if(a==='find'){const q=String(body.query||'').trim();if(!/^\d{6,15}$/.test(q))throw new ApiError('Kullanıcı numarasını yaz.');return respond(checked(await table('devices').select(profileColumns).eq('user_number',q).maybeSingle()));}
 if(a==='contact'){const id=validId(body.id);if(id===me)throw new ApiError('Bu senin numaran.');await profile(id);checked(await table('contacts').upsert({owner_id:me,contact_id:id},{ignoreDuplicates:true}));return respond({ok:true});}
 if(a==='block'){const id=validId(body.id);if(id===me)throw new ApiError('Kendini engelleyemezsin.');await profile(id);if(body.blocked)checked(await table('blocks').upsert({owner_id:me,blocked_id:id},{ignoreDuplicates:true}));else checked(await table('blocks').delete().eq('owner_id',me).eq('blocked_id',id));return respond({ok:true});}
 if(a==='chat'){if(!Array.isArray(body.users)||!body.users.length||body.users.length>29)throw new ApiError('1–29 kişi seç.');body.users.forEach(validId);if(body.title!==null&&body.title!==undefined&&(typeof body.title!=='string'||!body.title.trim()||body.title.trim().length>60))throw new ApiError('Grup adı 1–60 karakter olmalı.');return respond(checked(await db.rpc('dm_create_chat',{p_actor:me,p_users:body.users,p_title:body.title??null})));}
 if(a==='send'){const chat=validId(body.chat);return respond(checked(await db.rpc('dm_post',{p_actor:me,p_chat:chat,p_kind:'text',p_body:validateMessage(body.text)})));}
 if(a==='mark'){const chat=validId(body.chat);if(typeof body.through!=='string'||!Number.isFinite(Date.parse(body.through)))throw new ApiError('Geçersiz mesaj zamanı.');checked(await db.rpc('dm_mark',{p_actor:me,p_chat:chat,p_read:body.read===true,p_through:body.through}));return respond({ok:true});}
 if(a==='media'){if(typeof body.path!=='string'||body.path.length>250)throw new ApiError('Geçersiz dosya.');const chat=validId(body.path.split('/')[0]);await members(chat,me);const m=checked(await table('messages').select('id').eq('chat_id',chat).eq('body',body.path).in('kind',['image','audio']).limit(1));if(!m.length)throw new ApiError('Dosya bulunamadı.',404);return respond(checked(await db.storage.from('device-messenger-media').createSignedUrl(body.path,3600)));}
 throw new ApiError('İşlem bulunamadı.',404);
 }catch(error){if(error instanceof ApiError)return respond({error:error.message},error.status);console.error('messenger request failed',error?.name);return respond({error:'İşlem tamamlanamadı. Tekrar dene.'},500);}
});
