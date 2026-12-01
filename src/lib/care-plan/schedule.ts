import type { Routine, RoutineItem } from './types';

const AR_TZ = 'America/Argentina/Buenos_Aires';

/** Cuánto se considera que "está pasando" algo que no tiene fin (una toma, el baño). */
const POINT_ITEM_MINUTES = 30;

export type RoutineKind =
  | 'wake'
  | 'bottle'
  | 'nap'
  | 'meal'
  | 'fruit'
  | 'med'
  | 'bath'
  | 'play'
  | 'sleep'
  | 'other';

function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '');
}

/**
 * De qué se trata cada horario, para elegir el ícono. Se deduce del texto
 * (así nadie tiene que elegir un tipo al editar). El orden importa:
 * "Juegos y mamadera" es juego, "Despertar y mamadera" es despertar.
 */
export function routineKind(activity: string): RoutineKind {
  const t = normalize(activity);
  if (t.includes('siesta')) return 'nap';
  if (/sueno nocturno|a dormir|noche/.test(t)) return 'sleep';
  if (t.includes('despert')) return 'wake';
  if (/almuerzo|desayuno|merienda|cena|comida|papilla/.test(t)) return 'meal';
  if (t.includes('fruta')) return 'fruit';
  if (/hierro|vitamina|remedio|gotas|medicamento/.test(t)) return 'med';
  if (/bano|pijama/.test(t)) return 'bath';
  if (/juego|jugar|paseo/.test(t)) return 'play';
  if (/mamadera|teta|toma|leche|formula/.test(t)) return 'bottle';
  return 'other';
}

export function toMinutes(time: string): number {
  const [h, m] = time.split(':').map(Number);
  return (h ?? 0) * 60 + (m ?? 0);
}

/** Minutos desde la medianoche y día de la semana (0 = lunes) en Argentina. */
export function arNowParts(date: Date = new Date()): { minutes: number; weekdayIndex: number } {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: AR_TZ,
    hour: '2-digit',
    minute: '2-digit',
    weekday: 'short',
    hourCycle: 'h23',
  }).formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  const order = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  return {
    minutes: Number(get('hour')) * 60 + Number(get('minute')),
    weekdayIndex: Math.max(0, order.indexOf(get('weekday'))),
  };
}

export interface RoutineMoment {
  /** Lo que está pasando ahora, si algo coincide con la hora. */
  now: RoutineItem | null;
  /** Lo próximo de la rutina. */
  next: RoutineItem | null;
  /** El próximo es mañana (ya pasó lo último del día). */
  nextIsTomorrow: boolean;
  /** Minutos que faltan para lo próximo. */
  minutesToNext: number | null;
  /** Es de noche: entre la hora de dormir y la de despertar. */
  night: boolean;
}

export function sortedItems(routine: Routine): RoutineItem[] {
  return [...routine.items].sort((a, b) => toMinutes(a.start) - toMinutes(b.start));
}

/** Qué toca ahora y qué sigue, según la hora (en minutos desde la medianoche). */
export function routineMoment(routine: Routine, nowMinutes: number): RoutineMoment {
  const items = sortedItems(routine);
  const sleep = toMinutes(routine.sleepTime);
  const wake = toMinutes(routine.wakeTime);
  const night =
    sleep > wake
      ? nowMinutes >= sleep || nowMinutes < wake
      : nowMinutes >= sleep && nowMinutes < wake;

  let now: RoutineItem | null = null;
  items.forEach((item, i) => {
    const start = toMinutes(item.start);
    const following = items[i + 1];
    const nextStart = following ? toMinutes(following.start) : Number.POSITIVE_INFINITY;
    const end = item.end ? toMinutes(item.end) : Math.min(start + POINT_ITEM_MINUTES, nextStart);
    if (nowMinutes >= start && nowMinutes < end) now = item;
  });

  const upcoming = items.find((item) => toMinutes(item.start) > nowMinutes) ?? null;
  const next = upcoming ?? items[0] ?? null;
  const nextIsTomorrow = !upcoming && next !== null;
  const minutesToNext = next
    ? toMinutes(next.start) - nowMinutes + (nextIsTomorrow ? 24 * 60 : 0)
    : null;

  return { now, next, nextIsTomorrow, minutesToNext, night };
}

/** "en 25 min", "en 1 h 10 min". */
export function inMinutesLabel(minutes: number): string {
  if (minutes < 60) return `en ${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m === 0 ? `en ${h} h` : `en ${h} h ${m} min`;
}

/** "09:15–10:00" o "14:45". */
export function itemTimeLabel(item: RoutineItem): string {
  return item.end ? `${item.start}–${item.end}` : item.start;
}
