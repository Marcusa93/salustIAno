import { AnimatedPesos } from '@/components/salu/animated-pesos';
import { PageHeader } from '@/components/salu/page-header';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  type ExpenseCategory,
  GROUP_COLOR_VAR,
  type MoneyKind,
  groupOf,
} from '@/lib/expenses/categories';
import {
  currentMonthKey,
  dayLabel,
  formatPesos,
  monthLabel,
  monthRange,
  monthsEnding,
  parseMonthKey,
  shiftMonth,
  todayIsoAr,
} from '@/lib/expenses/money';
import {
  type ExpenseRow,
  cumulativeByDay,
  daysInMonth,
  groupByDay,
  monthlySeries,
  percentChange,
  summarizeMonth,
} from '@/lib/expenses/summary';
import { getCurrentMembership } from '@/lib/supabase/current-membership';
import { createClient } from '@/lib/supabase/server';
import { cn } from '@/lib/utils';
import {
  ChevronLeft,
  ChevronRight,
  Lock,
  Minus,
  Plus,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import type { Metadata, Route } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { ExpenseItem } from './_components/expense-item';
import { ExpenseSheet } from './_components/expense-sheet';
import {
  CategoryBars,
  CumulativeLineChart,
  GroupSplit,
  Legend,
  MonthlyBarsChart,
} from './_components/finance-charts';

export const metadata: Metadata = {
  title: 'Finanzas',
};

export const dynamic = 'force-dynamic';

type View = 'todo' | 'casa' | 'salu';
const VIEWS: { key: View; label: string }[] = [
  { key: 'todo', label: 'Todo' },
  { key: 'casa', label: 'Casa' },
  { key: 'salu', label: 'Salu' },
];

function Eyebrow({ children }: { children: ReactNode }) {
  return (
    <h2 className="font-medium text-[10.5px] text-muted-foreground/80 uppercase tracking-[0.22em]">
      {children}
    </h2>
  );
}

function matchesView(row: ExpenseRow, view: View): boolean {
  if (view === 'todo') return true;
  return row.kind === 'gasto' && groupOf(row.category) === view;
}

export default async function GastosPage({
  searchParams,
}: {
  searchParams: Promise<{ mes?: string; ver?: string }>;
}) {
  const membership = await getCurrentMembership();
  if (!membership?.canViewExpenses) {
    return (
      <div className="mx-auto flex w-full max-w-xl flex-col gap-6">
        <PageHeader eyebrow="Casa" title="Finanzas" />
        <Card className="flex-row items-center gap-3 p-5">
          <Lock className="size-5 shrink-0 text-muted-foreground" aria-hidden />
          <p className="text-muted-foreground text-sm">Las finanzas de la casa son privadas.</p>
        </Card>
      </div>
    );
  }

  const { mes, ver } = await searchParams;
  const view: View = ver === 'casa' || ver === 'salu' ? ver : 'todo';
  const thisMonth = currentMonthKey();
  const month = parseMonthKey(mes) ?? thisMonth;
  const isCurrentMonth = month === thisMonth;
  const prevMonth = shiftMonth(month, -1);
  const months = monthsEnding(month, 6);
  const from = monthRange(months[0] ?? month).from;
  const to = monthRange(month).to;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from('family_expenses')
    .select('id, kind, category, amount, spent_on, description')
    .eq('family_group_id', membership.familyGroupId)
    .is('deleted_at', null)
    .gte('spent_on', from)
    .lt('spent_on', to)
    .order('spent_on', { ascending: false })
    .order('created_at', { ascending: false })
    .limit(5000);

  const available = !error;
  const rows: ExpenseRow[] = (data ?? []).map((r) => ({
    id: r.id,
    kind: (r.kind === 'ingreso' ? 'ingreso' : 'gasto') as MoneyKind,
    category: r.category as ExpenseCategory,
    amount: Number(r.amount),
    spent_on: r.spent_on,
    description: r.description,
  }));
  const monthRows = rows.filter((r) => r.spent_on.startsWith(month));
  const prevRows = rows.filter((r) => r.spent_on.startsWith(prevMonth));
  const summary = summarizeMonth(monthRows);
  const prevSummary = summarizeMonth(prevRows);
  const series = monthlySeries(rows, months);

  const today = todayIsoAr();
  const daysElapsed = isCurrentMonth ? Number(today.slice(8, 10)) : daysInMonth(month);
  const viewRows = monthRows.filter((r) => matchesView(r, view));
  const cumCurrent = cumulativeByDay(viewRows, month, isCurrentMonth ? daysElapsed : undefined);
  const cumPrev = cumulativeByDay(
    prevRows.filter((r) => matchesView(r, view)),
    prevMonth,
  );
  const viewCategories = summary.byCategory.filter((c) => view === 'todo' || c.group === view);
  const saluCategories = summary.byCategory.filter((c) => c.group === 'salu');
  const saluPerDay = daysElapsed > 0 ? summary.salu / daysElapsed : 0;
  const expenseChange = percentChange(summary.expense, prevSummary.expense);
  const days = groupByDay(viewRows);
  const defaultDate = isCurrentMonth ? today : monthRange(month).from;
  const prevName = monthLabel(prevMonth).split(' ')[0] ?? '';
  const monthName = monthLabel(month).split(' ')[0] ?? '';
  const hasAny = rows.length > 0;
  const qs = (next: { mes?: string; ver?: View }) => {
    const p = new URLSearchParams();
    const m = next.mes ?? month;
    const v = next.ver ?? view;
    if (m !== thisMonth) p.set('mes', m);
    if (v !== 'todo') p.set('ver', v);
    const s = p.toString();
    return (s ? `/gastos?${s}` : '/gastos') as Route;
  };

  const addButtons = available ? (
    <>
      <ExpenseSheet
        defaultDate={defaultDate}
        defaultKind="gasto"
        trigger={
          <Button type="button">
            <Minus className="size-4" aria-hidden />
            Gasto
          </Button>
        }
      />
      <ExpenseSheet
        defaultDate={defaultDate}
        defaultKind="ingreso"
        trigger={
          <Button type="button" variant="outline">
            <Plus className="size-4" aria-hidden />
            Ingreso
          </Button>
        }
      />
    </>
  ) : undefined;

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 pb-10">
      <PageHeader
        eyebrow="Casa · Privado"
        title="Finanzas."
        description="Lo que entra, lo que sale y cuánto se lleva Salu."
        action={addButtons}
      />

      {!available && (
        <p className="rounded-xl bg-muted/60 px-4 py-3 text-muted-foreground text-sm">
          Falta un paso en la base de datos para empezar a cargar movimientos.
        </p>
      )}

      {/* MES */}
      <nav
        aria-label="Mes"
        className="flex items-center justify-between gap-2 self-center rounded-full bg-card p-1 ring-1 ring-foreground/[0.06]"
      >
        <Link
          href={qs({ mes: shiftMonth(month, -1) })}
          aria-label="Mes anterior"
          className="grid size-9 place-items-center rounded-full hover:bg-muted"
        >
          <ChevronLeft className="size-5" aria-hidden />
        </Link>
        <span className="min-w-40 text-center font-medium text-foreground capitalize">
          {monthLabel(month)}
        </span>
        {isCurrentMonth ? (
          <span className="size-9" aria-hidden />
        ) : (
          <Link
            href={qs({ mes: shiftMonth(month, 1) })}
            aria-label="Mes siguiente"
            className="grid size-9 place-items-center rounded-full hover:bg-muted"
          >
            <ChevronRight className="size-5" aria-hidden />
          </Link>
        )}
      </nav>

      {/* BENTO: las cifras del mes */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Card className="col-span-2 justify-between gap-4 rounded-[1.75rem] p-5">
          <span className="flex items-center gap-2 text-muted-foreground text-xs uppercase tracking-[0.14em]">
            {summary.balance >= 0 ? (
              <TrendingUp className="size-4" aria-hidden />
            ) : (
              <TrendingDown className="size-4" aria-hidden />
            )}
            Balance de {monthName}
          </span>
          <AnimatedPesos
            value={summary.balance}
            signed
            className="font-display text-[2.75rem] text-foreground tabular-nums leading-none sm:text-[3.25rem]"
          />
          <span className="text-muted-foreground text-sm">
            {summary.balance >= 0 ? 'A favor' : 'En contra'}: ingresos menos gastos.
            {prevSummary.count > 0 && ` En ${prevName}: ${formatPesos(prevSummary.balance)}.`}
          </span>
        </Card>

        <Card className="justify-between gap-3 rounded-[1.75rem] p-4 sm:p-5">
          <span className="flex items-center gap-1.5 text-muted-foreground text-xs">
            <span
              aria-hidden
              className="size-2.5 rounded-sm"
              style={{ background: GROUP_COLOR_VAR.ingreso }}
            />
            Ingresos
          </span>
          <AnimatedPesos
            value={summary.income}
            className="font-display text-2xl text-foreground tabular-nums leading-none sm:text-3xl"
          />
        </Card>

        <Card className="justify-between gap-3 rounded-[1.75rem] p-4 sm:p-5">
          <span className="text-muted-foreground text-xs">Gastos</span>
          <AnimatedPesos
            value={summary.expense}
            className="font-display text-2xl text-foreground tabular-nums leading-none sm:text-3xl"
          />
          {expenseChange !== null && (
            <span className="text-muted-foreground text-xs">
              {expenseChange > 0 ? '+' : ''}
              {expenseChange}% contra {prevName}
            </span>
          )}
        </Card>

        <Card
          className="col-span-2 flex-row items-center justify-between gap-4 rounded-[1.75rem] p-5 lg:col-span-4"
          style={{ background: `color-mix(in oklch, ${GROUP_COLOR_VAR.salu} 12%, var(--card))` }}
        >
          <div className="flex flex-col gap-1">
            <span className="flex items-center gap-1.5 text-muted-foreground text-xs uppercase tracking-[0.14em]">
              <span
                aria-hidden
                className="size-2.5 rounded-sm"
                style={{ background: GROUP_COLOR_VAR.salu }}
              />
              Salu en {monthName}
            </span>
            <AnimatedPesos
              value={summary.salu}
              className="font-display text-[2.25rem] text-foreground tabular-nums leading-none"
            />
          </div>
          <div className="flex flex-col items-end gap-0.5 text-right">
            <span className="font-display text-foreground text-xl tabular-nums">
              {formatPesos(Math.round(saluPerDay))}
            </span>
            <span className="text-muted-foreground text-xs">por día</span>
            {summary.expense > 0 && (
              <span className="text-muted-foreground text-xs">
                {Math.round((summary.salu / summary.expense) * 100)}% de los gastos
              </span>
            )}
          </div>
        </Card>
      </div>

      {!hasAny && available ? (
        <Card className="items-center gap-3 rounded-[1.75rem] p-8 text-center">
          <p className="font-display text-foreground text-xl">Todavía no hay movimientos.</p>
          <p className="max-w-sm text-muted-foreground text-sm">
            Cargá un gasto o un ingreso: los gráficos se arman solos a medida que se van sumando.
          </p>
          <div className="flex gap-2">{addButtons}</div>
        </Card>
      ) : (
        <>
          {/* ÚLTIMOS MESES y RITMO */}
          <div className="grid gap-4 lg:grid-cols-2">
            <Card className="gap-3 rounded-[1.75rem] p-5">
              <div className="flex flex-col gap-2">
                <Eyebrow>Últimos 6 meses</Eyebrow>
                <Legend
                  items={[
                    { label: 'Ingresos', color: GROUP_COLOR_VAR.ingreso },
                    { label: 'Casa', color: GROUP_COLOR_VAR.casa },
                    { label: 'Salu', color: GROUP_COLOR_VAR.salu },
                  ]}
                />
              </div>
              <MonthlyBarsChart data={series} selected={month} currentMonth={thisMonth} />
              <p className="text-muted-foreground text-xs">Tocá un mes para verlo.</p>
            </Card>

            <Card className="gap-3 rounded-[1.75rem] p-5">
              <div className="flex flex-col gap-2">
                <Eyebrow>
                  Ritmo del mes{view !== 'todo' ? ` · ${view === 'casa' ? 'Casa' : 'Salu'}` : ''}
                </Eyebrow>
                <Legend
                  items={[
                    { label: `Gastado en ${monthName}`, color: GROUP_COLOR_VAR.casa },
                    { label: prevName, color: 'var(--muted-foreground)', dashed: true },
                  ]}
                />
              </div>
              <CumulativeLineChart
                current={cumCurrent}
                previous={cumPrev}
                currentLabel={monthName}
                previousLabel={prevName}
              />
            </Card>
          </div>

          {/* FILTRO */}
          <nav aria-label="Filtrar" className="flex gap-1 self-start rounded-full bg-muted p-1">
            {VIEWS.map((v) => (
              <Link
                key={v.key}
                href={qs({ ver: v.key })}
                aria-current={view === v.key ? 'page' : undefined}
                className={cn(
                  'flex items-center gap-1.5 rounded-full px-4 py-1.5 font-medium text-sm transition-colors',
                  view === v.key
                    ? 'bg-card text-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {v.key !== 'todo' && (
                  <span
                    aria-hidden
                    className="size-2 rounded-sm"
                    style={{ background: GROUP_COLOR_VAR[v.key] }}
                  />
                )}
                {v.label}
              </Link>
            ))}
          </nav>

          <div className="grid gap-4 lg:grid-cols-2">
            {/* EN QUÉ SE VA */}
            <Card className="gap-4 rounded-[1.75rem] p-5">
              <Eyebrow>En qué se va</Eyebrow>
              {viewCategories.length > 0 ? (
                <CategoryBars items={viewCategories} />
              ) : (
                <p className="text-muted-foreground text-sm">Sin gastos en {monthName}.</p>
              )}
            </Card>

            <div className="flex flex-col gap-4">
              {/* CASA Y SALU */}
              {view === 'todo' && summary.expense > 0 && (
                <Card className="gap-4 rounded-[1.75rem] p-5">
                  <Eyebrow>Casa y Salu</Eyebrow>
                  <GroupSplit casa={summary.casa} salu={summary.salu} />
                </Card>
              )}

              {/* SALU EN DETALLE */}
              {view !== 'casa' && saluCategories.length > 0 && view === 'todo' && (
                <Card className="gap-4 rounded-[1.75rem] p-5">
                  <Eyebrow>Lo de Salu</Eyebrow>
                  <CategoryBars items={saluCategories} />
                </Card>
              )}

              {/* INGRESOS */}
              {view === 'todo' && summary.incomeByCategory.length > 0 && (
                <Card className="gap-4 rounded-[1.75rem] p-5">
                  <Eyebrow>De dónde entra</Eyebrow>
                  <CategoryBars items={summary.incomeByCategory} />
                </Card>
              )}
            </div>
          </div>

          {/* MOVIMIENTOS */}
          {days.length > 0 && (
            <section className="flex flex-col gap-3" aria-labelledby="movimientos">
              <h2 id="movimientos" className="px-1 font-display text-foreground text-xl">
                Movimientos
              </h2>
              {days.map((group) => (
                <div key={group.day} className="flex flex-col gap-2">
                  <span className="px-1 text-muted-foreground text-xs capitalize">
                    {dayLabel(group.day)}
                  </span>
                  <Card className="gap-0 rounded-[1.5rem] py-0">
                    <ul className="divide-y divide-border/60">
                      {group.rows.map((row) => (
                        <ExpenseItem key={row.id} row={row} />
                      ))}
                    </ul>
                  </Card>
                </div>
              ))}
            </section>
          )}
        </>
      )}
    </div>
  );
}
