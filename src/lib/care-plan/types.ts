import { z } from 'zod';

/** "HH:MM" en 24 h. */
const timeSchema = z
  .string()
  .trim()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Usá el formato 24 h, por ejemplo 14:45.');

const optionalText = (max: number) => z.string().trim().max(max, `Máximo ${max} caracteres.`);

export const routineItemSchema = z
  .object({
    start: timeSchema,
    /** Fin opcional, para lo que dura un rato (siestas, juegos). */
    end: z.union([timeSchema, z.literal('')]).optional(),
    activity: z.string().trim().min(1, 'Escribí qué toca.').max(160, 'Máximo 160 caracteres.'),
  })
  .refine((item) => !item.end || item.end > item.start, {
    message: 'El fin tiene que ser después del inicio.',
    path: ['end'],
  });

export const routineSchema = z.object({
  wakeTime: timeSchema,
  sleepTime: timeSchema,
  items: z.array(routineItemSchema).min(1, 'Sumá al menos un horario.').max(40),
  notes: optionalText(1200),
});

export const menuDaySchema = z.object({
  /** Nombre del plato: "Papa, zapallo y carne". */
  title: z.string().trim().min(1, 'Poné qué come ese día.').max(80, 'Máximo 80 caracteres.'),
  preparation: optionalText(400),
  fruit: optionalText(80),
});

export const menuSchema = z.object({
  /** "Casi 7 meses": para qué edad se armó. */
  ageLabel: optionalText(40),
  lunchTime: timeSchema,
  fruitTime: z.union([timeSchema, z.literal('')]),
  /** Siempre 7: lunes a domingo. */
  days: z.array(menuDaySchema).length(7),
  notes: optionalText(1200),
});

export type RoutineItem = z.infer<typeof routineItemSchema>;
export type Routine = z.infer<typeof routineSchema>;
export type MenuDay = z.infer<typeof menuDaySchema>;
export type Menu = z.infer<typeof menuSchema>;

export const WEEKDAYS = [
  'Lunes',
  'Martes',
  'Miércoles',
  'Jueves',
  'Viernes',
  'Sábado',
  'Domingo',
] as const;
