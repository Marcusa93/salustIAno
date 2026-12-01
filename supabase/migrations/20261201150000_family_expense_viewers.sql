-- Gastos: los ven personas puntuales, no cualquier admin.
--
-- Marco pidió el 01/12/2026 que los gastos los vean solo él y Abril. Atarlo al
-- rol admin no alcanza: cualquiera que en el futuro sea admin los vería, y los
-- admins pueden editar las filas de family_memberships, así que una columna
-- ahí se la podrían dar ellos mismos.
--
-- family_expense_viewers no tiene policies de escritura: desde la app nadie se
-- puede agregar ni sacar. La lista se maneja solo con la secret key o desde el
-- SQL del dueño. Las personas se cargan aparte (sus mails no van en el repo,
-- que es público):
--
--   insert into public.family_expense_viewers (family_group_id, user_id)
--   select m.family_group_id, m.user_id
--   from public.family_memberships m join auth.users u on u.id = m.user_id
--   where u.email in ('<mail 1>', '<mail 2>') and m.deleted_at is null;

create table public.family_expense_viewers (
  family_group_id uuid not null references public.family_groups(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (family_group_id, user_id)
);

comment on table public.family_expense_viewers is
  'Quiénes ven y cargan los gastos de la familia. Sin escritura desde la app: solo secret key o SQL.';

alter table public.family_expense_viewers enable row level security;

-- Cada uno puede saber si está en la lista (para mostrar o no "Gastos").
create policy "family_expense_viewers: each sees own row"
  on public.family_expense_viewers
  for select
  to authenticated
  using (user_id = auth.uid());

create or replace function public.can_view_expenses(p_family_group_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.family_expense_viewers v
    join public.family_memberships m
      on m.family_group_id = v.family_group_id
     and m.user_id = v.user_id
     and m.deleted_at is null
    where v.family_group_id = p_family_group_id
      and v.user_id = auth.uid()
  );
$$;

comment on function public.can_view_expenses(uuid) is
  'true si el usuario está en family_expense_viewers y sigue siendo miembro de esa familia.';

revoke all on function public.can_view_expenses(uuid) from public;
grant execute on function public.can_view_expenses(uuid) to authenticated;

-- Las policies de family_expenses pasan de "admins" a "la lista".
drop policy "family_expenses: admins can read" on public.family_expenses;
drop policy "family_expenses: admins can create" on public.family_expenses;
drop policy "family_expenses: admins can update" on public.family_expenses;

create policy "family_expenses: viewers can read"
  on public.family_expenses
  for select
  to authenticated
  using (public.can_view_expenses(family_group_id));

create policy "family_expenses: viewers can create"
  on public.family_expenses
  for insert
  to authenticated
  with check (public.can_view_expenses(family_group_id) and created_by = auth.uid());

create policy "family_expenses: viewers can update"
  on public.family_expenses
  for update
  to authenticated
  using (public.can_view_expenses(family_group_id))
  with check (public.can_view_expenses(family_group_id));
