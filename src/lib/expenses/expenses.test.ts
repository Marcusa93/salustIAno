import { describe, expect, it } from 'vitest';
import { categoryMeta, groupOf, kindOf } from './categories';
import {
  compactPesos,
  currentMonthKey,
  formatPesos,
  monthLabel,
  monthRange,
  monthsEnding,
  parseAmount,
  parseMonthKey,
  shiftMonth,
  shortMonthLabel,
  todayIsoAr,
} from './money';
import {
  cumulativeByDay,
  daysInMonth,
  groupByDay,
  monthlySeries,
  percentChange,
  summarizeMonth,
} from './summary';
import { expenseInputSchema } from './validators';

describe('parseAmount', () => {
  it.each([
    ['12500', 12500],
    ['12.500', 12500],
    ['1.250.000', 1250000],
    ['12500,50', 12500.5],
    ['12.500,5', 12500.5],
    ['$ 3.200', 3200],
    ['99.9', 99.9],
    ['0,99', 0.99],
  ])('"%s" → %s', (raw, value) => {
    expect(parseAmount(raw)).toBe(value);
  });

  it.each(['', '0', '-500', 'abc', '12,345,6', '1.2.3'])('"%s" no es un monto', (raw) => {
    expect(parseAmount(raw)).toBeNull();
  });
});

describe('meses', () => {
  it('cruza el año hacia adelante y hacia atrás', () => {
    expect(shiftMonth('2026-12', 1)).toBe('2027-01');
    expect(shiftMonth('2027-01', -1)).toBe('2026-12');
    expect(shiftMonth('2026-03', -14)).toBe('2025-01');
  });

  it('arma el rango del mes para filtrar por fecha', () => {
    expect(monthRange('2026-12')).toEqual({ from: '2026-12-01', to: '2027-01-01' });
  });

  it('valida la clave del mes', () => {
    expect(parseMonthKey('2026-12')).toBe('2026-12');
    expect(parseMonthKey('2026-13')).toBeNull();
    expect(parseMonthKey('hola')).toBeNull();
    expect(parseMonthKey(undefined)).toBeNull();
  });

  it('usa la fecha de Argentina', () => {
    // 01/12 02:00 UTC todavía es 30/11 en Argentina.
    const date = new Date('2026-12-01T02:00:00Z');
    expect(todayIsoAr(date)).toBe('2026-11-30');
    expect(currentMonthKey(date)).toBe('2026-11');
  });

  it('nombra el mes en castellano', () => {
    expect(monthLabel('2026-12')).toBe('diciembre de 2026');
  });
});

describe('summarizeMonth', () => {
  const rows = [
    {
      id: '1',
      kind: 'gasto',
      category: 'alquiler',
      amount: 450000,
      spent_on: '2026-12-01',
      description: null,
    },
    {
      id: '2',
      kind: 'gasto',
      category: 'leche',
      amount: 30000.5,
      spent_on: '2026-12-03',
      description: null,
    },
    {
      id: '3',
      kind: 'gasto',
      category: 'panales',
      amount: 19999.5,
      spent_on: '2026-12-03',
      description: 'Pampers',
    },
    {
      id: '4',
      kind: 'gasto',
      category: 'ninera',
      amount: 100000,
      spent_on: '2026-12-05',
      description: null,
    },
    {
      id: '5',
      kind: 'ingreso',
      category: 'sueldo',
      amount: 900000,
      spent_on: '2026-12-05',
      description: null,
    },
  ] as const;

  it('separa ingresos, gastos, casa y Salu sin errores de coma flotante', () => {
    const s = summarizeMonth(rows);
    expect(s.income).toBe(900000);
    expect(s.expense).toBe(600000);
    expect(s.balance).toBe(300000);
    expect(s.salu).toBe(150000);
    expect(s.casa).toBe(450000);
  });

  it('ordena los gastos por categoría y no mezcla ingresos', () => {
    const s = summarizeMonth(rows);
    expect(s.byCategory.map((c) => [c.category, c.group])).toEqual([
      ['alquiler', 'casa'],
      ['ninera', 'salu'],
      ['leche', 'salu'],
      ['panales', 'salu'],
    ]);
    expect(s.byCategory[0]?.share).toBeCloseTo(0.75);
    expect(s.incomeByCategory.map((c) => c.category)).toEqual(['sueldo']);
  });

  it('agrupa por día del más nuevo al más viejo', () => {
    expect(groupByDay(rows).map((g) => [g.day, g.rows.length])).toEqual([
      ['2026-12-05', 2],
      ['2026-12-03', 2],
      ['2026-12-01', 1],
    ]);
  });

  it('un mes vacío da cero', () => {
    const s = summarizeMonth([]);
    expect([s.income, s.expense, s.balance, s.casa, s.salu]).toEqual([0, 0, 0, 0, 0]);
  });

  it('arma la serie de meses con los vacíos en cero', () => {
    const series = monthlySeries(rows, ['2026-11', '2026-12']);
    expect(series).toEqual([
      { month: '2026-11', income: 0, casa: 0, salu: 0 },
      { month: '2026-12', income: 900000, casa: 450000, salu: 150000 },
    ]);
  });

  it('acumula el gasto por día y corta en el día de hoy', () => {
    const cum = cumulativeByDay(rows, '2026-12', 4);
    expect(cum).toHaveLength(31);
    expect(cum.slice(0, 5)).toEqual([450000, 450000, 500000, 500000, null]);
  });
});

describe('categorías', () => {
  it('cada categoría sabe si es gasto o ingreso y su grupo', () => {
    expect(groupOf('ninera')).toBe('salu');
    expect(groupOf('nafta')).toBe('casa');
    expect(kindOf('sueldo')).toBe('ingreso');
    expect(kindOf('leche')).toBe('gasto');
  });
});

describe('validación', () => {
  const base = { amount: '1.000', spent_on: '2026-12-01', description: '' };
  it('no deja cargar un ingreso con categoría de gasto', () => {
    expect(
      expenseInputSchema.safeParse({ ...base, kind: 'ingreso', category: 'leche' }).success,
    ).toBe(false);
    expect(
      expenseInputSchema.safeParse({ ...base, kind: 'gasto', category: 'leche' }).success,
    ).toBe(true);
    expect(
      expenseInputSchema.safeParse({ ...base, kind: 'ingreso', category: 'sueldo' }).success,
    ).toBe(true);
  });
});

describe('meses', () => {
  it('arma los últimos meses en orden', () => {
    expect(monthsEnding('2027-02', 4)).toEqual(['2026-11', '2026-12', '2027-01', '2027-02']);
    expect(shortMonthLabel('2026-12', '2027-02')).toBe('dic 26');
    expect(shortMonthLabel('2027-01', '2027-02')).toBe('ene');
    expect(daysInMonth('2028-02')).toBe(29);
  });

  it('abrevia montos para ejes', () => {
    expect(compactPesos(1_250_000)).toBe('$ 1,3 M');
    expect(compactPesos(350_400)).toBe('$ 350 mil');
    expect(compactPesos(900)).toBe('$ 900');
  });
});

describe('percentChange', () => {
  it('compara con el mes anterior', () => {
    expect(percentChange(110, 100)).toBe(10);
    expect(percentChange(50, 100)).toBe(-50);
    expect(percentChange(100, 0)).toBeNull();
  });
});

describe('formato', () => {
  it('muestra pesos argentinos', () => {
    expect(formatPesos(12500).replace(/\s/g, ' ')).toBe('$ 12.500');
    expect(formatPesos(12500.5).replace(/\s/g, ' ')).toBe('$ 12.500,50');
  });

  it('nombra las categorías como las pidió Marco', () => {
    expect(categoryMeta('ninera').label).toBe('Carla (niñera)');
    expect(categoryMeta('limpieza').label).toBe('Noemí (limpieza)');
    expect(categoryMeta('panales').label).toBe('Pañales');
  });
});
