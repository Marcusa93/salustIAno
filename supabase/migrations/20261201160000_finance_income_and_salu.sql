-- Finanzas: ingresos y gastos de Salu.
--
-- Marco pidió el 01/12/2026 sumar ingresos y separar lo que se gasta en Salu
-- (leche, pañales, niñera…) de lo de la casa. family_expenses pasa a guardar
-- movimientos de los dos tipos:
--   kind = 'gasto'   → categorías de la casa o de Salu
--   kind = 'ingreso' → categorías de ingreso
-- A qué grupo pertenece cada categoría (casa / salu / ingreso) lo sabe la app
-- (src/lib/expenses/categories.ts); acá solo se exige que un ingreso use una
-- categoría de ingreso y un gasto, una de gasto.

-- Casa
alter type public.expense_category add value if not exists 'servicios';
-- Salu
alter type public.expense_category add value if not exists 'leche';
alter type public.expense_category add value if not exists 'panales';
alter type public.expense_category add value if not exists 'farmacia';
alter type public.expense_category add value if not exists 'pediatra';
alter type public.expense_category add value if not exists 'ropa_salu';
alter type public.expense_category add value if not exists 'juguetes';
alter type public.expense_category add value if not exists 'comida_salu';
alter type public.expense_category add value if not exists 'otros_salu';
-- Ingresos
alter type public.expense_category add value if not exists 'sueldo';
alter type public.expense_category add value if not exists 'honorarios';
alter type public.expense_category add value if not exists 'negocio';
alter type public.expense_category add value if not exists 'reintegro';
alter type public.expense_category add value if not exists 'regalo';
alter type public.expense_category add value if not exists 'otro_ingreso';

alter table public.family_expenses
  add column kind text not null default 'gasto';

-- Se compara como texto: los valores nuevos del enum no se pueden usar como
-- literales en la misma transacción en que se agregan.
alter table public.family_expenses
  add constraint family_expenses_kind_valid check (kind in ('gasto', 'ingreso')),
  add constraint family_expenses_kind_matches_category check (
    (kind = 'ingreso') = (
      category::text in ('sueldo', 'honorarios', 'negocio', 'reintegro', 'regalo', 'otro_ingreso')
    )
  );

comment on column public.family_expenses.kind is
  'gasto o ingreso. La categoría tiene que ser del mismo tipo (constraint family_expenses_kind_matches_category).';

comment on table public.family_expenses is
  'Movimientos de plata de la casa (gastos de la casa y de Salu, e ingresos). Solo los ven quienes están en family_expense_viewers.';
