-- For a NEW, empty Supabase project only. Do not run on the existing database.
-- Target requested by user: trocki-messenger (jcavmmyzrssgchloagii).
-- Anonymous Sign-Ins must also be enabled separately in Supabase Auth settings.
begin;
create table public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 username text not null unique check(username ~ '^[a-z0-9_]{3,24}$')
);
alter table public.profiles enable row level security;
revoke all on public.profiles from anon;
create policy profile_self on public.profiles for insert to authenticated
 with check ((select auth.uid())=id);
create policy profile_directory on public.profiles for select to authenticated using(true);
-- Additive schema; legacy messages are preserved.
create schema if not exists messenger_private;
revoke all on schema messenger_private from public;
grant usage on schema messenger_private to authenticated;
alter table public.profiles add column user_number bigint generated always as identity (start with 100001) unique;
alter table public.profiles add column display_name text not null default 'Misafir' check (char_length(display_name) between 1 and 40);
alter table public.profiles add column theme text not null default 'gece' check(theme in ('gece','sade','mor','sicak'));
alter table public.profiles add column last_seen timestamptz not null default now();
create table public.tm_chats(id uuid primary key default gen_random_uuid(),title text check(char_length(title) between 1 and 60),is_group boolean not null default false,direct_key text unique,created_by uuid not null references public.profiles(id),created_at timestamptz not null default now());
create table public.tm_members(chat_id uuid not null references public.tm_chats(id) on delete cascade,user_id uuid not null references public.profiles(id),primary key(chat_id,user_id));
create index tm_members_user on public.tm_members(user_id);
create table public.tm_contacts(owner_id uuid not null references public.profiles(id),contact_id uuid not null references public.profiles(id),created_at timestamptz not null default now(),primary key(owner_id,contact_id),check(owner_id<>contact_id));
create table public.tm_blocks(owner_id uuid not null references public.profiles(id),blocked_id uuid not null references public.profiles(id),primary key(owner_id,blocked_id),check(owner_id<>blocked_id));
create index tm_blocks_reverse on public.tm_blocks(blocked_id);
create table public.tm_messages(id uuid primary key default gen_random_uuid(),chat_id uuid not null references public.tm_chats(id) on delete cascade,sender uuid not null references public.profiles(id),kind text not null default 'text' check(kind in ('text','image','audio')),body text not null check(char_length(body) between 1 and 4000),created_at timestamptz not null default now());
create index tm_messages_chat_time on public.tm_messages(chat_id,created_at);
create table public.tm_receipts(chat_id uuid not null references public.tm_chats(id) on delete cascade,user_id uuid not null references public.profiles(id),delivered_at timestamptz,read_at timestamptz,primary key(chat_id,user_id));
create function messenger_private.member(p_chat uuid) returns boolean language sql stable security definer set search_path='' as $$select auth.uid() is not null and exists(select 1 from public.tm_members where chat_id=p_chat and user_id=auth.uid())$$;
create function messenger_private.can_send(p_chat uuid) returns boolean language sql stable security definer set search_path='' as $$select auth.uid() is not null and messenger_private.member(p_chat) and not exists(select 1 from public.tm_chats c join public.tm_members m on m.chat_id=c.id join public.tm_blocks b on (b.owner_id=auth.uid() and b.blocked_id=m.user_id) or (b.blocked_id=auth.uid() and b.owner_id=m.user_id) where c.id=p_chat and not c.is_group)$$;
revoke all on function messenger_private.member(uuid),messenger_private.can_send(uuid) from public,anon;
grant execute on function messenger_private.member(uuid),messenger_private.can_send(uuid) to authenticated;
alter table public.tm_chats enable row level security;
alter table public.tm_members enable row level security;
alter table public.tm_messages enable row level security;
alter table public.tm_contacts enable row level security;
alter table public.tm_blocks enable row level security;
alter table public.tm_receipts enable row level security;
create policy chat_read on public.tm_chats for select to authenticated using(messenger_private.member(id));
create policy members_read on public.tm_members for select to authenticated using(messenger_private.member(chat_id));
create policy messages_read on public.tm_messages for select to authenticated using(messenger_private.member(chat_id));
create policy messages_insert on public.tm_messages for insert to authenticated with check(sender=(select auth.uid()) and messenger_private.can_send(chat_id) and created_at between now()-interval '1 minute' and now()+interval '1 minute' and (kind='text' or body like chat_id::text||'/'||sender::text||'/%'));
create policy contacts_read on public.tm_contacts for select to authenticated using(owner_id=(select auth.uid()));
create policy contacts_insert on public.tm_contacts for insert to authenticated with check(owner_id=(select auth.uid()));
create policy contacts_delete on public.tm_contacts for delete to authenticated using(owner_id=(select auth.uid()));
create policy blocks_read on public.tm_blocks for select to authenticated using(owner_id=(select auth.uid()));
create policy blocks_insert on public.tm_blocks for insert to authenticated with check(owner_id=(select auth.uid()));
create policy blocks_delete on public.tm_blocks for delete to authenticated using(owner_id=(select auth.uid()));
create policy receipts_read on public.tm_receipts for select to authenticated using(messenger_private.member(chat_id));
create policy profile_update on public.profiles for update to authenticated using(id=(select auth.uid())) with check(id=(select auth.uid()));
-- Column grants prevent clients from changing their number, identity, or another profile.
grant select,insert on public.profiles to authenticated;
revoke update on public.profiles from authenticated;
grant update(display_name,theme,last_seen) on public.profiles to authenticated;
grant select on public.tm_chats,public.tm_members,public.tm_receipts to authenticated;
grant select,insert on public.tm_messages to authenticated;
grant select,insert,delete on public.tm_contacts,public.tm_blocks to authenticated;
-- Never grant default write privileges to future anonymous callers.
revoke all on public.tm_chats,public.tm_members,public.tm_messages,public.tm_receipts,public.tm_contacts,public.tm_blocks from anon;
revoke insert,update,delete on public.tm_chats,public.tm_members,public.tm_receipts from authenticated;
create function messenger_private.create_chat(p_users uuid[],p_title text default null) returns uuid language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid(); ids uuid[]; result uuid; k text;
begin
 if me is null then raise exception 'Authentication required'; end if;
 select array_agg(distinct v) into ids from unnest(p_users||array[me]) v;
 if cardinality(ids)<2 or cardinality(ids)>30 or exists(select 1 from unnest(ids) u where not exists(select 1 from public.profiles p where p.id=u)) then raise exception 'Select 1–29 existing contacts'; end if;
 if p_title is null then
  if cardinality(ids)<>2 then raise exception 'Direct chat needs two users'; end if;
  if exists(select 1 from public.tm_blocks where (owner_id=me and blocked_id=any(ids)) or (blocked_id=me and owner_id=any(ids))) then raise exception 'Bu kişiyle mesajlaşma engellendi.'; end if;
  select string_agg(v::text,':' order by v) into k from unnest(ids) v;
  insert into public.tm_chats(is_group,direct_key,created_by) values(false,k,me) on conflict(direct_key) do nothing returning id into result;
  if result is null then select id into result from public.tm_chats where direct_key=k; return result; end if;
 else
  if char_length(trim(p_title)) not between 1 and 60 then raise exception 'Group name needs 1–60 characters'; end if;
  insert into public.tm_chats(is_group,title,created_by) values(true,trim(p_title),me) returning id into result;
 end if;
 insert into public.tm_members(chat_id,user_id) select result,v from unnest(ids) v;
 return result;
end $$;
create function public.tm_create_chat(p_users uuid[],p_title text default null) returns uuid language sql security invoker set search_path='' as $$select messenger_private.create_chat(p_users,p_title)$$;
create function messenger_private.mark_chat(p_chat uuid,p_read boolean,p_through timestamptz) returns void language plpgsql security definer set search_path='' as $$
declare observed timestamptz;
begin
 if auth.uid() is null or not messenger_private.member(p_chat) then raise exception 'Not a member'; end if;
 select max(created_at) into observed from public.tm_messages where chat_id=p_chat and sender<>auth.uid() and created_at<=least(p_through,now());
 if observed is null then return; end if;
 insert into public.tm_receipts(chat_id,user_id,delivered_at,read_at) values(p_chat,auth.uid(),observed,case when p_read then observed else null end)
 on conflict(chat_id,user_id) do update set delivered_at=greatest(public.tm_receipts.delivered_at,observed),read_at=case when p_read then greatest(public.tm_receipts.read_at,observed) else public.tm_receipts.read_at end;
end $$;
create function public.tm_mark_chat(p_chat uuid,p_read boolean,p_through timestamptz) returns void language sql security invoker set search_path='' as $$select messenger_private.mark_chat(p_chat,p_read,p_through)$$;
revoke all on function messenger_private.create_chat(uuid[],text),messenger_private.mark_chat(uuid,boolean,timestamptz),public.tm_create_chat(uuid[],text),public.tm_mark_chat(uuid,boolean,timestamptz) from public,anon;
grant execute on function messenger_private.create_chat(uuid[],text),messenger_private.mark_chat(uuid,boolean,timestamptz),public.tm_create_chat(uuid[],text),public.tm_mark_chat(uuid,boolean,timestamptz) to authenticated;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('messenger-media','messenger-media',false,10485760,array['image/jpeg','image/png','image/webp','image/gif','audio/webm','audio/ogg','audio/mp4','audio/mpeg']);
create policy messenger_media_read on storage.objects for select to authenticated using(bucket_id='messenger-media' and messenger_private.member((storage.foldername(name))[1]::uuid));
create policy messenger_media_insert on storage.objects for insert to authenticated with check(bucket_id='messenger-media' and (storage.foldername(name))[2]=(select auth.uid())::text and messenger_private.can_send((storage.foldername(name))[1]::uuid));
create policy messenger_media_delete on storage.objects for delete to authenticated using(bucket_id='messenger-media' and (storage.foldername(name))[2]=(select auth.uid())::text);
-- Realtime subscriptions remain protected by each table's SELECT policy.
do $$declare t text; begin foreach t in array array['tm_messages','tm_chats','tm_receipts'] loop if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename=t) then execute format('alter publication supabase_realtime add table public.%I',t); end if; end loop; end $$;

commit;
