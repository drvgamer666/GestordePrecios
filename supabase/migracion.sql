-- Para quien ya tiene las tablas de una versión anterior: ejecútalo en Supabase > SQL Editor
alter table expenses add column if not exists method text;
alter table expenses add column if not exists note text;
alter table charges add column if not exists category text not null default 'Otros';
alter table charges add column if not exists method text;
alter table charges add column if not exists note text;
alter table debts add column if not exists rate numeric not null default 0;
alter table debts add column if not exists kind text not null default 'otro';
alter table debts add column if not exists due_day int;
alter table debts add column if not exists n_total int;
alter table debts add column if not exists n_left int;
alter table debts add column if not exists paid_month text;

alter table charges add column if not exists start_month text;
alter table charges add column if not exists end_month text;

create table if not exists incomes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null,
  amount numeric not null check (amount > 0),
  date date not null,
  created_at timestamptz default now()
);
alter table incomes add column if not exists recurring boolean not null default false;
alter table incomes add column if not exists end_month text;

create table if not exists budgets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  category text not null,
  amount numeric not null check (amount > 0),
  created_at timestamptz default now()
);
create table if not exists goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null,
  target numeric not null check (target > 0),
  saved numeric not null default 0,
  deadline date,
  created_at timestamptz default now()
);
create table if not exists debt_payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  debt_id uuid not null references debts on delete cascade,
  month text not null,
  amount numeric not null default 0,
  created_at timestamptz default now()
);

create table if not exists profiles (
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  full_name text, phone text, city text, contact_email text
);
do $$
declare t text;
begin
  foreach t in array array['incomes','profiles','budgets','goals','debt_payments'] loop
    execute format('alter table %I enable row level security', t);
    execute format('drop policy if exists "own rows" on %I', t);
    execute format('create policy "own rows" on %I for all using (user_id = auth.uid()) with check (user_id = auth.uid())', t);
  end loop;
end $$;

grant select, insert, update, delete on public.settings, public.expenses, public.charges,
  public.incomes, public.debts, public.profiles to authenticated;

grant select, insert, update, delete on public.budgets, public.goals, public.debt_payments to authenticated;
