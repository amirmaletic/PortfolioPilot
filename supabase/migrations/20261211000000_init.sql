-- Portfolio Pilot: basisschema met organisaties (multi tenant) en Row Level Security.

create table public.organisations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_at timestamptz not null default now()
);

create table public.memberships (
  organisation_id uuid not null references public.organisations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'lid' check (role in ('beheerder', 'lid', 'lezer')),
  created_at timestamptz not null default now(),
  primary key (organisation_id, user_id)
);

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.organisations(id) on delete cascade,
  code text not null,
  name text not null,
  description text not null default '',
  owner text not null default '',
  sponsor text not null default '',
  strategic_goal text not null default '',
  phase text not null default 'idee' check (phase in ('idee', 'initiatie', 'uitvoering', 'afronding', 'afgerond')),
  priority int not null default 3 check (priority between 1 and 5),
  start_date date not null,
  end_date date not null,
  budget numeric(14, 2) not null default 0,
  actual_cost numeric(14, 2) not null default 0,
  progress int not null default 0 check (progress between 0 and 100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.people (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.organisations(id) on delete cascade,
  name text not null,
  role text not null,
  team text not null default '',
  hours_per_week numeric(5, 1) not null default 36,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.allocations (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.organisations(id) on delete cascade,
  person_id uuid not null references public.people(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  start_date date not null,
  end_date date not null,
  hours_per_week numeric(5, 1) not null check (hours_per_week > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_date >= start_date)
);

create index on public.projects (organisation_id);
create index on public.people (organisation_id);
create index on public.allocations (organisation_id);
create index on public.allocations (person_id);
create index on public.allocations (project_id);

-- Hulpfuncties voor RLS
create or replace function public.is_member(org uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from memberships where organisation_id = org and user_id = auth.uid());
$$;

create or replace function public.can_edit(org uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from memberships
    where organisation_id = org and user_id = auth.uid() and role in ('beheerder', 'lid')
  );
$$;

-- Organisatie aanmaken en jezelf als beheerder toevoegen
create or replace function public.create_organisation(org_name text)
returns uuid language plpgsql security definer set search_path = public as $$
declare new_id uuid;
begin
  if auth.uid() is null then raise exception 'Niet ingelogd'; end if;
  insert into organisations (name) values (org_name) returning id into new_id;
  insert into memberships (organisation_id, user_id, role) values (new_id, auth.uid(), 'beheerder');
  return new_id;
end;
$$;

-- updated_at bijhouden
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end;
$$;
create trigger projects_touch before update on public.projects for each row execute function public.touch_updated_at();
create trigger people_touch before update on public.people for each row execute function public.touch_updated_at();
create trigger allocations_touch before update on public.allocations for each row execute function public.touch_updated_at();

-- Row Level Security
alter table public.organisations enable row level security;
alter table public.memberships enable row level security;
alter table public.projects enable row level security;
alter table public.people enable row level security;
alter table public.allocations enable row level security;

create policy "leden lezen organisatie" on public.organisations for select using (public.is_member(id));
create policy "eigen lidmaatschappen" on public.memberships for select using (user_id = auth.uid() or public.is_member(organisation_id));

create policy "lezen" on public.projects for select using (public.is_member(organisation_id));
create policy "schrijven" on public.projects for all using (public.can_edit(organisation_id)) with check (public.can_edit(organisation_id));
create policy "lezen" on public.people for select using (public.is_member(organisation_id));
create policy "schrijven" on public.people for all using (public.can_edit(organisation_id)) with check (public.can_edit(organisation_id));
create policy "lezen" on public.allocations for select using (public.is_member(organisation_id));
create policy "schrijven" on public.allocations for all using (public.can_edit(organisation_id)) with check (public.can_edit(organisation_id));

grant execute on function public.create_organisation(text) to authenticated;
