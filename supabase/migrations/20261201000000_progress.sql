-- Progress sync for signed-in learners. Each row = one completed exercise ("<lesson-id>#<exercise index>").
create table public.progress (
  user_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  exercise     text not null check (length(exercise) between 1 and 200),
  completed_at timestamptz not null default now(),
  primary key (user_id, exercise)
);

-- Row-level security: every learner can only see and change their own rows.
alter table public.progress enable row level security;

create policy "read own progress" on public.progress
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "add own progress" on public.progress
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "remove own progress" on public.progress
  for delete to authenticated using ((select auth.uid()) = user_id);

-- "Delete my account" from the app: removes the auth user; progress goes with it (on delete cascade).
create function public.delete_my_account() returns void
  language sql security definer set search_path = ''
  as $$ delete from auth.users where id = auth.uid(); $$;
revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
