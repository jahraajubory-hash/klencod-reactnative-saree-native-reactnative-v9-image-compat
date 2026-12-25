create table admins (id uuid primary key references auth.users on delete cascade);
create table applications (
  id uuid primary key references auth.users on delete cascade,
  name text not null check (char_length(name) < 100),
  phone text not null check (phone ~ '^07[0-9]{9}$'),
  photo text not null check (char_length(photo) < 400000),
  approved boolean not null default false,
  created_at timestamptz not null default now());
create table orders (
  id bigint generated always as identity primary key,
  body text not null check (char_length(body) < 3000),
  phone text not null check (phone ~ '^07[0-9]{9}$'),
  driver uuid references auth.users,
  done boolean not null default false,
  created_at timestamptz not null default now());

create function is_admin() returns boolean language sql security definer set search_path = public
as $$ select exists(select 1 from admins where id = auth.uid()) $$;
create function is_driver() returns boolean language sql security definer set search_path = public
as $$ select exists(select 1 from applications where id = auth.uid() and approved) $$;
create function take_order(oid bigint) returns boolean language plpgsql security definer set search_path = public
as $$ begin
  if not is_driver() then return false; end if;
  update orders set driver = auth.uid() where id = oid and driver is null;
  return found;
end $$;
create function finish_order(oid bigint) returns void language sql security definer set search_path = public
as $$ update orders set done = true where id = oid and driver = auth.uid() and is_driver() $$;

alter table admins enable row level security;
alter table applications enable row level security;
alter table orders enable row level security;

create policy app_read on applications for select to authenticated using (id = auth.uid() or is_admin());
create policy app_add on applications for insert to authenticated with check (id = auth.uid() and not approved);
create policy app_edit on applications for update to authenticated
  using (id = auth.uid() or is_admin()) with check (is_admin() or (id = auth.uid() and not approved));
create policy order_add on orders for insert to anon, authenticated with check (driver is null and not done);
create policy order_read on orders for select to authenticated
  using (is_admin() or (is_driver() and (driver is null or driver = auth.uid())));

revoke all on admins, applications, orders from anon, authenticated;
grant select, insert, update on applications to authenticated;
grant insert on orders to anon, authenticated;
grant select on orders to authenticated;
revoke execute on function take_order(bigint), finish_order(bigint) from public, anon;
grant execute on function take_order(bigint), finish_order(bigint), is_driver(), is_admin() to authenticated;
grant execute on function is_driver(), is_admin() to anon;
