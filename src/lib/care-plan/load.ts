import 'server-only';

import type { Database } from '@/types/database';
import type { SupabaseClient } from '@supabase/supabase-js';
import { DEFAULT_MENU, DEFAULT_ROUTINE } from './defaults';
import { type Menu, type Routine, menuSchema, routineSchema } from './types';

type Supabase = SupabaseClient<Database>;

export interface CarePlans {
  routine: Routine;
  menu: Menu;
  /** Cuándo se guardó la versión vigente; null si se ve la del PDF. */
  routineSavedAt: string | null;
  menuSavedAt: string | null;
  /**
   * false si la tabla todavía no existe (migración sin aplicar): se ve la
   * versión del PDF y no se puede guardar.
   */
  storageAvailable: boolean;
}

/** Rutina y menú vigentes del bebé, o los del PDF si nadie los editó todavía. */
export async function loadCarePlans(supabase: Supabase, childId: string): Promise<CarePlans> {
  const { data, error } = await supabase
    .from('child_care_plans')
    .select('kind, content, created_at')
    .eq('child_id', childId)
    .is('deleted_at', null)
    .order('created_at', { ascending: false })
    .limit(40);

  const result: CarePlans = {
    routine: DEFAULT_ROUTINE,
    menu: DEFAULT_MENU,
    routineSavedAt: null,
    menuSavedAt: null,
    storageAvailable: !error,
  };

  // La más nueva válida de cada tipo. Una fila que no pasa el schema (por un
  // cambio de formato) se saltea en vez de romper la pantalla.
  for (const row of data ?? []) {
    if (row.kind === 'routine' && !result.routineSavedAt) {
      const parsed = routineSchema.safeParse(row.content);
      if (parsed.success) {
        result.routine = parsed.data;
        result.routineSavedAt = row.created_at;
      }
    } else if (row.kind === 'menu' && !result.menuSavedAt) {
      const parsed = menuSchema.safeParse(row.content);
      if (parsed.success) {
        result.menu = parsed.data;
        result.menuSavedAt = row.created_at;
      }
    }
  }

  return result;
}
