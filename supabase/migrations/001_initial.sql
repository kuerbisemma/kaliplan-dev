-- Einkaufslisten
create table shopping_lists (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  status text not null default 'open' check (status in ('open', 'closed')),
  created_by uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Einträge auf den Listen
create table shopping_list_items (
  id uuid primary key default gen_random_uuid(),
  list_id uuid not null references shopping_lists(id) on delete cascade,
  name text not null,
  checked boolean not null default false,
  added_by uuid not null references auth.users(id) on delete cascade,
  position integer not null default 0,
  created_at timestamptz not null default now()
);

-- Nachrichten
create table messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references auth.users(id) on delete cascade,
  content text not null,
  created_at timestamptz not null default now(),
  read boolean not null default false
);

-- Row Level Security aktivieren
alter table shopping_lists enable row level security;
alter table shopping_list_items enable row level security;
alter table messages enable row level security;

-- RLS Policies: Nur authentifizierte User dürfen alles sehen/bearbeiten
-- (Da es nur 2 User gibt, sehen beide alles)

-- Shopping Lists
create policy "Authentifizierte User können Listen sehen"
  on shopping_lists for select
  to authenticated
  using (true);

create policy "Authentifizierte User können Listen erstellen"
  on shopping_lists for insert
  to authenticated
  with check (auth.uid() = created_by);

create policy "Authentifizierte User können Listen bearbeiten"
  on shopping_lists for update
  to authenticated
  using (true);

create policy "Authentifizierte User können Listen löschen"
  on shopping_lists for delete
  to authenticated
  using (true);

-- Shopping List Items
create policy "Authentifizierte User können Items sehen"
  on shopping_list_items for select
  to authenticated
  using (true);

create policy "Authentifizierte User können Items erstellen"
  on shopping_list_items for insert
  to authenticated
  with check (auth.uid() = added_by);

create policy "Authentifizierte User können Items bearbeiten"
  on shopping_list_items for update
  to authenticated
  using (true);

create policy "Authentifizierte User können Items löschen"
  on shopping_list_items for delete
  to authenticated
  using (true);

-- Messages
create policy "Authentifizierte User können Nachrichten sehen"
  on messages for select
  to authenticated
  using (true);

create policy "Authentifizierte User können Nachrichten senden"
  on messages for insert
  to authenticated
  with check (auth.uid() = sender_id);

create policy "Authentifizierte User können Nachrichten aktualisieren"
  on messages for update
  to authenticated
  using (true);

-- Realtime aktivieren
alter publication supabase_realtime add table shopping_lists;
alter publication supabase_realtime add table shopping_list_items;
alter publication supabase_realtime add table messages;

-- Funktion: updated_at automatisch setzen
create or replace function update_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger shopping_lists_updated_at
  before update on shopping_lists
  for each row execute function update_updated_at();
