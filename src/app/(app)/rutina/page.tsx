import { PageHeader } from '@/components/salu/page-header';
import { RoutineIcon } from '@/components/salu/routine-icon';
import { buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { loadCarePlans } from '@/lib/care-plan/load';
import {
  arNowParts,
  inMinutesLabel,
  itemTimeLabel,
  routineMoment,
  sortedItems,
} from '@/lib/care-plan/schedule';
import { WEEKDAYS } from '@/lib/care-plan/types';
import { formatDateAr } from '@/lib/format-ar';
import { createClient } from '@/lib/supabase/server';
import { cn } from '@/lib/utils';
import { Pencil, Sparkles } from 'lucide-react';
import type { Metadata, Route } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Rutina y menú',
};

export const dynamic = 'force-dynamic';

function Notes({ text }: { text: string }) {
  if (!text.trim()) return null;
  return (
    <div className="flex flex-col gap-2 px-1 text-muted-foreground text-sm leading-relaxed">
      {text
        .split(/\n\s*\n/)
        .filter((p) => p.trim())
        .map((paragraph) => (
          <p key={paragraph.slice(0, 40)}>{paragraph.trim()}</p>
        ))}
    </div>
  );
}

function savedLabel(savedAt: string | null): string {
  return savedAt
    ? `Actualizado el ${formatDateAr(savedAt, { day: 'numeric', month: 'long' })}.`
    : 'Es la versión del 1 de diciembre.';
}

export default async function RutinaPage() {
  const supabase = await createClient();
  const [{ data: userData }, { data: child }] = await Promise.all([
    supabase.auth.getUser(),
    supabase
      .from('child_profiles')
      .select('id, name')
      .is('deleted_at', null)
      .order('created_at', { ascending: true })
      .limit(1)
      .maybeSingle(),
  ]);

  if (!child) {
    return (
      <div className="mx-auto w-full max-w-xl px-4 sm:px-6">
        <p className="text-muted-foreground">Primero creá el perfil del bebé.</p>
      </div>
    );
  }

  const [plans, { data: membership }] = await Promise.all([
    loadCarePlans(supabase, child.id),
    supabase
      .from('family_memberships')
      .select('role')
      .eq('user_id', userData.user?.id ?? '')
      .is('deleted_at', null)
      .maybeSingle(),
  ]);

  const firstName = child.name.split(' ')[0] ?? child.name;
  const canEdit =
    plans.storageAvailable && (membership?.role === 'admin' || membership?.role === 'caregiver');
  const { routine, menu } = plans;
  const { minutes, weekdayIndex } = arNowParts();
  const moment = routineMoment(routine, minutes);
  const items = sortedItems(routine);

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-10 pb-10">
      <PageHeader
        eyebrow="Cuidar · Rutina"
        title={`El día de ${firstName}.`}
        description={`Se despierta a las ${routine.wakeTime} y se duerme a las ${routine.sleepTime}. Es una guía: los horarios se acomodan a sus señales.`}
      />

      {/* AHORA */}
      <Card className="gap-4 p-5">
        <span className="font-medium text-[10.5px] text-muted-foreground/80 uppercase tracking-[0.22em]">
          {moment.night ? 'De noche' : 'Ahora'}
        </span>
        {moment.now ? (
          <div className="flex items-center gap-3">
            <RoutineIcon activity={moment.now.activity} className="size-11" />
            <div className="flex flex-col">
              <span className="font-medium text-foreground">{moment.now.activity}</span>
              <span className="text-muted-foreground text-sm">{itemTimeLabel(moment.now)}</span>
            </div>
          </div>
        ) : (
          <p className="text-muted-foreground text-sm">
            {moment.night ? 'Es hora de dormir.' : 'Nada fijo en este momento.'}
          </p>
        )}
        {moment.next && (
          <div className="flex items-center gap-3 border-border/60 border-t pt-4">
            <RoutineIcon activity={moment.next.activity} />
            <div className="flex flex-col">
              <span className="text-foreground text-sm">
                <span className="text-muted-foreground">Después: </span>
                {moment.next.activity}
              </span>
              <span className="text-muted-foreground text-xs">
                {moment.nextIsTomorrow ? 'Mañana a las ' : 'A las '}
                {moment.next.start}
                {moment.minutesToNext !== null && ` · ${inMinutesLabel(moment.minutesToNext)}`}
              </span>
            </div>
          </div>
        )}
      </Card>

      {/* RUTINA */}
      <section className="flex flex-col gap-3" aria-labelledby="rutina-diaria">
        <div className="flex items-baseline justify-between gap-2 px-1">
          <h2
            id="rutina-diaria"
            className="font-medium text-[10.5px] text-muted-foreground/80 uppercase tracking-[0.22em]"
          >
            Rutina diaria
          </h2>
          {canEdit && (
            <Link
              href={'/rutina/editar?parte=rutina' as Route}
              className="inline-flex items-center gap-1 font-medium text-primary text-sm hover:underline"
            >
              <Pencil className="size-3.5" aria-hidden />
              Editar
            </Link>
          )}
        </div>
        <Card className="gap-0 py-0">
          <ol className="divide-y divide-border/60">
            {items.map((item) => {
              const isNow = moment.now === item;
              return (
                <li
                  key={`${item.start}-${item.activity}`}
                  aria-current={isNow ? 'step' : undefined}
                  className={cn('flex items-center gap-3 px-4 py-3', isNow && 'bg-primary/6')}
                >
                  <span className="w-[5.5rem] shrink-0 font-medium text-foreground text-sm tabular-nums">
                    {itemTimeLabel(item)}
                  </span>
                  <RoutineIcon activity={item.activity} />
                  <span className="min-w-0 flex-1 text-foreground text-sm">{item.activity}</span>
                  {isNow && (
                    <span className="rounded-full bg-primary/12 px-2 py-0.5 font-medium text-primary text-xs">
                      Ahora
                    </span>
                  )}
                </li>
              );
            })}
          </ol>
        </Card>
        <Notes text={routine.notes} />
        <p className="px-1 text-muted-foreground/80 text-xs">{savedLabel(plans.routineSavedAt)}</p>
      </section>

      {/* MENÚ */}
      <section className="flex flex-col gap-3" aria-labelledby="menu-semana">
        <div className="flex items-baseline justify-between gap-2 px-1">
          <h2
            id="menu-semana"
            className="font-medium text-[10.5px] text-muted-foreground/80 uppercase tracking-[0.22em]"
          >
            Menú de la semana
          </h2>
          {canEdit && (
            <Link
              href={'/rutina/editar?parte=menu' as Route}
              className="inline-flex items-center gap-1 font-medium text-primary text-sm hover:underline"
            >
              <Pencil className="size-3.5" aria-hidden />
              Editar
            </Link>
          )}
        </div>
        <p className="px-1 text-muted-foreground text-sm">
          {menu.ageLabel && `${menu.ageLabel} · `}Almuerzo {menu.lunchTime}
          {menu.fruitTime && ` · Fruta ${menu.fruitTime}`}
        </p>
        <ul className="flex flex-col gap-3">
          {menu.days.map((day, i) => {
            const isToday = i === weekdayIndex;
            return (
              <li key={WEEKDAYS[i]}>
                <Card
                  className={cn(
                    'gap-2 p-4',
                    isToday && 'ring-2 ring-primary/40 ring-offset-0 dark:ring-primary/50',
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-muted-foreground text-xs uppercase tracking-[0.16em]">
                      {WEEKDAYS[i]}
                    </span>
                    {isToday && (
                      <span className="rounded-full bg-primary/12 px-2 py-0.5 font-medium text-primary text-xs">
                        Hoy
                      </span>
                    )}
                  </div>
                  <p className="font-medium text-foreground">{day.title}</p>
                  {day.preparation && (
                    <p className="text-muted-foreground text-sm leading-relaxed">
                      {day.preparation}
                    </p>
                  )}
                  {day.fruit && (
                    <p className="self-start rounded-full bg-solid-soft px-3 py-1 text-solid-foreground text-sm ring-1 ring-solid/25">
                      Fruta{menu.fruitTime ? ` ${menu.fruitTime}` : ''}: {day.fruit}
                    </p>
                  )}
                </Card>
              </li>
            );
          })}
        </ul>
        <Notes text={menu.notes} />
        <p className="px-1 text-muted-foreground/80 text-xs">{savedLabel(plans.menuSavedAt)}</p>
        <Link
          href={'/comidas/menu' as Route}
          className={cn(buttonVariants({ variant: 'outline' }), 'self-start')}
        >
          <Sparkles className="size-4" aria-hidden />
          Ideas nuevas con IA
        </Link>
      </section>

      {!plans.storageAvailable && (
        <p className="rounded-xl bg-muted/60 px-4 py-3 text-muted-foreground text-sm">
          Para poder editar la rutina y el menú desde acá falta un paso en la base de datos.
        </p>
      )}
    </div>
  );
}
