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
import {
  type ExpenseCategory,
  GROUP_COLOR_VAR,
  GROUP_LABELS,
  type MoneyGroup,
  type MoneyKind,
  categoriesOf,
  kindOf,
} from '@/lib/expenses/categories';
import { type ExpenseInput, expenseInputSchema } from '@/lib/expenses/validators';
import { cn } from '@/lib/utils';
import { zodResolver } from '@/lib/zod-compat';
import { Loader2, Save } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { type ReactElement, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { toast } from 'sonner';
import { createExpenseAction, updateExpenseAction } from '../actions';

interface ExpenseSheetProps {
  trigger: ReactElement;
  /** Para editar: el movimiento con el monto ya como texto. */
  expense?: { id: string } & ExpenseInput;
  defaultDate: string;
  defaultKind?: MoneyKind;
  defaultCategory?: ExpenseCategory;
}

export function ExpenseSheet({
  trigger,
  expense,
  defaultDate,
  defaultKind = 'gasto',
  defaultCategory,
}: ExpenseSheetProps) {
  const [open, setOpen] = useState(false);
  const kind = expense?.kind ?? defaultKind;
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger render={trigger} />
      <SheetContent
        side="bottom"
        className="max-h-[94dvh] overflow-y-auto pb-[max(1rem,env(safe-area-inset-bottom))] sm:mx-auto sm:max-w-lg sm:rounded-t-[1.75rem]"
      >
        <SheetHeader>
          <SheetTitle className="font-display text-2xl">
            {expense ? 'Editar movimiento' : kind === 'ingreso' ? 'Cargar ingreso' : 'Cargar gasto'}
          </SheetTitle>
          <SheetDescription>Es privado: no lo ve el resto de la familia.</SheetDescription>
        </SheetHeader>
        {open && (
          <ExpenseForm
            expense={expense}
            defaultDate={defaultDate}
            defaultKind={kind}
            defaultCategory={defaultCategory}
            onDone={() => setOpen(false)}
          />
        )}
      </SheetContent>
    </Sheet>
  );
}

function CategoryGrid({
  group,
  value,
  onChange,
  name,
}: {
  group: MoneyGroup;
  value: ExpenseCategory | undefined;
  onChange(key: ExpenseCategory): void;
  name: string;
}) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-1.5 flex items-center gap-1.5 font-medium text-muted-foreground text-xs uppercase tracking-[0.14em]">
        <span
          aria-hidden
          className="size-2 rounded-sm"
          style={{ background: GROUP_COLOR_VAR[group] }}
        />
        {GROUP_LABELS[group]}
      </legend>
      <div className="grid grid-cols-3 gap-2">
        {categoriesOf(group).map(({ key, label, Icon }) => {
          const selected = value === key;
          return (
            <label
              key={key}
              className={cn(
                'flex min-h-[4.25rem] cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl border px-1.5 py-2 text-center text-[11px] leading-tight transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring',
                selected
                  ? 'border-transparent font-medium text-foreground'
                  : 'border-border/70 text-muted-foreground hover:bg-muted/60',
              )}
              style={
                selected
                  ? {
                      background: `color-mix(in oklch, ${GROUP_COLOR_VAR[group]} 16%, transparent)`,
                      boxShadow: `inset 0 0 0 1.5px ${GROUP_COLOR_VAR[group]}`,
                    }
                  : undefined
              }
            >
              <input
                type="radio"
                name={name}
                value={key}
                checked={selected}
                onChange={() => onChange(key)}
                className="sr-only"
              />
              <Icon className="size-5" aria-hidden />
              {label}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

function ExpenseForm({
  expense,
  defaultDate,
  defaultKind,
  defaultCategory,
  onDone,
}: Omit<ExpenseSheetProps, 'trigger'> & { defaultKind: MoneyKind; onDone(): void }) {
  const router = useRouter();
  const {
    register,
    control,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<ExpenseInput>({
    resolver: zodResolver(expenseInputSchema),
    defaultValues: expense ?? {
      kind: defaultKind,
      category:
        defaultCategory && kindOf(defaultCategory) === defaultKind ? defaultCategory : undefined,
      amount: '',
      spent_on: defaultDate,
      description: '',
    },
  });
  const kind = useWatch({ control, name: 'kind' });

  function switchKind(next: MoneyKind) {
    if (next === kind) return;
    setValue('kind', next);
    setValue('category', undefined as unknown as ExpenseCategory);
  }

  async function onSubmit(values: ExpenseInput) {
    const result = expense
      ? await updateExpenseAction(expense.id, values)
      : await createExpenseAction(values);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success(
      expense
        ? 'Movimiento actualizado.'
        : values.kind === 'ingreso'
          ? 'Ingreso cargado.'
          : 'Gasto cargado.',
    );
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
        <fieldset className="grid grid-cols-2 gap-1 rounded-2xl bg-muted p-1">
          <legend className="sr-only">Tipo de movimiento</legend>
          {(['gasto', 'ingreso'] as const).map((k) => (
            <label
              key={k}
              className={cn(
                'flex h-10 cursor-pointer items-center justify-center rounded-xl font-medium text-sm transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring',
                kind === k ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground',
              )}
            >
              <input
                type="radio"
                name="kind"
                value={k}
                checked={kind === k}
                onChange={() => switchKind(k)}
                className="sr-only"
              />
              {k === 'gasto' ? 'Gasto' : 'Ingreso'}
            </label>
          ))}
        </fieldset>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="e-amount">Monto</Label>
          <div className="relative">
            <span className="-translate-y-1/2 pointer-events-none absolute top-1/2 left-4 font-display text-2xl text-muted-foreground">
              $
            </span>
            <Input
              id="e-amount"
              inputMode="decimal"
              autoComplete="off"
              placeholder="12.500"
              aria-invalid={!!errors.amount}
              className="h-14 pl-10 font-display text-2xl tabular-nums"
              {...register('amount')}
            />
          </div>
          {errors.amount && <p className="text-destructive text-sm">{errors.amount.message}</p>}
        </div>

        <Controller
          control={control}
          name="category"
          render={({ field }) => (
            <div className="flex flex-col gap-4">
              {kind === 'ingreso' ? (
                <CategoryGrid
                  group="ingreso"
                  value={field.value}
                  onChange={field.onChange}
                  name={field.name}
                />
              ) : (
                <>
                  <CategoryGrid
                    group="salu"
                    value={field.value}
                    onChange={field.onChange}
                    name={field.name}
                  />
                  <CategoryGrid
                    group="casa"
                    value={field.value}
                    onChange={field.onChange}
                    name={field.name}
                  />
                </>
              )}
            </div>
          )}
        />
        {errors.category && (
          <p className="-mt-3 text-destructive text-sm">{errors.category.message}</p>
        )}

        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="e-date">Fecha</Label>
            <Input id="e-date" type="date" {...register('spent_on')} />
            {errors.spent_on && (
              <p className="text-destructive text-sm">{errors.spent_on.message}</p>
            )}
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="e-description">Detalle</Label>
            <Input
              id="e-description"
              placeholder={kind === 'ingreso' ? 'Opcional' : 'Pampers, YPF…'}
              {...register('description')}
            />
          </div>
        </div>
        {errors.description && (
          <p className="-mt-3 text-destructive text-sm">{errors.description.message}</p>
        )}
      </fieldset>

      <Button type="submit" disabled={isSubmitting} size="lg" className="h-12">
        {isSubmitting ? (
          <Loader2 className="size-4 animate-spin" aria-hidden />
        ) : (
          <Save className="size-4" aria-hidden />
        )}
        {isSubmitting ? 'Guardando…' : expense ? 'Guardar cambios' : 'Guardar'}
      </Button>
    </form>
  );
}
