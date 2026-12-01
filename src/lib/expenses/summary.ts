import type { ExpenseCategory } from './categories';

export interface ExpenseRow {
  id: string;
  category: ExpenseCategory;
  amount: number;
  spent_on: string;
  description: string | null;
}

export interface CategoryTotal {
  category: ExpenseCategory;
  total: number;
  count: number;
  /** Parte del total del mes, de 0 a 1. */
  share: number;
}

export interface MonthSummary {
  total: number;
  count: number;
  byCategory: CategoryTotal[];
}

const cents = (n: number) => Math.round(n * 100);

/** Total del mes y por categoría, de la que más gastó a la que menos. */
export function summarizeExpenses(rows: readonly ExpenseRow[]): MonthSummary {
  const map = new Map<ExpenseCategory, { cents: number; count: number }>();
  let totalCents = 0;
  for (const row of rows) {
    const c = cents(Number(row.amount));
    totalCents += c;
    const entry = map.get(row.category) ?? { cents: 0, count: 0 };
    entry.cents += c;
    entry.count += 1;
    map.set(row.category, entry);
  }
  const byCategory = [...map.entries()]
    .map(([category, { cents: c, count }]) => ({
      category,
      total: c / 100,
      count,
      share: totalCents > 0 ? c / totalCents : 0,
    }))
    .sort((a, b) => b.total - a.total);
  return { total: totalCents / 100, count: rows.length, byCategory };
}

/** Gastos agrupados por día, del más nuevo al más viejo. */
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
