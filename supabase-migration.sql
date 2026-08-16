create table if not exists public.profiles (
  id         uuid primary key references auth.users on delete cascade,
  name       text,
  phone      text,
  city       text,
  role       text default 'user',
  created_at timestamptz default now()
);

alter table public.profiles enable row level security;

drop policy if exists "own profile" on public.profiles;

create policy "own profile"
  on public.profiles
  for all
  using (auth.uid() = id)
  with check (auth.uid() = id);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, name, phone, role)
  values (
    new.id,
    new.raw_user_meta_data ->> 'name',
    new.raw_user_meta_data ->> 'phone',
    'user'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
