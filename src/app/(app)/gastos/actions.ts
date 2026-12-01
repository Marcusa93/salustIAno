'use server';

import { parseAmount } from '@/lib/expenses/money';
import { type ExpenseInput, expenseInputSchema } from '@/lib/expenses/validators';
import { getCurrentMembership } from '@/lib/supabase/current-membership';
import { createClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';

export type ExpenseActionResult = { ok: true } | { ok: false; error: string };

function dbError(error: { code?: string } | null): ExpenseActionResult {
  if (error?.code === '42P01' || error?.code === 'PGRST205') {
    return { ok: false, error: 'Falta activar Gastos en la base. Avisale a Marco.' };
  }
  if (error?.code === '42501') {
    return { ok: false, error: 'Solo los admins de la familia pueden cargar gastos.' };
  }
  return { ok: false, error: 'No pudimos guardar el gasto. Probá de nuevo.' };
}

async function adminContext() {
  const membership = await getCurrentMembership();
  if (!membership) return { error: 'La sesión venció. Volvé a entrar.' } as const;
  if (membership.role !== 'admin') {
    return { error: 'Solo los admins de la familia pueden ver y cargar gastos.' } as const;
  }
  return { membership, supabase: await createClient() } as const;
}

function toRow(input: ExpenseInput) {
  const parsed = expenseInputSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? 'Revisá los datos.' } as const;
  }
  const amount = parseAmount(parsed.data.amount);
  if (amount === null) return { error: 'Poné un monto mayor a cero.' } as const;
  return {
    row: {
      category: parsed.data.category,
      amount,
      spent_on: parsed.data.spent_on,
      description: parsed.data.description || null,
    },
  } as const;
}

export async function createExpenseAction(input: ExpenseInput): Promise<ExpenseActionResult> {
  const data = toRow(input);
  if (data.error !== undefined) return { ok: false, error: data.error };
  const ctx = await adminContext();
  if (ctx.error !== undefined) return { ok: false, error: ctx.error };

  const { error } = await ctx.supabase.from('family_expenses').insert({
    ...data.row,
    family_group_id: ctx.membership.familyGroupId,
    created_by: ctx.membership.userId,
  });
  if (error) return dbError(error);
  revalidatePath('/gastos');
  return { ok: true };
}

export async function updateExpenseAction(
  id: string,
  input: ExpenseInput,
): Promise<ExpenseActionResult> {
  const data = toRow(input);
  if (data.error !== undefined) return { ok: false, error: data.error };
  const ctx = await adminContext();
  if (ctx.error !== undefined) return { ok: false, error: ctx.error };

  const { error, count } = await ctx.supabase
    .from('family_expenses')
    .update(data.row, { count: 'exact' })
    .eq('id', id)
    .is('deleted_at', null);
  if (error) return dbError(error);
  if (count === 0) return { ok: false, error: 'Ese gasto ya no existe.' };
  revalidatePath('/gastos');
  return { ok: true };
}

/** Borrado lógico: queda en la auditoría. */
export async function deleteExpenseAction(id: string): Promise<ExpenseActionResult> {
  const ctx = await adminContext();
  if (ctx.error !== undefined) return { ok: false, error: ctx.error };

  const { error } = await ctx.supabase
    .from('family_expenses')
    .update({ deleted_at: new Date().toISOString() })
    .eq('id', id)
    .is('deleted_at', null);
  if (error) return dbError(error);
  revalidatePath('/gastos');
  return { ok: true };
}
