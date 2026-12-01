import 'server-only';

import type { FamilyRole } from '@/lib/family-permissions';
import { cache } from 'react';
import { createClient } from './server';

export interface CurrentMembership {
  userId: string;
  role: FamilyRole;
  familyGroupId: string;
  /** Está en family_expense_viewers: ve y carga los gastos. */
  canViewExpenses: boolean;
}

/**
 * Rol y familia del usuario logueado. Cacheado por request: el layout y la
 * página lo pueden pedir sin duplicar la consulta. null si no hay sesión o
 * membresía.
 */
export const getCurrentMembership = cache(async (): Promise<CurrentMembership | null> => {
  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) return null;
  const { data } = await supabase
    .from('family_memberships')
    .select('role, family_group_id')
    .eq('user_id', userData.user.id)
    .is('deleted_at', null)
    .maybeSingle();
  if (!data) return null;
  // Si la tabla todavía no existe (migración sin aplicar), nadie ve gastos.
  const { data: viewer } = await supabase
    .from('family_expense_viewers')
    .select('user_id')
    .eq('family_group_id', data.family_group_id)
    .eq('user_id', userData.user.id)
    .maybeSingle();
  return {
    userId: userData.user.id,
    role: data.role,
    familyGroupId: data.family_group_id,
    canViewExpenses: Boolean(viewer),
  };
});
