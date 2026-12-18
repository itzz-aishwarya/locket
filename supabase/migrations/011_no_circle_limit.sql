-- Decision 104: the circle has no size limit any more (it held 6, decision 4). Anyone with the invite link can join.
create or replace function public.join_circle(p_code text, p_name text, p_look jsonb) returns uuid
language plpgsql security definer set search_path = public as $$
declare cid uuid;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  select id into cid from public.circles where invite_code = p_code;
  if cid is null then raise exception 'invite not found'; end if;
  if exists (select 1 from public.members where user_id = auth.uid()) then return public.my_circle(); end if;
  insert into public.members (user_id, circle_id, name, look) values (auth.uid(), cid, p_name, p_look);
  return cid;
end $$;

grant execute on function public.join_circle(text, text, jsonb) to authenticated;
