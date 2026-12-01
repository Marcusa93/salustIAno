const AR_TZ = 'America/Argentina/Buenos_Aires';

const MONTHS = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
] as const;

/**
 * Lee un monto como lo escribe alguien en Argentina: "12.500", "12500,50",
 * "$ 1.200". Devuelve null si no es un número positivo.
 *
 * Regla: la coma es decimal. Un punto seguido de exactamente 3 dígitos es de
 * miles ("12.500"); si no, es decimal ("12.5").
 */
export function parseAmount(raw: string): number | null {
  let text = raw.replace(/[$\s]/g, '');
  if (!text) return null;
  if (text.includes(',')) {
    text = text.replace(/\./g, '').replace(',', '.');
  } else if (/^\d{1,3}(\.\d{3})+$/.test(text)) {
    text = text.replace(/\./g, '');
  }
  if (!/^\d+(\.\d{1,2})?$/.test(text)) return null;
  const value = Number(text);
  return Number.isFinite(value) && value > 0 ? Math.round(value * 100) / 100 : null;
}

const pesos = new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: 'ARS',
  maximumFractionDigits: 0,
});
const pesosConCentavos = new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: 'ARS',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** "$ 12.500", o "$ 12.500,50" si hay centavos. */
export function formatPesos(value: number): string {
  return Number.isInteger(value) ? pesos.format(value) : pesosConCentavos.format(value);
}

/** Monto para precargar el input al editar: "12500" o "12500,5". */
export function amountInputValue(value: number): string {
  return String(value).replace('.', ',');
}

/** Hoy en Argentina, "YYYY-MM-DD". */
export function todayIsoAr(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: AR_TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}

/** "YYYY-MM" válido, o null. */
export function parseMonthKey(raw: string | undefined | null): string | null {
  if (!raw || !/^\d{4}-(0[1-9]|1[0-2])$/.test(raw)) return null;
  return raw;
}

export function currentMonthKey(now: Date = new Date()): string {
  return todayIsoAr(now).slice(0, 7);
}

export function shiftMonth(key: string, delta: number): string {
  const [y, m] = key.split('-').map(Number) as [number, number];
  const index = y * 12 + (m - 1) + delta;
  const year = Math.floor(index / 12);
  const month = (index % 12) + 1;
  return `${year}-${String(month).padStart(2, '0')}`;
}

/** Primer día del mes y primer día del mes siguiente (para `gte` / `lt`). */
export function monthRange(key: string): { from: string; to: string } {
  return { from: `${key}-01`, to: `${shiftMonth(key, 1)}-01` };
}

/** Los `count` meses que terminan en `key`, del más viejo al más nuevo. */
export function monthsEnding(key: string, count: number): string[] {
  return Array.from({ length: count }, (_, i) => shiftMonth(key, i - count + 1));
}

/** "dic" (o "dic 25" si no es del año de `currentKey`). */
export function shortMonthLabel(key: string, currentKey?: string): string {
  const [y, m] = key.split('-').map(Number) as [number, number];
  const name = (MONTHS[m - 1] ?? '').slice(0, 3);
  const sameYear = !currentKey || currentKey.slice(0, 4) === key.slice(0, 4);
  return sameYear ? name : `${name} ${String(y).slice(2)}`;
}

/** "$ 1,2 M", "$ 350 mil", "$ 900": para ejes y etiquetas chicas. */
export function compactPesos(value: number): string {
  const abs = Math.abs(value);
  const sign = value < 0 ? '-' : '';
  if (abs >= 1_000_000) {
    return `${sign}$ ${(abs / 1_000_000).toLocaleString('es-AR', { maximumFractionDigits: 1 })} M`;
  }
  if (abs >= 1_000) {
    return `${sign}$ ${Math.round(abs / 1_000).toLocaleString('es-AR')} mil`;
  }
  return `${sign}$ ${Math.round(abs).toLocaleString('es-AR')}`;
}

/** "diciembre de 2026". */
export function monthLabel(key: string): string {
  const [y, m] = key.split('-').map(Number) as [number, number];
  return `${MONTHS[m - 1]} de ${y}`;
}

/** "lunes 1" a partir de "2026-12-01". */
export function dayLabel(isoDate: string): string {
  const date = new Date(`${isoDate}T12:00:00-03:00`);
  return new Intl.DateTimeFormat('es-AR', {
    timeZone: AR_TZ,
    weekday: 'long',
    day: 'numeric',
  }).format(date);
}
