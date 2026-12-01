import { type RoutineKind, routineKind } from '@/lib/care-plan/schedule';
import { cn } from '@/lib/utils';
import {
  Apple,
  Bath,
  BedDouble,
  Blocks,
  Clock,
  type LucideIcon,
  Milk,
  Moon,
  Pill,
  Sun,
  UtensilsCrossed,
} from 'lucide-react';

const ICONS: Record<RoutineKind, LucideIcon> = {
  wake: Sun,
  bottle: Milk,
  nap: BedDouble,
  meal: UtensilsCrossed,
  fruit: Apple,
  med: Pill,
  bath: Bath,
  play: Blocks,
  sleep: Moon,
  other: Clock,
};

const TONES: Record<RoutineKind, string> = {
  wake: 'bg-amber-500/12 text-amber-700 dark:text-amber-400',
  bottle: 'bg-sky-500/12 text-sky-700 dark:text-sky-400',
  nap: 'bg-indigo-500/12 text-indigo-700 dark:text-indigo-300',
  meal: 'bg-solid-soft text-solid-foreground',
  fruit: 'bg-solid-soft text-solid-foreground',
  med: 'bg-rose-500/12 text-rose-700 dark:text-rose-400',
  bath: 'bg-teal-500/12 text-teal-700 dark:text-teal-400',
  play: 'bg-orange-500/12 text-orange-700 dark:text-orange-400',
  sleep: 'bg-indigo-500/12 text-indigo-700 dark:text-indigo-300',
  other: 'bg-muted text-muted-foreground',
};

/** Ícono redondo de un horario de la rutina, según de qué se trata. */
export function RoutineIcon({ activity, className }: { activity: string; className?: string }) {
  const kind = routineKind(activity);
  const Icon = ICONS[kind];
  return (
    <span
      className={cn(
        'flex size-9 shrink-0 items-center justify-center rounded-full',
        TONES[kind],
        className,
      )}
    >
      <Icon className="size-4" aria-hidden />
    </span>
  );
}
