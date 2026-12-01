import type { Database } from '@/types/database';
import {
  Apple,
  Baby,
  Blocks,
  Briefcase,
  Building2,
  Car,
  CircleEllipsis,
  Coffee,
  Droplets,
  FileText,
  Fuel,
  Gift,
  House,
  type LucideIcon,
  Milk,
  Pill,
  RotateCcw,
  Scale,
  Shirt,
  ShoppingCart,
  Sparkles,
  Stethoscope,
  Store,
  Zap,
} from 'lucide-react';

export type ExpenseCategory = Database['public']['Enums']['expense_category'];
export type MoneyKind = 'gasto' | 'ingreso';
/** Casa y Salu son gastos; ingreso es todo lo que entra. */
export type MoneyGroup = 'casa' | 'salu' | 'ingreso';

export interface ExpenseCategoryMeta {
  key: ExpenseCategory;
  label: string;
  group: MoneyGroup;
  Icon: LucideIcon;
}

/** En el orden en que aparecen al cargar. */
export const EXPENSE_CATEGORIES: readonly ExpenseCategoryMeta[] = [
  // Casa
  { key: 'alquiler', label: 'Alquiler', group: 'casa', Icon: House },
  { key: 'expensas', label: 'Expensas', group: 'casa', Icon: Building2 },
  { key: 'servicios', label: 'Luz, gas e internet', group: 'casa', Icon: Zap },
  { key: 'compras', label: 'Súper y compras', group: 'casa', Icon: ShoppingCart },
  { key: 'limpieza', label: 'Noemí (limpieza)', group: 'casa', Icon: Sparkles },
  { key: 'nafta', label: 'Nafta', group: 'casa', Icon: Fuel },
  { key: 'auto', label: 'Auto', group: 'casa', Icon: Car },
  { key: 'patente', label: 'Patente', group: 'casa', Icon: FileText },
  { key: 'cafe_salidas', label: 'Café y salidas', group: 'casa', Icon: Coffee },
  { key: 'otros', label: 'Otros de la casa', group: 'casa', Icon: CircleEllipsis },
  // Salu
  { key: 'ninera', label: 'Carla (niñera)', group: 'salu', Icon: Baby },
  { key: 'leche', label: 'Leche y fórmula', group: 'salu', Icon: Milk },
  { key: 'panales', label: 'Pañales', group: 'salu', Icon: Droplets },
  { key: 'farmacia', label: 'Farmacia', group: 'salu', Icon: Pill },
  { key: 'pediatra', label: 'Pediatra y estudios', group: 'salu', Icon: Stethoscope },
  { key: 'comida_salu', label: 'Comida de Salu', group: 'salu', Icon: Apple },
  { key: 'ropa_salu', label: 'Ropa', group: 'salu', Icon: Shirt },
  { key: 'juguetes', label: 'Juguetes', group: 'salu', Icon: Blocks },
  { key: 'otros_salu', label: 'Otros de Salu', group: 'salu', Icon: CircleEllipsis },
  // Ingresos
  { key: 'sueldo', label: 'Sueldo', group: 'ingreso', Icon: Briefcase },
  { key: 'honorarios', label: 'Honorarios', group: 'ingreso', Icon: Scale },
  { key: 'negocio', label: 'Negocio', group: 'ingreso', Icon: Store },
  { key: 'reintegro', label: 'Reintegros', group: 'ingreso', Icon: RotateCcw },
  { key: 'regalo', label: 'Regalos', group: 'ingreso', Icon: Gift },
  { key: 'otro_ingreso', label: 'Otros ingresos', group: 'ingreso', Icon: CircleEllipsis },
];

const BY_KEY = new Map(EXPENSE_CATEGORIES.map((c) => [c.key, c]));

export function categoryMeta(key: ExpenseCategory): ExpenseCategoryMeta {
  return BY_KEY.get(key) ?? (BY_KEY.get('otros') as ExpenseCategoryMeta);
}

export function groupOf(key: ExpenseCategory): MoneyGroup {
  return categoryMeta(key).group;
}

export function kindOf(key: ExpenseCategory): MoneyKind {
  return groupOf(key) === 'ingreso' ? 'ingreso' : 'gasto';
}

export function categoriesOf(group: MoneyGroup): ExpenseCategoryMeta[] {
  return EXPENSE_CATEGORIES.filter((c) => c.group === group);
}

export const EXPENSE_CATEGORY_KEYS = EXPENSE_CATEGORIES.map((c) => c.key) as [
  ExpenseCategory,
  ...ExpenseCategory[],
];

export const GROUP_LABELS: Record<MoneyGroup, string> = {
  casa: 'Casa',
  salu: 'Salu',
  ingreso: 'Ingresos',
};

/**
 * Color de cada grupo en los gráficos: variables CSS (globals.css) con un
 * paso para claro y otro para oscuro, validados para daltonismo
 * (paleta de referencia de dataviz, ranuras 1 a 3).
 */
export const GROUP_COLOR_VAR: Record<MoneyGroup, string> = {
  casa: 'var(--money-casa)',
  salu: 'var(--money-salu)',
  ingreso: 'var(--money-ingreso)',
};
