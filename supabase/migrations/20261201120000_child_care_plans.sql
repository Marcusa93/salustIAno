-- Rutina diaria y menú semanal del bebé.
--
-- Cada fila es una versión completa de la rutina o del menú (el contenido va
-- en jsonb y lo valida la app con zod: src/lib/care-plan/types.ts). Editar
-- inserta una fila nueva; la vigente es la última sin borrar. Así queda el
-- historial de cómo fueron cambiando los horarios y las comidas.
--
-- Si todavía no hay ninguna fila, la app muestra la rutina y el menú que armó
-- la familia el 01/12/2026 (src/lib/care-plan/defaults.ts).

create type public.care_plan_kind as enum ('routine', 'menu');

create table public.child_care_plans (
  id uuid primary key default gen_random_uuid(),
  child_id uuid not null references public.child_profiles(id) on delete cascade,
  kind public.care_plan_kind not null,
  content jsonb not null,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  constraint child_care_plans_content_object check (jsonb_typeof(content) = 'object'),
  constraint child_care_plans_content_size check (pg_column_size(content) <= 65536)
);

comment on table public.child_care_plans is
  'Rutina diaria y menú semanal del bebé, versionados: la vigente es la última fila sin borrar por kind.';

create index child_care_plans_current_idx
  on public.child_care_plans (child_id, kind, created_at desc)
  where deleted_at is null;

create trigger trg_child_care_plans_set_updated_at
before update on public.child_care_plans
for each row execute function public.set_updated_at();

create trigger trg_audit_child_care_plans
after insert or update or delete on public.child_care_plans
for each row execute function public.audit_trigger_fn();

-- RLS: la ve toda la familia; la cambian cuidadores y admins.
alter table public.child_care_plans enable row level security;

create policy "child_care_plans: members can read"
  on public.child_care_plans
  for select
  to authenticated
  using (public.is_family_member(public.child_family_group_id(child_id)));

create policy "child_care_plans: caregiver+admin can create"
  on public.child_care_plans
  for insert
  to authenticated
  with check (
    public.is_family_caregiver_or_admin(public.child_family_group_id(child_id))
    and created_by = auth.uid()
  );

-- Solo para el borrado lógico (deleted_at): las versiones no se editan.
create policy "child_care_plans: caregiver+admin can update"
  on public.child_care_plans
  for update
  to authenticated
  using (public.is_family_caregiver_or_admin(public.child_family_group_id(child_id)))
  with check (public.is_family_caregiver_or_admin(public.child_family_group_id(child_id)));
