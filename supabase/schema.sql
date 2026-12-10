-- Ejecuta esto en Supabase > SQL Editor
-- (Si ya tenías las tablas de una versión anterior, ejecuta mejor supabase/migracion.sql)
create table settings (
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  salary numeric not null default 0
);
create table expenses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  description text not null,
  amount numeric not null check (amount > 0),
  category text not null,
  date date not null,
  method text,
  note text,
  created_at timestamptz default now()
);
create table charges (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null,
  amount numeric not null check (amount > 0),
  day int not null check (day between 1 and 31),
  category text not null default 'Otros',
  method text,
  note text,
  start_month text,
  end_month text,
  created_at timestamptz default now()
);
create table incomes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null,
  amount numeric not null check (amount > 0),
  date date not null,
  recurring boolean not null default false,
  end_month text,
  created_at timestamptz default now()
);
create table debts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null,
  total numeric not null check (total > 0),
  monthly numeric not null default 0,
  rate numeric not null default 0,
  kind text not null default 'otro',
  due_day int,
  n_total int,
  n_left int,
  paid_month text,
  paid numeric not null default 0,
  created_at timestamptz default now()
);

create table budgets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  category text not null,
  amount numeric not null check (amount > 0),
  created_at timestamptz default now()
);
create table goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null,
  target numeric not null check (target > 0),
  saved numeric not null default 0,
  deadline date,
  created_at timestamptz default now()
);
create table debt_payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  debt_id uuid not null references debts on delete cascade,
  month text not null,
  amount numeric not null default 0,
  created_at timestamptz default now()
);

create table profiles (
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  full_name text, phone text, city text, contact_email text
);

-- Cada usuario solo ve y modifica sus propios datos
do $$
declare t text;
begin
  foreach t in array array['settings','expenses','charges','debts','incomes','profiles','budgets','goals','debt_payments'] loop
    execute format('alter table %I enable row level security', t);
    execute format('create policy "own rows" on %I for all using (user_id = auth.uid()) with check (user_id = auth.uid())', t);
  end loop;
end $$;

-- Permisos para la Data API (los proyectos nuevos de Supabase ya no los dan solos).
-- Solo usuarios que iniciaron sesión; la seguridad por fila la ponen las políticas de arriba.
grant select, insert, update, delete on public.settings, public.expenses, public.charges,
  public.incomes, public.debts, public.profiles, public.budgets, public.goals, public.debt_payments to authenticated;
