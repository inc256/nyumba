begin;

create table public.developer_access_requests (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now(),
  reviewed_by uuid references public.profiles (id),
  reviewed_at timestamptz,
  constraint developer_access_request_review_state check (
    (status = 'pending' and reviewed_by is null and reviewed_at is null)
    or (status <> 'pending' and reviewed_by is not null and reviewed_at is not null)
  )
);

create unique index developer_access_requests_one_pending_per_user_idx
  on public.developer_access_requests (user_id)
  where status = 'pending';
create index developer_access_requests_status_created_idx
  on public.developer_access_requests (status, created_at);

alter table public.developer_access_requests enable row level security;

create policy "Users and developers read developer access requests"
  on public.developer_access_requests for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_developer()));
create policy "Users request developer access for themselves"
  on public.developer_access_requests for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and status = 'pending'
    and reviewed_by is null
    and reviewed_at is null
    and exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role in ('tenant', 'landlord')
    )
  );

grant select, insert on public.developer_access_requests to authenticated;
grant usage, select on sequence public.developer_access_requests_id_seq to authenticated;

create or replace function public.is_approved_landlord()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid())
      and (
        role = 'developer'
        or (role = 'landlord' and landlord_status = 'approved')
      )
  );
$$;

create or replace function public.seed_landlord_categories()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (
    new.role = 'landlord'
    and new.landlord_status = 'approved'
    and old.landlord_status is distinct from 'approved'
  ) or (
    new.role = 'developer'
    and old.role is distinct from 'developer'
  ) then
    insert into public.room_categories (landlord_id, name, default_rent)
    values
      (new.id, 'Single room', 250000),
      (new.id, 'Self-contained', 450000)
    on conflict (landlord_id, name) do nothing;
  end if;
  return new;
end;
$$;

insert into public.room_categories (landlord_id, name, default_rent)
select p.id, defaults.name, defaults.default_rent
from public.profiles p
cross join (values ('Single room', 250000), ('Self-contained', 450000))
  as defaults(name, default_rent)
where p.role = 'developer'
on conflict (landlord_id, name) do nothing;

create function public.approve_developer_access(target_request bigint, decision text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_user uuid;
begin
  if not public.is_developer() then
    raise exception 'Developer access required' using errcode = '42501';
  end if;
  if decision not in ('approved', 'rejected') then
    raise exception 'Invalid developer access decision';
  end if;

  update public.developer_access_requests
  set status = decision, reviewed_by = auth.uid(), reviewed_at = now()
  where id = target_request and status = 'pending'
  returning user_id into target_user;
  if target_user is null then
    raise exception 'No pending developer access request was found';
  end if;
  if target_user = auth.uid() then
    raise exception 'Developers cannot approve their own access request' using errcode = '42501';
  end if;

  if decision = 'approved' then
    update public.profiles
    set role = 'developer', landlord_status = null
    where id = target_user and role in ('tenant', 'landlord');
    if not found then
      raise exception 'The applicant profile could not be promoted';
    end if;
  end if;
end;
$$;

revoke all on function public.approve_developer_access(bigint, text) from public, anon;
grant execute on function public.approve_developer_access(bigint, text) to authenticated;

commit;
