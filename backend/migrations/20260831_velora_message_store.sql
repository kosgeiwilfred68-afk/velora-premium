-- VE LORA: dedicated Community message storage
--
-- Apply this once in the Supabase SQL Editor while the live application is
-- still running normally. It only COPIES existing messages out of the current
-- server-state document; it does not modify or remove that document.

create table if not exists public.velora_messages (
  id text primary key,
  client_message_id text,
  conversation_key text not null,
  kind text not null check (kind in ('direct', 'group')),
  chat_id text,
  participants text[] not null default '{}'::text[],
  user_id text not null,
  author text not null default '',
  avatar text,
  text text not null default '',
  image_path text,
  reply_to text,
  read_by text[] not null default '{}'::text[],
  created_at timestamptz not null default now(),
  edited_at timestamptz,
  deleted_at timestamptz,
  deleted_by text,
  constraint velora_messages_payload_check check (char_length(text) <= 2000)
);

create index if not exists velora_messages_conversation_created_idx
  on public.velora_messages (conversation_key, created_at);
create index if not exists velora_messages_group_created_idx
  on public.velora_messages (chat_id, created_at)
  where chat_id is not null;
create index if not exists velora_messages_participants_idx
  on public.velora_messages using gin (participants);
create index if not exists velora_messages_author_created_idx
  on public.velora_messages (user_id, created_at desc);
create unique index if not exists velora_messages_client_delivery_idx
  on public.velora_messages (user_id, client_message_id)
  where client_message_id is not null;

-- Copy all existing stored messages exactly once. Re-running this statement is
-- safe because message IDs are preserved and conflicts are ignored.
insert into public.velora_messages (
  id, client_message_id, conversation_key, kind, chat_id, participants,
  user_id, author, avatar, text, image_path, reply_to, read_by,
  created_at, edited_at, deleted_at, deleted_by
)
select
  item->>'id',
  nullif(item->>'clientMessageId', ''),
  case
    when item->>'kind' = 'direct' then
      'direct:' || array_to_string(
        array(select value from jsonb_array_elements_text(coalesce(item->'participants','[]'::jsonb)) value order by value),
        ':'
      )
    else 'group:' || coalesce(item->>'chatId', '')
  end,
  case when item->>'kind' = 'direct' then 'direct' else 'group' end,
  nullif(item->>'chatId', ''),
  array(select value from jsonb_array_elements_text(coalesce(item->'participants','[]'::jsonb)) value),
  item->>'userId',
  coalesce(item->>'author', ''),
  nullif(item->>'avatar', ''),
  coalesce(item->>'text', ''),
  nullif(coalesce(item->>'imagePath', item->>'imageUrl'), ''),
  nullif(item->>'replyTo', ''),
  array(select value from jsonb_array_elements_text(coalesce(item->'readBy','[]'::jsonb)) value),
  coalesce(nullif(item->>'createdAt','')::timestamptz, now()),
  nullif(item->>'editedAt','')::timestamptz,
  nullif(item->>'deletedAt','')::timestamptz,
  nullif(item->>'deletedBy','')
from public.velora_server_state state
cross join lateral jsonb_array_elements(coalesce(state.payload->'messages','[]'::jsonb)) item
where state.id = 'primary' and coalesce(item->>'id','') <> ''
on conflict (id) do nothing;

-- The application has already checked that the caller can access the selected
-- conversation. These functions are not exposed to browser roles; only the
-- server-side Supabase key can call them.
create or replace function public.velora_mark_message_thread_read(
  p_kind text,
  p_peer_id text,
  p_user_id text
)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  changed integer;
begin
  update public.velora_messages
  set read_by = case
    when p_user_id = any(read_by) then read_by
    else array_append(read_by, p_user_id)
  end
  where conversation_key = case
    when p_kind = 'direct' then
      'direct:' || least(p_user_id, p_peer_id) || ':' || greatest(p_user_id, p_peer_id)
    else 'group:' || p_peer_id
  end
  and user_id <> p_user_id
  and not (p_user_id = any(read_by));
  get diagnostics changed = row_count;
  return changed;
end;
$$;

create or replace function public.velora_purge_user_messages(p_user_id text)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  removed integer;
begin
  delete from public.velora_messages
  where user_id = p_user_id or (kind = 'direct' and p_user_id = any(participants));
  get diagnostics removed = row_count;
  return removed;
end;
$$;

alter table public.velora_messages enable row level security;
revoke all on public.velora_messages from anon, authenticated;
revoke all on function public.velora_mark_message_thread_read(text, text, text) from public, anon, authenticated;
revoke all on function public.velora_purge_user_messages(text) from public, anon, authenticated;
grant all on public.velora_messages to service_role;
grant execute on function public.velora_mark_message_thread_read(text, text, text) to service_role;
grant execute on function public.velora_purge_user_messages(text) to service_role;
