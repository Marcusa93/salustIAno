'use client';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { type Menu, WEEKDAYS, menuSchema } from '@/lib/care-plan/types';
import { zodResolver } from '@/lib/zod-compat';
import { Loader2, Save } from 'lucide-react';
import type { Route } from 'next';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { saveMenuAction } from '../actions';

export function MenuForm({ initial }: { initial: Menu }) {
  const router = useRouter();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Menu>({
    resolver: zodResolver(menuSchema),
    defaultValues: initial,
  });

  async function onSubmit(values: Menu) {
    const result = await saveMenuAction(values);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success('Menú guardado.');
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
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="m-age">Para qué edad</Label>
            <Input id="m-age" placeholder="Casi 7 meses" {...register('ageLabel')} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="m-lunch">Almuerzo</Label>
            <Input id="m-lunch" type="time" {...register('lunchTime')} />
            {errors.lunchTime && (
              <p className="text-destructive text-sm">{errors.lunchTime.message}</p>
            )}
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="m-fruit">Fruta</Label>
            <Input id="m-fruit" type="time" {...register('fruitTime')} />
            {errors.fruitTime && (
              <p className="text-destructive text-sm">{errors.fruitTime.message}</p>
            )}
          </div>
        </div>

        <ul className="flex flex-col gap-4">
          {WEEKDAYS.map((weekday, i) => {
            const dayErrors = errors.days?.[i];
            return (
              <li
                key={weekday}
                className="flex flex-col gap-2 rounded-xl border border-border/70 p-3"
              >
                <span className="font-medium text-muted-foreground text-xs uppercase tracking-[0.16em]">
                  {weekday}
                </span>
                <Input
                  aria-label={`Plato del ${weekday}`}
                  placeholder="Papa, zapallo y carne"
                  aria-invalid={!!dayErrors?.title}
                  {...register(`days.${i}.title`)}
                />
                <Textarea
                  aria-label={`Preparación del ${weekday}`}
                  placeholder="Cómo se prepara"
                  rows={2}
                  {...register(`days.${i}.preparation`)}
                />
                <Input
                  aria-label={`Fruta del ${weekday}`}
                  placeholder="Fruta (opcional)"
                  {...register(`days.${i}.fruit`)}
                />
                {(dayErrors?.title || dayErrors?.preparation || dayErrors?.fruit) && (
                  <p className="text-destructive text-sm">
                    {dayErrors.title?.message ??
                      dayErrors.preparation?.message ??
                      dayErrors.fruit?.message}
                  </p>
                )}
              </li>
            );
          })}
        </ul>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="m-notes">Aclaraciones</Label>
          <Textarea id="m-notes" rows={6} {...register('notes')} />
          {errors.notes && <p className="text-destructive text-sm">{errors.notes.message}</p>}
        </div>
      </fieldset>

      <Button type="submit" disabled={isSubmitting} className="self-stretch sm:self-start">
        {isSubmitting ? (
          <Loader2 className="size-4 animate-spin" aria-hidden />
        ) : (
          <Save className="size-4" aria-hidden />
        )}
        {isSubmitting ? 'Guardando…' : 'Guardar menú'}
      </Button>
    </form>
  );
}
