'use client';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { EXPENSE_CATEGORIES, type ExpenseCategory } from '@/lib/expenses/categories';
import { type ExpenseInput, expenseInputSchema } from '@/lib/expenses/validators';
import { cn } from '@/lib/utils';
import { zodResolver } from '@/lib/zod-compat';
import { Loader2, Save } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { type ReactElement, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { createExpenseAction, updateExpenseAction } from '../actions';

interface ExpenseSheetProps {
  trigger: ReactElement;
  /** Para editar: el gasto con el monto ya como texto. */
  expense?: { id: string } & ExpenseInput;
  defaultDate: string;
  defaultCategory?: ExpenseCategory;
}

export function ExpenseSheet({
  trigger,
  expense,
  defaultDate,
  defaultCategory,
}: ExpenseSheetProps) {
  const [open, setOpen] = useState(false);
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger render={trigger} />
      <SheetContent
        side="bottom"
        className="max-h-[92dvh] overflow-y-auto pb-[max(1rem,env(safe-area-inset-bottom))] sm:mx-auto sm:max-w-lg sm:rounded-t-2xl"
      >
        <SheetHeader>
          <SheetTitle className="font-display text-2xl">
            {expense ? 'Editar gasto' : 'Cargar gasto'}
          </SheetTitle>
          <SheetDescription>Solo lo ven los admins de la familia.</SheetDescription>
        </SheetHeader>
        {open && (
          <ExpenseForm
            expense={expense}
            defaultDate={defaultDate}
            defaultCategory={defaultCategory}
            onDone={() => setOpen(false)}
          />
        )}
      </SheetContent>
    </Sheet>
  );
}

function ExpenseForm({
  expense,
  defaultDate,
  defaultCategory,
  onDone,
}: Omit<ExpenseSheetProps, 'trigger'> & { onDone(): void }) {
  const router = useRouter();
  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ExpenseInput>({
    resolver: zodResolver(expenseInputSchema),
    defaultValues: expense ?? {
      category: defaultCategory,
      amount: '',
      spent_on: defaultDate,
      description: '',
    },
  });

  async function onSubmit(values: ExpenseInput) {
    const result = expense
      ? await updateExpenseAction(expense.id, values)
      : await createExpenseAction(values);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success(expense ? 'Gasto actualizado.' : 'Gasto cargado.');
    onDone();
    router.refresh();
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      aria-busy={isSubmitting}
      className="flex flex-col gap-5 px-4"
    >
      <fieldset className="flex flex-col gap-5" disabled={isSubmitting}>
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 font-medium text-foreground text-sm">Categoría</legend>
          <Controller
            control={control}
            name="category"
            render={({ field }) => (
              <div className="grid grid-cols-2 gap-2">
                {EXPENSE_CATEGORIES.map((c) => {
                  const selected = field.value === c.key;
                  return (
                    <label
                      key={c.key}
                      className={cn(
                        'flex min-h-11 cursor-pointer items-center rounded-xl border px-3 py-2 text-sm transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring',
                        selected
                          ? 'border-primary bg-primary/10 font-medium text-foreground'
                          : 'border-border/70 text-muted-foreground hover:bg-muted/60',
                      )}
                    >
                      <input
                        type="radio"
                        name={field.name}
                        value={c.key}
                        checked={selected}
                        onChange={() => field.onChange(c.key)}
                        className="sr-only"
                      />
                      {c.label}
                    </label>
                  );
                })}
              </div>
            )}
          />
          {errors.category && <p className="text-destructive text-sm">{errors.category.message}</p>}
        </fieldset>

        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="e-amount">Monto</Label>
            <Input
              id="e-amount"
              inputMode="decimal"
              autoComplete="off"
              placeholder="12.500"
              aria-invalid={!!errors.amount}
              {...register('amount')}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="e-date">Fecha</Label>
            <Input id="e-date" type="date" {...register('spent_on')} />
          </div>
        </div>
        {(errors.amount || errors.spent_on) && (
          <p className="-mt-3 text-destructive text-sm">
            {errors.amount?.message ?? errors.spent_on?.message}
          </p>
        )}

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="e-description">Detalle (opcional)</Label>
          <Input
            id="e-description"
            placeholder="Super del sábado, YPF, cumple de…"
            {...register('description')}
          />
          {errors.description && (
            <p className="text-destructive text-sm">{errors.description.message}</p>
          )}
        </div>
      </fieldset>

      <Button type="submit" disabled={isSubmitting} size="lg">
        {isSubmitting ? (
          <Loader2 className="size-4 animate-spin" aria-hidden />
        ) : (
          <Save className="size-4" aria-hidden />
        )}
        {isSubmitting ? 'Guardando…' : expense ? 'Guardar cambios' : 'Cargar gasto'}
      </Button>
    </form>
  );
}
