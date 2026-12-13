-- Proof of work: closed simulation tickets (query + memo), and an opt-in public profile.
create table public.proofs (
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  sim        text not null check (sim ~ '^[a-z0-9-]{1,60}$'),
  ticket     text not null check (ticket ~ '^[a-z0-9-]{1,80}$'),
  query      text not null check (length(query) <= 8000),
  memo       text not null check (length(memo) <= 8000),
  updated_at timestamptz not null default now(),
  primary key (user_id, sim, ticket)
);

create table public.profiles (
  user_id      uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  slug         text not null unique check (slug ~ '^[a-z0-9-]{3,40}$'),
  display_name text not null check (length(display_name) between 1 and 80),
  headline     text check (length(headline) <= 160),
  published    boolean not null default false
);

-- Owners only. Nobody else can read these tables directly.
alter table public.proofs enable row level security;
alter table public.profiles enable row level security;

create policy "own proofs: read"   on public.proofs for select to authenticated using ((select auth.uid()) = user_id);
create policy "own proofs: add"    on public.proofs for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "own proofs: change" on public.proofs for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own proofs: remove" on public.proofs for delete to authenticated using ((select auth.uid()) = user_id);

create policy "own profile: read"   on public.profiles for select to authenticated using ((select auth.uid()) = user_id);
create policy "own profile: add"    on public.profiles for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "own profile: change" on public.profiles for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own profile: remove" on public.profiles for delete to authenticated using ((select auth.uid()) = user_id);

-- The public page: only published profiles, only display fields (no user id, no email).
create function public.public_proof(p_slug text) returns json
  language sql stable security definer set search_path = ''
  as $$
    select json_build_object(
      'name', p.display_name,
      'headline', p.headline,
      'entries', coalesce((
        select json_agg(json_build_object('sim', x.sim, 'ticket', x.ticket, 'query', x.query, 'memo', x.memo, 'updated_at', x.updated_at)
                        order by x.sim, x.ticket)
        from public.proofs x where x.user_id = p.user_id), '[]'::json))
    from public.profiles p
    where p.slug = p_slug and p.published
  $$;
revoke execute on function public.public_proof(text) from public;
grant execute on function public.public_proof(text) to anon, authenticated;
