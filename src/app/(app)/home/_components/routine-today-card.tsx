import { RoutineIcon } from '@/components/salu/routine-icon';
import { Card } from '@/components/ui/card';
import { type RoutineMoment, inMinutesLabel, itemTimeLabel } from '@/lib/care-plan/schedule';
import type { Menu, MenuDay } from '@/lib/care-plan/types';
import { UtensilsCrossed } from 'lucide-react';
import type { Route } from 'next';
import Link from 'next/link';

/**
 * "Rutina de hoy" en /home: lo que toca ahora, lo que sigue y qué almuerza
 * hoy. El detalle completo está en /rutina.
 */
export function RoutineTodayCard({
  moment,
  menu,
  todayMenu,
}: {
  moment: RoutineMoment;
  menu: Menu;
  todayMenu: MenuDay | null;
}) {
  const current = moment.now;
  const next = moment.next;
  return (
    <section className="flex flex-col gap-3" aria-labelledby="rutina-hoy">
      <div className="flex items-baseline justify-between gap-2 px-1">
        <h2
          id="rutina-hoy"
          className="font-medium text-[10.5px] text-muted-foreground/80 uppercase tracking-[0.22em]"
        >
          Rutina de hoy
        </h2>
        <Link
          href={'/rutina' as Route}
          className="font-medium text-primary text-sm hover:underline"
        >
          Ver
        </Link>
      </div>
      <Card className="gap-0 py-0">
        <ul className="divide-y divide-border/60">
          {current && (
            <li className="flex items-center gap-3 px-4 py-3">
              <RoutineIcon activity={current.activity} />
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="truncate font-medium text-foreground text-sm">
                  {current.activity}
                </span>
                <span className="text-muted-foreground text-xs">
                  Ahora · {itemTimeLabel(current)}
                </span>
              </div>
            </li>
          )}
          {next && (
            <li className="flex items-center gap-3 px-4 py-3">
              <RoutineIcon activity={next.activity} />
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="truncate text-foreground text-sm">{next.activity}</span>
                <span className="text-muted-foreground text-xs">
                  {moment.nextIsTomorrow ? 'Mañana ' : ''}
                  {next.start}
                  {moment.minutesToNext !== null && ` · ${inMinutesLabel(moment.minutesToNext)}`}
                </span>
              </div>
            </li>
          )}
          {todayMenu && (
            <li className="flex items-center gap-3 px-4 py-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-solid-soft text-solid-foreground">
                <UtensilsCrossed className="size-4" aria-hidden />
              </span>
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="truncate text-foreground text-sm">{todayMenu.title}</span>
                <span className="truncate text-muted-foreground text-xs">
                  Almuerzo {menu.lunchTime}
                  {todayMenu.fruit &&
                    ` · ${todayMenu.fruit}${menu.fruitTime ? ` a las ${menu.fruitTime}` : ''}`}
                </span>
              </div>
            </li>
          )}
        </ul>
      </Card>
    </section>
  );
}
