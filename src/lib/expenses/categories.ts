import type { Database } from '@/types/database';

export type ExpenseCategory = Database['public']['Enums']['expense_category'];

export interface ExpenseCategoryMeta {
  key: ExpenseCategory;
  label: string;
  /** Color de la barra y del ícono (clases de Tailwind). */
  tone: string;
  bar: string;
}

/** En el orden en que aparecen al cargar un gasto. */
export const EXPENSE_CATEGORIES: readonly ExpenseCategoryMeta[] = [
  {
    key: 'alquiler',
    label: 'Alquiler',
    tone: 'bg-indigo-500/12 text-indigo-700 dark:text-indigo-300',
    bar: 'bg-indigo-500',
  },
  {
    key: 'expensas',
    label: 'Expensas',
    tone: 'bg-violet-500/12 text-violet-700 dark:text-violet-300',
    bar: 'bg-violet-500',
  },
  {
    key: 'compras',
    label: 'Compras',
    tone: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-400',
    bar: 'bg-emerald-500',
  },
  {
    key: 'limpieza',
    label: 'Noemí (limpieza)',
    tone: 'bg-teal-500/12 text-teal-700 dark:text-teal-400',
    bar: 'bg-teal-500',
  },
  {
    key: 'ninera',
    label: 'Carla (niñera)',
    tone: 'bg-pink-500/12 text-pink-700 dark:text-pink-400',
    bar: 'bg-pink-500',
  },
  {
    key: 'nafta',
    label: 'Nafta',
    tone: 'bg-amber-500/15 text-amber-700 dark:text-amber-400',
    bar: 'bg-amber-500',
  },
  {
    key: 'auto',
    label: 'Auto',
    tone: 'bg-sky-500/12 text-sky-700 dark:text-sky-400',
    bar: 'bg-sky-500',
  },
  {
    key: 'patente',
    label: 'Patente',
    tone: 'bg-slate-500/15 text-slate-700 dark:text-slate-300',
    bar: 'bg-slate-500',
  },
  {
    key: 'cafe_salidas',
    label: 'Café y salidas',
    tone: 'bg-orange-500/12 text-orange-700 dark:text-orange-400',
    bar: 'bg-orange-500',
  },
  {
    key: 'otros',
    label: 'Otros',
    tone: 'bg-muted text-muted-foreground',
    bar: 'bg-muted-foreground/60',
  },
];

const BY_KEY = new Map(EXPENSE_CATEGORIES.map((c) => [c.key, c]));

export function categoryMeta(key: ExpenseCategory): ExpenseCategoryMeta {
  return BY_KEY.get(key) ?? (EXPENSE_CATEGORIES.at(-1) as ExpenseCategoryMeta);
}

export const EXPENSE_CATEGORY_KEYS = EXPENSE_CATEGORIES.map((c) => c.key) as [
  ExpenseCategory,
  ...ExpenseCategory[],
];
