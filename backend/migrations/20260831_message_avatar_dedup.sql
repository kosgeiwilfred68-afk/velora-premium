-- VE LORA: remove redundant profile-photo copies from Community messages.
--
-- Run only after the compatible application release is live. This keeps every
-- student profile photo untouched: message records only store the sender ID
-- and display name, and do not need a second copy of the same image.

update public.velora_server_state
set payload = jsonb_set(
  payload,
  '{messages}',
  coalesce((
    select jsonb_agg(item - 'avatar')
    from jsonb_array_elements(coalesce(payload->'messages','[]'::jsonb)) item
  ), '[]'::jsonb),
  true
)
where id = 'primary'
  and jsonb_array_length(coalesce(payload->'messages','[]'::jsonb)) > 0;

update public.velora_messages
set avatar = null
where avatar is not null;
