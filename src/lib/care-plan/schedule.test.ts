import { describe, expect, it } from 'vitest';
import { DEFAULT_MENU, DEFAULT_ROUTINE } from './defaults';
import { arNowParts, inMinutesLabel, routineKind, routineMoment, toMinutes } from './schedule';
import { menuSchema, routineSchema } from './types';

describe('defaults', () => {
  it('la rutina y el menú del PDF pasan la validación', () => {
    expect(routineSchema.safeParse(DEFAULT_ROUTINE).success).toBe(true);
    expect(menuSchema.safeParse(DEFAULT_MENU).success).toBe(true);
  });
});

describe('routineKind', () => {
  it.each([
    ['Despertar y mamadera.', 'wake'],
    ['Mamadera según demanda.', 'bottle'],
    ['Primera siesta.', 'nap'],
    ['Almuerzo y unos sorbitos de agua.', 'meal'],
    ['Fruta opcional, según apetito.', 'fruit'],
    ['Hierro (solo si está indicado).', 'med'],
    ['Juegos y mamadera según demanda.', 'play'],
    ['Baño, pijama y luces bajas.', 'bath'],
    ['Sueño nocturno.', 'sleep'],
    ['Visita de la abuela', 'other'],
  ])('%s → %s', (text, kind) => {
    expect(routineKind(text)).toBe(kind);
  });
});

describe('routineMoment', () => {
  const at = (hhmm: string) => routineMoment(DEFAULT_ROUTINE, toMinutes(hhmm));

  it('durante una siesta con horario de fin, la siesta es lo de ahora', () => {
    const m = at('12:45');
    expect(m.now?.activity).toBe('Segunda siesta.');
    expect(m.next?.start).toBe('13:30');
    expect(m.minutesToNext).toBe(45);
  });

  it('una toma sin fin cuenta como "ahora" hasta lo siguiente', () => {
    expect(at('09:05').now?.start).toBe('09:00');
    expect(at('09:15').now?.start).toBe('09:15');
  });

  it('entre horarios no hay nada "ahora"', () => {
    const m = at('10:20');
    expect(m.now).toBeNull();
    expect(m.next?.start).toBe('11:00');
  });

  it('de noche el próximo es el despertar de mañana', () => {
    const m = at('23:00');
    expect(m.night).toBe(true);
    expect(m.next?.start).toBe('07:00');
    expect(m.nextIsTomorrow).toBe(true);
    expect(m.minutesToNext).toBe(8 * 60);
  });

  it('de madrugada el próximo es el despertar del mismo día', () => {
    const m = at('05:30');
    expect(m.night).toBe(true);
    expect(m.nextIsTomorrow).toBe(false);
    expect(m.minutesToNext).toBe(90);
  });
});

describe('arNowParts', () => {
  it('usa la hora de Argentina sin importar la del servidor', () => {
    // Martes 01/12/2026 02:30 UTC = lunes 30/11 23:30 en Argentina.
    expect(arNowParts(new Date('2026-12-01T02:30:00Z'))).toEqual({
      minutes: 23 * 60 + 30,
      weekdayIndex: 0,
    });
    // Martes 01/12/2026 15:00 UTC = martes 12:00 en Argentina.
    expect(arNowParts(new Date('2026-12-01T15:00:00Z'))).toEqual({
      minutes: 12 * 60,
      weekdayIndex: 1,
    });
  });
});

describe('inMinutesLabel', () => {
  it('formatea minutos y horas', () => {
    expect(inMinutesLabel(25)).toBe('en 25 min');
    expect(inMinutesLabel(60)).toBe('en 1 h');
    expect(inMinutesLabel(70)).toBe('en 1 h 10 min');
  });
});
