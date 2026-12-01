import { describe, expect, it } from 'vitest';
import { categoryMeta } from './categories';
import {
  currentMonthKey,
  formatPesos,
  monthLabel,
  monthRange,
  parseAmount,
  parseMonthKey,
  shiftMonth,
  todayIsoAr,
} from './money';
import { groupByDay, percentChange, summarizeExpenses } from './summary';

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

describe('summarizeExpenses', () => {
  const rows = [
    { id: '1', category: 'alquiler', amount: 450000, spent_on: '2026-12-01', description: null },
    { id: '2', category: 'nafta', amount: 30000.5, spent_on: '2026-12-03', description: null },
    { id: '3', category: 'nafta', amount: 19999.5, spent_on: '2026-12-03', description: 'YPF' },
  ] as const;

  it('suma sin errores de coma flotante y ordena por total', () => {
    const summary = summarizeExpenses(rows);
    expect(summary.total).toBe(500000);
    expect(summary.count).toBe(3);
    expect(summary.byCategory.map((c) => [c.category, c.total, c.count])).toEqual([
      ['alquiler', 450000, 1],
      ['nafta', 50000, 2],
    ]);
    expect(summary.byCategory[0]?.share).toBeCloseTo(0.9);
  });

  it('agrupa por día del más nuevo al más viejo', () => {
    expect(groupByDay(rows).map((g) => [g.day, g.rows.length])).toEqual([
      ['2026-12-03', 2],
      ['2026-12-01', 1],
    ]);
  });

  it('un mes vacío da cero', () => {
    expect(summarizeExpenses([])).toEqual({ total: 0, count: 0, byCategory: [] });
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
  });
});
