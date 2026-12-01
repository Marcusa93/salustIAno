'use client';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { type Routine, routineSchema } from '@/lib/care-plan/types';
import { zodResolver } from '@/lib/zod-compat';
import { Loader2, Plus, Save, Trash2 } from 'lucide-react';
import type { Route } from 'next';
import { useRouter } from 'next/navigation';
import { useFieldArray, useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { saveRoutineAction } from '../actions';

export function RoutineForm({ initial }: { initial: Routine }) {
  const router = useRouter();
  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Routine>({
    resolver: zodResolver(routineSchema),
    defaultValues: {
      ...initial,
      items: initial.items.map((item) => ({ ...item, end: item.end ?? '' })),
    },
  });
  const { fields, append, remove } = useFieldArray({ control, name: 'items' });

  async function onSubmit(values: Routine) {
    const result = await saveRoutineAction(values);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success('Rutina guardada.');
    router.push('/rutina' as Route);
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      aria-busy={isSubmitting}
      className="flex flex-col gap-6"
    >
      <fieldset className="flex flex-col gap-6" disabled={isSubmitting}>
        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="r-wake">Se despierta</Label>
            <Input id="r-wake" type="time" {...register('wakeTime')} />
            {errors.wakeTime && (
              <p className="text-destructive text-sm">{errors.wakeTime.message}</p>
            )}
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="r-sleep">Se duerme</Label>
            <Input id="r-sleep" type="time" {...register('sleepTime')} />
            {errors.sleepTime && (
              <p className="text-destructive text-sm">{errors.sleepTime.message}</p>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-1">
            <span className="font-medium text-foreground text-sm">Horarios</span>
            <span className="text-muted-foreground text-xs">
              El "hasta" es opcional: ponelo en lo que dura un rato, como las siestas. Al guardar se
              ordenan por hora.
            </span>
          </div>
          <ul className="flex flex-col gap-3">
            {fields.map((field, i) => {
              const itemErrors = errors.items?.[i];
              return (
                <li
                  key={field.id}
                  className="flex flex-col gap-2 rounded-xl border border-border/70 p-3"
                >
                  <div className="flex items-end gap-2">
                    <div className="flex flex-1 flex-col gap-1">
                      <Label htmlFor={`r-start-${i}`} className="text-xs">
                        Desde
                      </Label>
                      <Input id={`r-start-${i}`} type="time" {...register(`items.${i}.start`)} />
                    </div>
                    <div className="flex flex-1 flex-col gap-1">
                      <Label htmlFor={`r-end-${i}`} className="text-xs">
                        Hasta
                      </Label>
                      <Input id={`r-end-${i}`} type="time" {...register(`items.${i}.end`)} />
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={`Sacar el horario ${i + 1}`}
                      onClick={() => remove(i)}
                      disabled={fields.length === 1}
                    >
                      <Trash2 className="size-4" aria-hidden />
                    </Button>
                  </div>
                  <Input
                    aria-label={`Qué toca en el horario ${i + 1}`}
                    placeholder="Mamadera según demanda."
                    aria-invalid={!!itemErrors?.activity}
                    {...register(`items.${i}.activity`)}
                  />
                  {(itemErrors?.start || itemErrors?.end || itemErrors?.activity) && (
                    <p className="text-destructive text-sm">
                      {itemErrors.start?.message ??
                        itemErrors.end?.message ??
                        itemErrors.activity?.message}
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
          {errors.items?.root && (
            <p className="text-destructive text-sm">{errors.items.root.message}</p>
          )}
          <Button
            type="button"
            variant="outline"
            className="self-start"
            onClick={() => append({ start: '12:00', end: '', activity: '' })}
            disabled={fields.length >= 40}
          >
            <Plus className="size-4" aria-hidden />
            Sumar horario
          </Button>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="r-notes">Aclaraciones</Label>
          <Textarea id="r-notes" rows={5} {...register('notes')} />
          {errors.notes && <p className="text-destructive text-sm">{errors.notes.message}</p>}
        </div>
      </fieldset>

      <Button type="submit" disabled={isSubmitting} className="self-stretch sm:self-start">
        {isSubmitting ? (
          <Loader2 className="size-4 animate-spin" aria-hidden />
        ) : (
          <Save className="size-4" aria-hidden />
        )}
        {isSubmitting ? 'Guardando…' : 'Guardar rutina'}
      </Button>
    </form>
  );
}
