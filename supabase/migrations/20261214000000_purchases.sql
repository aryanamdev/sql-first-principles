-- Purchases (Razorpay). Learners can read their own purchases; only the server (service role, in edge
-- functions) can create or update them, so nobody can grant themselves access from the browser.
create table public.purchases (
  id                  bigint generated always as identity primary key,
  user_id             uuid not null references auth.users (id) on delete cascade,
  product             text not null check (product ~ '^[a-z0-9-]{1,40}$'),
  amount_paise        integer not null check (amount_paise > 0),
  currency            text not null default 'INR',
  razorpay_order_id   text not null unique,
  razorpay_payment_id text unique,
  status              text not null default 'created' check (status in ('created', 'paid', 'refunded')),
  created_at          timestamptz not null default now(),
  paid_at             timestamptz
);
create index purchases_user_idx on public.purchases (user_id);

alter table public.purchases enable row level security;
create policy "own purchases: read" on public.purchases for select to authenticated using ((select auth.uid()) = user_id);
-- No insert/update/delete policies: writes happen only through the service role.
