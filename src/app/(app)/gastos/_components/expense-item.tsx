'use client';

import { Button } from '@/components/ui/button';
import { categoryMeta } from '@/lib/expenses/categories';
import { amountInputValue, formatPesos } from '@/lib/expenses/money';
import type { ExpenseRow } from '@/lib/expenses/summary';
import { cn } from '@/lib/utils';
import { Loader2, Pencil, Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { toast } from 'sonner';
import { deleteExpenseAction } from '../actions';
import { ExpenseSheet } from './expense-sheet';

export function ExpenseItem({ row }: { row: ExpenseRow }) {
  const meta = categoryMeta(row.category);
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [pending, startTransition] = useTransition();

  function onDelete() {
    startTransition(async () => {
      const result = await deleteExpenseAction(row.id);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success('Gasto borrado.');
      router.refresh();
    });
  }

  return (
    <li className="flex flex-col gap-2 px-4 py-3">
      <div className="flex items-center gap-3">
        <span className={cn('shrink-0 rounded-full px-2.5 py-1 font-medium text-xs', meta.tone)}>
          {meta.label}
        </span>
        <span className="min-w-0 flex-1 truncate text-muted-foreground text-sm">
          {row.description ?? ''}
        </span>
        <span className="shrink-0 font-medium text-foreground tabular-nums">
          {formatPesos(Number(row.amount))}
        </span>
      </div>
      <div className="flex justify-end gap-1">
        {confirming ? (
          <>
            <span className="self-center pr-1 text-muted-foreground text-xs">¿Borrarlo?</span>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setConfirming(false)}
              disabled={pending}
            >
              No
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={onDelete}
              disabled={pending}
            >
              {pending && <Loader2 className="size-3.5 animate-spin" aria-hidden />}
              Sí, borrar
            </Button>
          </>
        ) : (
          <>
            <ExpenseSheet
              defaultDate={row.spent_on}
              expense={{
                id: row.id,
                category: row.category,
                amount: amountInputValue(Number(row.amount)),
                spent_on: row.spent_on,
                description: row.description ?? '',
              }}
              trigger={
                <Button type="button" variant="ghost" size="sm" aria-label="Editar gasto">
                  <Pencil className="size-3.5" aria-hidden />
                  Editar
                </Button>
              }
            />
            <Button
              type="button"
              variant="ghost"
              size="sm"
              aria-label="Borrar gasto"
              onClick={() => setConfirming(true)}
            >
              <Trash2 className="size-3.5" aria-hidden />
            </Button>
          </>
        )}
      </div>
    </li>
  );
}
