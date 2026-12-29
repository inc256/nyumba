create function public.rent_due_date_for_month(tenancy_start date, as_of date)
returns date
language plpgsql
immutable
set search_path = ''
as $$
declare
  billing_month date := date_trunc('month', greatest(tenancy_start, as_of)::timestamp)::date;
  last_day date := (date_trunc('month', greatest(tenancy_start, as_of)::timestamp)
    + interval '1 month - 1 day')::date;
begin
  return make_date(
    extract(year from billing_month)::integer,
    extract(month from billing_month)::integer,
    least(
      extract(day from tenancy_start)::integer,
      extract(day from last_day)::integer
    )
  );
end;
$$;

create function public.set_rent_due_date()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.due_date := public.rent_due_date_for_month(new.start_date, current_date);
  return new;
end;
$$;

create trigger calculate_tenant_rent_due_date
  before insert or update on public.tenants
  for each row execute function public.set_rent_due_date();

update public.tenants
set due_date = public.rent_due_date_for_month(start_date, current_date);

alter table public.payments
  alter column reference drop not null;
