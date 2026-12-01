import { type ExpenseCategory, type MoneyGroup, type MoneyKind, groupOf } from './categories';

export interface ExpenseRow {
  id: string;
  kind: MoneyKind;
  category: ExpenseCategory;
  amount: number;
  spent_on: string;
  description: string | null;
}

export interface CategoryTotal {
  category: ExpenseCategory;
  group: MoneyGroup;
  total: number;
  count: number;
  /** Parte del total de su tipo (gastos o ingresos) en el mes, de 0 a 1. */
  share: number;
}

export interface MonthSummary {
  income: number;
  expense: number;
  /** Ingresos menos gastos. */
  balance: number;
  casa: number;
  salu: number;
  count: number;
  /** Gastos por categoría (casa y Salu), del más grande al más chico. */
  byCategory: CategoryTotal[];
  incomeByCategory: CategoryTotal[];
}

const cents = (n: number) => Math.round(n * 100);
const pesos = (c: number) => c / 100;

function totalsBy(rows: readonly ExpenseRow[]): CategoryTotal[] {
  const map = new Map<ExpenseCategory, { cents: number; count: number }>();
  let all = 0;
  for (const row of rows) {
    const c = cents(Number(row.amount));
    all += c;
    const entry = map.get(row.category) ?? { cents: 0, count: 0 };
    entry.cents += c;
    entry.count += 1;
    map.set(row.category, entry);
  }
  return [...map.entries()]
    .map(([category, { cents: c, count }]) => ({
      category,
      group: groupOf(category),
      total: pesos(c),
      count,
      share: all > 0 ? c / all : 0,
    }))
    .sort((a, b) => b.total - a.total);
}

/** Totales del mes: ingresos, gastos, balance, casa vs Salu y por categoría. */
export function summarizeMonth(rows: readonly ExpenseRow[]): MonthSummary {
  const expenses = rows.filter((r) => r.kind === 'gasto');
  const incomes = rows.filter((r) => r.kind === 'ingreso');
  const sum = (list: readonly ExpenseRow[]) =>
    list.reduce((acc, r) => acc + cents(Number(r.amount)), 0);
  const income = sum(incomes);
  const expense = sum(expenses);
  const salu = sum(expenses.filter((r) => groupOf(r.category) === 'salu'));
  return {
    income: pesos(income),
    expense: pesos(expense),
    balance: pesos(income - expense),
    casa: pesos(expense - salu),
    salu: pesos(salu),
    count: rows.length,
    byCategory: totalsBy(expenses),
    incomeByCategory: totalsBy(incomes),
  };
}

export interface MonthPoint {
  month: string;
  income: number;
  casa: number;
  salu: number;
}

/** Ingresos, gastos de la casa y de Salu por mes, en el orden de `months`. */
export function monthlySeries(
  rows: readonly ExpenseRow[],
  months: readonly string[],
): MonthPoint[] {
  const byMonth = new Map(months.map((m) => [m, { income: 0, casa: 0, salu: 0 }]));
  for (const row of rows) {
    const bucket = byMonth.get(row.spent_on.slice(0, 7));
    if (!bucket) continue;
    const c = cents(Number(row.amount));
    if (row.kind === 'ingreso') bucket.income += c;
    else if (groupOf(row.category) === 'salu') bucket.salu += c;
    else bucket.casa += c;
  }
  return months.map((month) => {
    const b = byMonth.get(month) ?? { income: 0, casa: 0, salu: 0 };
    return { month, income: pesos(b.income), casa: pesos(b.casa), salu: pesos(b.salu) };
  });
}

export function daysInMonth(monthKey: string): number {
  const [y, m] = monthKey.split('-').map(Number) as [number, number];
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

/**
 * Gasto acumulado día por día en el mes (índice 0 = día 1). Con `uptoDay`,
 * los días posteriores quedan en null: el mes en curso no se dibuja hacia el
 * futuro.
 */
export function cumulativeByDay(
  rows: readonly ExpenseRow[],
  monthKey: string,
  uptoDay?: number,
): (number | null)[] {
  const days = daysInMonth(monthKey);
  const perDay = new Array<number>(days).fill(0);
  for (const row of rows) {
    if (row.kind !== 'gasto' || row.spent_on.slice(0, 7) !== monthKey) continue;
    const day = Number(row.spent_on.slice(8, 10));
    if (day >= 1 && day <= days) {
      perDay[day - 1] = (perDay[day - 1] ?? 0) + cents(Number(row.amount));
    }
  }
  let acc = 0;
  return perDay.map((c, i) => {
    acc += c;
    if (uptoDay !== undefined && i + 1 > uptoDay) return null;
    return pesos(acc);
  });
}

/** Movimientos agrupados por día, del más nuevo al más viejo. */
export function groupByDay(rows: readonly ExpenseRow[]): { day: string; rows: ExpenseRow[] }[] {
  const map = new Map<string, ExpenseRow[]>();
  for (const row of rows) {
    const list = map.get(row.spent_on) ?? [];
    list.push(row);
    map.set(row.spent_on, list);
  }
  return [...map.entries()]
    .sort(([a], [b]) => (a < b ? 1 : a > b ? -1 : 0))
    .map(([day, list]) => ({ day, rows: list }));
}

/** Diferencia contra el mes anterior, en porcentaje redondeado (null si no hay base). */
export function percentChange(current: number, previous: number): number | null {
  if (previous <= 0) return null;
  return Math.round(((current - previous) / previous) * 100);
}
