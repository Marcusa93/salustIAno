import { PageHeader } from '@/components/salu/page-header';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { categoryMeta } from '@/lib/expenses/categories';
import {
  currentMonthKey,
  dayLabel,
  formatPesos,
  monthLabel,
  monthRange,
  parseMonthKey,
  shiftMonth,
  todayIsoAr,
} from '@/lib/expenses/money';
import {
  type ExpenseRow,
  groupByDay,
  percentChange,
  summarizeExpenses,
} from '@/lib/expenses/summary';
import { getCurrentMembership } from '@/lib/supabase/current-membership';
import { createClient } from '@/lib/supabase/server';
import { cn } from '@/lib/utils';
import { ChevronLeft, ChevronRight, Lock, Plus } from 'lucide-react';
import type { Metadata, Route } from 'next';
import Link from 'next/link';
import { ExpenseItem } from './_components/expense-item';
import { ExpenseSheet } from './_components/expense-sheet';

export const metadata: Metadata = {
  title: 'Gastos',
};

export const dynamic = 'force-dynamic';

export default async function GastosPage({
  searchParams,
}: {
  searchParams: Promise<{ mes?: string }>;
}) {
  const membership = await getCurrentMembership();
  if (membership?.role !== 'admin') {
    return (
      <div className="mx-auto flex w-full max-w-xl flex-col gap-6">
        <PageHeader eyebrow="Casa" title="Gastos" />
        <Card className="flex-row items-center gap-3 p-5">
          <Lock className="size-5 shrink-0 text-muted-foreground" aria-hidden />
          <p className="text-muted-foreground text-sm">
            Los gastos de la casa los ven solo los admins de la familia.
          </p>
        </Card>
      </div>
    );
  }

  const { mes } = await searchParams;
  const thisMonth = currentMonthKey();
  const month = parseMonthKey(mes) ?? thisMonth;
  const isCurrentMonth = month === thisMonth;
  const range = monthRange(month);
  const prevRange = monthRange(shiftMonth(month, -1));

  const supabase = await createClient();
  const [current, previous] = await Promise.all([
    supabase
      .from('family_expenses')
      .select('id, category, amount, spent_on, description')
      .eq('family_group_id', membership.familyGroupId)
      .is('deleted_at', null)
      .gte('spent_on', range.from)
      .lt('spent_on', range.to)
      .order('spent_on', { ascending: false })
      .order('created_at', { ascending: false })
      .limit(1000),
    supabase
      .from('family_expenses')
      .select('amount')
      .eq('family_group_id', membership.familyGroupId)
      .is('deleted_at', null)
      .gte('spent_on', prevRange.from)
      .lt('spent_on', prevRange.to)
      .limit(1000),
  ]);

  const available = !current.error;
  const rows: ExpenseRow[] = (current.data ?? []).map((r) => ({ ...r, amount: Number(r.amount) }));
  const summary = summarizeExpenses(rows);
  const previousTotal = (previous.data ?? []).reduce((acc, r) => acc + Number(r.amount), 0);
  const change = percentChange(summary.total, previousTotal);
  const days = groupByDay(rows);
  // Al cargar desde un mes pasado, la fecha sugerida es el primero de ese mes.
  const defaultDate = isCurrentMonth ? todayIsoAr() : range.from;

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-8 pb-10">
      <PageHeader
        eyebrow="Casa"
        title="Gastos de la casa."
        description="Lo que se va en el mes, por categoría. Solo lo ven los admins."
        action={
          available ? (
            <ExpenseSheet
              defaultDate={defaultDate}
              trigger={
                <Button type="button">
                  <Plus className="size-4" aria-hidden />
                  Cargar gasto
                </Button>
              }
            />
          ) : undefined
        }
      />

      {!available && (
        <p className="rounded-xl bg-muted/60 px-4 py-3 text-muted-foreground text-sm">
          Falta un paso en la base de datos para empezar a cargar gastos.
        </p>
      )}

      {/* MES */}
      <Card className="gap-4 p-5">
        <div className="flex items-center justify-between gap-2">
          <Link
            href={`/gastos?mes=${shiftMonth(month, -1)}` as Route}
            aria-label="Mes anterior"
            className="flex size-9 items-center justify-center rounded-full hover:bg-muted"
          >
            <ChevronLeft className="size-5" aria-hidden />
          </Link>
          <span className="font-medium text-foreground capitalize">{monthLabel(month)}</span>
          {isCurrentMonth ? (
            <span className="size-9" aria-hidden />
          ) : (
            <Link
              href={`/gastos?mes=${shiftMonth(month, 1)}` as Route}
              aria-label="Mes siguiente"
              className="flex size-9 items-center justify-center rounded-full hover:bg-muted"
            >
              <ChevronRight className="size-5" aria-hidden />
            </Link>
          )}
        </div>
        <div className="flex flex-col items-center gap-1 text-center">
          <span className="font-display text-4xl text-foreground tabular-nums">
            {formatPesos(summary.total)}
          </span>
          <span className="text-muted-foreground text-sm">
            {summary.count === 0
              ? 'Sin gastos cargados'
              : `${summary.count} ${summary.count === 1 ? 'gasto' : 'gastos'}`}
            {change !== null &&
              ` · ${change > 0 ? '+' : ''}${change}% contra ${monthLabel(shiftMonth(month, -1)).split(' ')[0]}`}
          </span>
        </div>
      </Card>

      {/* POR CATEGORÍA */}
      {summary.byCategory.length > 0 && (
        <section className="flex flex-col gap-3" aria-labelledby="por-categoria">
          <h2
            id="por-categoria"
            className="px-1 font-medium text-[10.5px] text-muted-foreground/80 uppercase tracking-[0.22em]"
          >
            Por categoría
          </h2>
          <Card className="gap-4 p-5">
            <ul className="flex flex-col gap-4">
              {summary.byCategory.map((c) => {
                const meta = categoryMeta(c.category);
                return (
                  <li key={c.category} className="flex flex-col gap-1.5">
                    <div className="flex items-baseline justify-between gap-2 text-sm">
                      <span className="text-foreground">{meta.label}</span>
                      <span className="text-foreground tabular-nums">
                        {formatPesos(c.total)}
                        <span className="ml-2 text-muted-foreground text-xs">
                          {Math.round(c.share * 100)}%
                        </span>
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-muted">
                      <div
                        className={cn('h-full rounded-full', meta.bar)}
                        style={{ width: `${Math.max(2, Math.round(c.share * 100))}%` }}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          </Card>
        </section>
      )}

      {/* DETALLE */}
      {days.length > 0 && (
        <section className="flex flex-col gap-3" aria-labelledby="detalle">
          <h2
            id="detalle"
            className="px-1 font-medium text-[10.5px] text-muted-foreground/80 uppercase tracking-[0.22em]"
          >
            Detalle
          </h2>
          {days.map((group) => (
            <div key={group.day} className="flex flex-col gap-2">
              <span className="px-1 text-muted-foreground text-xs capitalize">
                {dayLabel(group.day)}
              </span>
              <Card className="gap-0 py-0">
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
    </div>
  );
}
