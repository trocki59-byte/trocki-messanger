begin;
create table public.dm_devices(id uuid primary key default gen_random_uuid(),user_number bigint generated always as identity(start with 200001) unique,username text unique,display_name text not null default 'Yeni kişi' check(char_length(display_name) between 1 and 40),theme text not null default 'gece' check(theme in('gece','sade','mor','sicak')),last_seen timestamptz not null default now());
create table public.dm_sessions(token_hash text primary key check(length(token_hash)=64),user_id uuid not null references public.dm_devices(id) on delete cascade,ip_hash text not null,created_at timestamptz not null default now(),expires_at timestamptz not null default now()+interval '365 days');
create index dm_sessions_ip on public.dm_sessions(ip_hash,created_at);
create index dm_sessions_user on public.dm_sessions(user_id);
create table public.dm_chats(id uuid primary key default gen_random_uuid(),title text check(char_length(title) between 1 and 60),is_group boolean not null default false,direct_key text unique,created_by uuid not null references public.dm_devices(id),created_at timestamptz not null default now());
create table public.dm_members(chat_id uuid not null references public.dm_chats(id) on delete cascade,user_id uuid not null references public.dm_devices(id),primary key(chat_id,user_id));
create index dm_members_user on public.dm_members(user_id);
create table public.dm_contacts(owner_id uuid not null references public.dm_devices(id),contact_id uuid not null references public.dm_devices(id),primary key(owner_id,contact_id),check(owner_id<>contact_id));
create table public.dm_blocks(owner_id uuid not null references public.dm_devices(id),blocked_id uuid not null references public.dm_devices(id),primary key(owner_id,blocked_id),check(owner_id<>blocked_id));
create index dm_blocks_reverse on public.dm_blocks(blocked_id);
create table public.dm_messages(id uuid primary key default gen_random_uuid(),chat_id uuid not null references public.dm_chats(id) on delete cascade,sender uuid not null references public.dm_devices(id),kind text not null check(kind in('text','image','audio')),body text not null check(char_length(body) between 1 and 4000),created_at timestamptz not null default now());
create index dm_messages_chat_time on public.dm_messages(chat_id,created_at);
create table public.dm_receipts(chat_id uuid not null references public.dm_chats(id) on delete cascade,user_id uuid not null references public.dm_devices(id),delivered_at timestamptz,read_at timestamptz,primary key(chat_id,user_id));
-- Only the Edge Function's server identity may access these tables.
do $$declare t text;begin foreach t in array array['dm_devices','dm_sessions','dm_chats','dm_members','dm_contacts','dm_blocks','dm_messages','dm_receipts'] loop execute format('alter table public.%I enable row level security',t);execute format('revoke all on public.%I from public,anon,authenticated',t);execute format('grant all on public.%I to service_role',t);end loop;end$$;
grant usage,select on sequence public.dm_devices_user_number_seq to service_role;
create function public.dm_bootstrap(p_hash text,p_ip text) returns jsonb language plpgsql security invoker set search_path='' as $$
declare p public.dm_devices;
begin
 perform pg_advisory_xact_lock(hashtext(p_ip));
 if (select count(*) from public.dm_sessions where ip_hash=p_ip and created_at>now()-interval '1 hour')>=20 then raise exception 'Çok fazla cihaz açıldı. Bir süre sonra tekrar dene.';end if;
 insert into public.dm_devices default values returning * into p;
 update public.dm_devices set username='m_'||replace(p.id::text,'-','') where id=p.id returning * into p;
 insert into public.dm_sessions(token_hash,user_id,ip_hash) values(p_hash,p.id,p_ip);
 return to_jsonb(p);
end $$;
create function public.dm_create_chat(p_actor uuid,p_users uuid[],p_title text default null) returns uuid language plpgsql security invoker set search_path='' as $$
declare ids uuid[];result uuid;k text;
begin
 if not exists(select 1 from public.dm_devices where id=p_actor) then raise exception 'Cihaz bulunamadı.';end if;
 select array_agg(distinct v) into ids from unnest(p_users||array[p_actor]) v;
 if cardinality(ids)<2 or cardinality(ids)>30 or exists(select 1 from unnest(ids) u where not exists(select 1 from public.dm_devices where id=u)) then raise exception '1–29 kişi seç.';end if;
 if p_title is null then
  if cardinality(ids)<>2 then raise exception 'İki kişi gerekli.';end if;
  if exists(select 1 from public.dm_blocks where (owner_id=p_actor and blocked_id=any(ids)) or (blocked_id=p_actor and owner_id=any(ids))) then raise exception 'Bu kişiyle mesajlaşma engellendi.';end if;
  select string_agg(v::text,':' order by v) into k from unnest(ids) v;
  insert into public.dm_chats(is_group,direct_key,created_by) values(false,k,p_actor) on conflict(direct_key) do nothing returning id into result;
  if result is null then select id into result from public.dm_chats where direct_key=k;return result;end if;
 else
  insert into public.dm_chats(is_group,title,created_by) values(true,trim(p_title),p_actor) returning id into result;
 end if;
 insert into public.dm_members(chat_id,user_id) select result,v from unnest(ids) v;
 return result;
end $$;
create function public.dm_post(p_actor uuid,p_chat uuid,p_kind text,p_body text) returns jsonb language plpgsql security invoker set search_path='' as $$
declare result public.dm_messages;
begin
 perform pg_advisory_xact_lock(hashtextextended(p_actor::text,1));
 if not exists(select 1 from public.dm_members where chat_id=p_chat and user_id=p_actor) then raise exception 'Sohbete erişim yok.';end if;
 if exists(select 1 from public.dm_chats c join public.dm_members m on m.chat_id=c.id join public.dm_blocks b on (b.owner_id=p_actor and b.blocked_id=m.user_id) or (b.blocked_id=p_actor and b.owner_id=m.user_id) where c.id=p_chat and not c.is_group) then raise exception 'Bu kişiyle mesajlaşma engellendi.';end if;
 if (select count(*) from public.dm_messages where sender=p_actor and created_at>now()-interval '1 minute')>=60 then raise exception 'Çok hızlı mesaj gönderiyorsun.';end if;
 if p_kind<>'text' and p_body not like p_chat::text||'/'||p_actor::text||'/%' then raise exception 'Geçersiz dosya yolu.';end if;
 insert into public.dm_messages(chat_id,sender,kind,body) values(p_chat,p_actor,p_kind,p_body) returning * into result;
 return to_jsonb(result);
end $$;
create function public.dm_mark(p_actor uuid,p_chat uuid,p_read boolean,p_through timestamptz) returns void language plpgsql security invoker set search_path='' as $$
declare observed timestamptz;
begin
 if not exists(select 1 from public.dm_members where chat_id=p_chat and user_id=p_actor) then raise exception 'Sohbete erişim yok.';end if;
 select max(created_at) into observed from public.dm_messages where chat_id=p_chat and sender<>p_actor and created_at<=least(p_through,now());
 if observed is null then return;end if;
 insert into public.dm_receipts(chat_id,user_id,delivered_at,read_at) values(p_chat,p_actor,observed,case when p_read then observed else null end)
 on conflict(chat_id,user_id) do update set delivered_at=greatest(public.dm_receipts.delivered_at,observed),read_at=case when p_read then greatest(public.dm_receipts.read_at,observed) else public.dm_receipts.read_at end;
end $$;
revoke all on function public.dm_bootstrap(text,text),public.dm_create_chat(uuid,uuid[],text),public.dm_post(uuid,uuid,text,text),public.dm_mark(uuid,uuid,boolean,timestamptz) from public,anon,authenticated;
grant execute on function public.dm_bootstrap(text,text),public.dm_create_chat(uuid,uuid[],text),public.dm_post(uuid,uuid,text,text),public.dm_mark(uuid,uuid,boolean,timestamptz) to service_role;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('device-messenger-media','device-messenger-media',false,10485760,array['image/jpeg','image/png','image/webp','image/gif','audio/webm','audio/ogg','audio/mp4','audio/mpeg']);
commit;
