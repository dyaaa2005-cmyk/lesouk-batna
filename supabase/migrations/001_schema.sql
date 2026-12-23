create table public.board(user_id uuid primary key references auth.users on delete cascade);
alter table public.board enable row level security;
revoke all on public.board from public,anon,authenticated;
create function public.is_board() returns boolean language sql stable security definer set search_path='' as $$
select exists(select 1 from public.board where user_id=auth.uid())
$$;
create table public.entries(
 id uuid primary key default gen_random_uuid(),
 kind text not null check(kind in ('committee','site','event','person')),
 slug text not null check(slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
 unique(kind,slug),
 published boolean not null default false,
 featured boolean not null default false,
 committee text check(committee in ('scome','scoph','scora','scorp')),
 team text check(team in ('board','officer','member')),
 start_date date, end_date date check(end_date>=start_date),
 sort_order integer not null default 0,
 data jsonb not null check(jsonb_typeof(data)='object' and coalesce(length(trim(data->>'title')),0)>0),
 check(kind!='committee' or (published and slug in ('scome','scoph','scora','scorp'))),
 check(kind!='site' or (published and slug='association')),
 check(kind!='event' or (start_date is not null and committee is not null)),
 check(kind!='person' or (team is not null and (team='board' or committee is not null)))
);
create index events_index on public.entries(kind,committee,start_date desc);
alter table public.entries enable row level security;
revoke all on public.entries from anon,authenticated;
grant select on public.entries to anon,authenticated;
grant insert,delete,update(slug,published,featured,committee,team,start_date,end_date,sort_order,data) on public.entries to authenticated;
create policy visible on public.entries for select using(published or public.is_board());
create policy add_entry on public.entries for insert to authenticated with check(public.is_board() and kind in ('event','person'));
create policy edit_entry on public.entries for update to authenticated using(public.is_board()) with check(public.is_board());
create policy remove_entry on public.entries for delete to authenticated using(public.is_board() and kind in ('event','person'));
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('lesouk','lesouk',false,8388608,array['image/webp','image/png','image/jpeg']);
create policy board_media on storage.objects for all to authenticated using(bucket_id='lesouk' and public.is_board()) with check(bucket_id='lesouk' and public.is_board());
create policy published_media on storage.objects for select using(bucket_id='lesouk' and exists(select 1 from public.entries e where published and (storage.objects.name in (data->>'cover',data->>'logo',data->>'partner') or data->'photos' @> jsonb_build_array(jsonb_build_object('file',storage.objects.name)))));
