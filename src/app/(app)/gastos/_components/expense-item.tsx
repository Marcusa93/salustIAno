'use client';

import { Button } from '@/components/ui/button';
import { GROUP_COLOR_VAR, categoryMeta } from '@/lib/expenses/categories';
import { amountInputValue, formatPesos } from '@/lib/expenses/money';
import type { ExpenseRow } from '@/lib/expenses/summary';
import { Loader2, Pencil, Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { toast } from 'sonner';
import { deleteExpenseAction } from '../actions';
import { ExpenseSheet } from './expense-sheet';

export function ExpenseItem({ row }: { row: ExpenseRow }) {
  const meta = categoryMeta(row.category);
  const Icon = meta.Icon;
  const color = GROUP_COLOR_VAR[meta.group];
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [pending, startTransition] = useTransition();
  const income = row.kind === 'ingreso';

  function onDelete() {
    startTransition(async () => {
      const result = await deleteExpenseAction(row.id);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success('Movimiento borrado.');
      router.refresh();
    });
  }

  return (
    <li className="flex items-center gap-3 px-4 py-3">
      <span
        className="grid size-10 shrink-0 place-items-center rounded-2xl"
        style={{ background: `color-mix(in oklch, ${color} 16%, transparent)`, color }}
      >
        <Icon className="size-[1.1rem]" aria-hidden />
      </span>
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-foreground text-sm">{meta.label}</span>
        {row.description && (
          <span className="truncate text-muted-foreground text-xs">{row.description}</span>
        )}
      </div>
      {confirming ? (
        <div className="flex shrink-0 items-center gap-1">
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
            Borrar
          </Button>
        </div>
      ) : (
        <>
          <span className="shrink-0 font-medium text-foreground tabular-nums">
            {income ? '+' : '−'}
            {formatPesos(Number(row.amount))}
          </span>
          <div className="flex shrink-0">
            <ExpenseSheet
              defaultDate={row.spent_on}
              expense={{
                id: row.id,
                kind: row.kind,
                category: row.category,
                amount: amountInputValue(Number(row.amount)),
                spent_on: row.spent_on,
                description: row.description ?? '',
              }}
              trigger={
                <Button type="button" variant="ghost" size="icon-sm" aria-label="Editar movimiento">
                  <Pencil className="size-3.5" aria-hidden />
                </Button>
              }
            />
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="Borrar movimiento"
              onClick={() => setConfirming(true)}
            >
              <Trash2 className="size-3.5" aria-hidden />
            </Button>
          </div>
        </>
      )}
    </li>
  );
}
