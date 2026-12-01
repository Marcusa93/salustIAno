'use server';

import { sortedItems } from '@/lib/care-plan/schedule';
import { type Menu, type Routine, menuSchema, routineSchema } from '@/lib/care-plan/types';
import { createClient } from '@/lib/supabase/server';
import type { Json } from '@/types/database';
import { revalidatePath } from 'next/cache';

export type SavePlanResult = { ok: true } | { ok: false; error: string };

async function insertPlan(kind: 'routine' | 'menu', content: Json): Promise<SavePlanResult> {
  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) return { ok: false, error: 'La sesión venció. Volvé a entrar.' };

  const { data: child } = await supabase
    .from('child_profiles')
    .select('id')
    .is('deleted_at', null)
    .order('created_at', { ascending: true })
    .limit(1)
    .maybeSingle();
  if (!child) return { ok: false, error: 'Todavía no hay un perfil de bebé.' };

  const { error } = await supabase.from('child_care_plans').insert({
    child_id: child.id,
    kind,
    content,
    created_by: userData.user.id,
  });

  if (error) {
    // 42P01 / PGRST205: la migración todavía no se aplicó.
    if (error.code === '42P01' || error.code === 'PGRST205') {
      return {
        ok: false,
        error: 'Falta activar la rutina en la base. Avisale a Marco.',
      };
    }
    if (error.code === '42501') {
      return { ok: false, error: 'Solo los cuidadores y los admins pueden cambiarla.' };
    }
    return { ok: false, error: 'No pudimos guardar. Probá de nuevo.' };
  }

  revalidatePath('/rutina');
  revalidatePath('/home');
  return { ok: true };
}

export async function saveRoutineAction(input: Routine): Promise<SavePlanResult> {
  const parsed = routineSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Revisá los horarios.' };
  }
  // Se guarda ordenada por hora, y sin "end" vacío.
  const routine: Routine = {
    ...parsed.data,
    items: sortedItems(parsed.data).map(({ start, end, activity }) =>
      end ? { start, end, activity } : { start, activity },
    ),
  };
  return insertPlan('routine', routine as unknown as Json);
}

export async function saveMenuAction(input: Menu): Promise<SavePlanResult> {
  const parsed = menuSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Revisá el menú.' };
  }
  return insertPlan('menu', parsed.data as unknown as Json);
}
