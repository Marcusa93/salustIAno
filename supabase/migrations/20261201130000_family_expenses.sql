-- Gastos de la casa.
--
-- Los cargan y los ven solo los admins de la familia (mamá y papá): incluyen
-- lo que se le paga a la niñera y a la persona de limpieza, que también pueden
-- tener cuenta en la app como cuidadoras.
--
-- Las categorías son las que pidió Marco el 01/12/2026. Los nombres que se
-- muestran ("Carla (niñera)", "Noemí (limpieza)") viven en la app
-- (src/lib/expenses/categories.ts), no acá.

create type public.expense_category as enum (
  'alquiler',
  'expensas',
  'compras',
  'limpieza',
  'ninera',
  'nafta',
  'auto',
  'patente',
  'cafe_salidas',
  'otros'
);

create table public.family_expenses (
  id uuid primary key default gen_random_uuid(),
  family_group_id uuid not null references public.family_groups(id) on delete cascade,
  category public.expense_category not null,
  -- En pesos argentinos.
  amount numeric(12, 2) not null,
  -- Día del gasto (fecha local de Argentina, sin hora).
  spent_on date not null,
  description text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  constraint family_expenses_amount_positive check (amount > 0 and amount < 10000000000),
  constraint family_expenses_description_length check (
    description is null or char_length(description) between 1 and 200
  )
);

comment on table public.family_expenses is
  'Gastos de la casa por categoría (alquiler, expensas, niñera, nafta…). Solo para admins de la familia.';

create index family_expenses_month_idx
  on public.family_expenses (family_group_id, spent_on desc)
  where deleted_at is null;

create trigger trg_family_expenses_set_updated_at
before update on public.family_expenses
for each row execute function public.set_updated_at();

-- audit_trigger_fn saca la familia de child_id salvo en las tablas que tienen
-- family_group_id propio. family_expenses no tiene child_id: sin sumarla a esa
-- lista, el audit_log quedaría sin familia y el insert fallaría. Es la versión
-- de 20260428110000_medical_milestones.sql con 'family_expenses' agregada.
create or replace function public.audit_trigger_fn()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_action public.audit_action;
  v_record_id uuid;
  v_family_group_id uuid;
  v_old jsonb;
  v_new jsonb;
  v_row jsonb;
  v_child_id uuid;
begin
  if tg_op = 'INSERT' then
    v_action := 'insert';
    v_record_id := new.id;
    v_old := null;
    v_new := to_jsonb(new);
    v_row := v_new;
  elsif tg_op = 'DELETE' then
    v_action := 'hard_delete';
    v_record_id := old.id;
    v_old := to_jsonb(old);
    v_new := null;
    v_row := v_old;
  else
    if old.deleted_at is null and new.deleted_at is not null then
      v_action := 'soft_delete';
    elsif old.deleted_at is not null and new.deleted_at is null then
      v_action := 'restore';
    else
      v_action := 'update';
    end if;
    v_record_id := new.id;
    v_old := to_jsonb(old);
    v_new := to_jsonb(new);
    v_row := v_new;
  end if;

  if tg_table_name = 'family_groups' then
    v_family_group_id := v_record_id;
  elsif tg_table_name in (
    'family_memberships',
    'invitations',
    'child_profiles',
    'care_guides',
    'medical_milestones',
    'family_expenses'
  ) then
    v_family_group_id := (v_row->>'family_group_id')::uuid;
  else
    v_child_id := (v_row->>'child_id')::uuid;
    v_family_group_id := public.child_family_group_id(v_child_id);
  end if;

  insert into public.audit_logs (
    family_group_id,
    actor_user_id,
    action,
    table_name,
    record_id,
    old_data,
    new_data
  ) values (
    v_family_group_id,
    auth.uid(),
    v_action,
    tg_table_name,
    v_record_id,
    v_old,
    v_new
  );

  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;


create trigger trg_audit_family_expenses
after insert or update or delete on public.family_expenses
for each row execute function public.audit_trigger_fn();

alter table public.family_expenses enable row level security;

create policy "family_expenses: admins can read"
  on public.family_expenses
  for select
  to authenticated
  using (public.is_family_admin(family_group_id));

create policy "family_expenses: admins can create"
  on public.family_expenses
  for insert
  to authenticated
  with check (public.is_family_admin(family_group_id) and created_by = auth.uid());

-- Editar y borrar (lógico, con deleted_at).
create policy "family_expenses: admins can update"
  on public.family_expenses
  for update
  to authenticated
  using (public.is_family_admin(family_group_id))
  with check (public.is_family_admin(family_group_id));
