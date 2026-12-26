'use client';

import type { Letter, LetterRecord } from '@/lib/carta/manifest';
import { easeWarm } from '@/lib/motion';
import { cn } from '@/lib/utils';
import { Volume2 } from 'lucide-react';
import { AnimatePresence, animate, motion, useMotionValue } from 'motion/react';
import { type PointerEvent, useEffect, useRef, useState } from 'react';
import { ExitLetterLink } from './letter-chrome';
import { useSoundtrack } from './soundtrack-provider';

type Phase = 'sleeve' | 'opening' | 'turntable' | 'playing';

const OPENING_MS = 1500;
const CRACKLE_MS = 1400;
const AFTER_MS = 7000;

// Ángulos del brazo: en reposo cuelga al costado; sobre el disco, gira adentro.
const ARM_REST = 0;
const ARM_ON_RECORD = 27;
const ARM_MAX = 32;
// Desde acá la púa ya está sobre el disco: al soltar, se apoya sola.
const ARM_DROP = 14;
const DRAG_SLOP_PX = 6;

const STRIPES = ['bg-carta-glow', 'bg-carta-rose', 'bg-carta-seal'] as const;

export function Vinyl({
  photo,
  spinning,
}: {
  photo: LetterRecord['photo'];
  spinning: boolean;
}) {
  return (
    <motion.div
      aria-hidden
      className="relative size-full rounded-full bg-[repeating-radial-gradient(circle_at_center,#17090f_0_2px,#2a141d_2px_4px)] shadow-[0_22px_44px_-14px_rgb(0_0_0/0.7)]"
      animate={spinning ? { rotate: 360 } : { rotate: 0 }}
      transition={
        spinning
          ? { duration: 3.6, ease: 'linear', repeat: Number.POSITIVE_INFINITY }
          : { duration: 0 }
      }
    >
      <span className="absolute inset-0 rounded-full bg-[conic-gradient(from_30deg,transparent_0_8%,rgb(255_255_255/0.13)_14%,transparent_21%_52%,rgb(255_255_255/0.1)_60%,transparent_68%)]" />
      <span className="absolute inset-[30%] overflow-hidden rounded-full border-4 border-carta-glow bg-carta-rose">
        {photo && (
          <img src={photo.src} alt="" draggable={false} className="size-full object-cover" />
        )}
      </span>
      <span className="-translate-x-1/2 -translate-y-1/2 absolute top-1/2 left-1/2 size-2.5 rounded-full bg-carta-night ring-2 ring-carta-paper" />
    </motion.div>
  );
}

/**
 * Apertura "disco": se toca la tapa y sale el vinilo; después se lleva el
 * brazo hasta el disco y ahí arranca la canción. El primer toque desbloquea
 * el audio, igual que el sobre de las otras cartas.
 */
export function RecordOpening({
  record,
  envelope,
  firstSongId,
  resumeLabel,
  canExit,
  onOpened,
  onResume,
  onDone,
}: {
  record: LetterRecord;
  envelope: Letter['envelope'];
  firstSongId: string | undefined;
  resumeLabel: string | null;
  canExit: boolean;
  onOpened: () => void;
  onResume: () => void;
  onDone: () => void;
}) {
  const { soundtrack } = useSoundtrack();
  const [phase, setPhase] = useState<Phase>('sleeve');
  const arm = useMotionValue(ARM_REST);
  const pivot = useRef<HTMLSpanElement>(null);
  const drag = useRef<{
    from: number;
    armFrom: number;
    x: number;
    y: number;
    moved: boolean;
  } | null>(null);
  const timers = useRef<number[]>([]);

  useEffect(
    () => () => {
      for (const id of timers.current) window.clearTimeout(id);
    },
    [],
  );
  const later = (ms: number, fn: () => void) => {
    timers.current.push(window.setTimeout(fn, ms));
  };

  const open = () => {
    if (phase !== 'sleeve') return;
    soundtrack.unlock();
    if (record.sound) soundtrack.preloadEffect(record.sound);
    onOpened();
    setPhase('opening');
    later(OPENING_MS, () => setPhase('turntable'));
  };

  const resume = () => {
    soundtrack.unlock();
    onResume();
  };

  const dropNeedle = () => {
    if (phase !== 'turntable') return;
    setPhase('playing');
    navigator.vibrate?.(30);
    void animate(arm, ARM_ON_RECORD, { duration: 0.7, ease: easeWarm });
    if (record.sound) void soundtrack.playEffect(record.sound);
    if (firstSongId) {
      later(record.sound ? CRACKLE_MS : 0, () => soundtrack.play(firstSongId));
    }
    later(AFTER_MS, onDone);
  };

  /** Ángulo del dedo respecto del eje del brazo, en grados (0 = hacia abajo). */
  const angleAt = (event: PointerEvent) => {
    const box = pivot.current?.getBoundingClientRect();
    if (!box) return 0;
    const dx = event.clientX - (box.left + box.width / 2);
    const dy = event.clientY - (box.top + box.height / 2);
    return (Math.atan2(-dx, dy) * 180) / Math.PI;
  };

  const onPointerDown = (event: PointerEvent<HTMLButtonElement>) => {
    if (phase !== 'turntable') return;
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Puntero ya inactivo: seguimos igual, sin captura.
    }
    drag.current = {
      from: angleAt(event),
      armFrom: arm.get(),
      x: event.clientX,
      y: event.clientY,
      moved: false,
    };
  };
  const onPointerMove = (event: PointerEvent) => {
    const state = drag.current;
    if (!state) return;
    if (Math.hypot(event.clientX - state.x, event.clientY - state.y) > DRAG_SLOP_PX) {
      state.moved = true;
    }
    const next = state.armFrom + angleAt(event) - state.from;
    arm.set(Math.min(ARM_MAX, Math.max(ARM_REST, next)));
  };
  const onPointerEnd = (event: PointerEvent) => {
    // En un gesto muy rápido, el último movimiento llega recién al soltar.
    if (event.type === 'pointerup') onPointerMove(event);
    const state = drag.current;
    drag.current = null;
    if (!state?.moved) return;
    if (arm.get() >= ARM_DROP) dropNeedle();
    else void animate(arm, ARM_REST, { duration: 0.4 });
  };

  const onSleeve = phase === 'sleeve' || phase === 'opening';
  const opening = phase === 'opening';
  const playing = phase === 'playing';

  return (
    <motion.div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-carta-night px-6 pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] text-carta-night-foreground"
      exit={{ opacity: 0, transition: { duration: 0.9 } }}
    >
      <div
        aria-hidden
        className="-translate-x-1/2 pointer-events-none absolute top-[-15%] left-1/2 size-[42rem] rounded-full bg-carta-rose/15 blur-3xl"
      />
      {canExit && <ExitLetterLink tone="night" />}

      <AnimatePresence mode="wait">
        {onSleeve ? (
          <motion.div
            key="sleeve"
            className="relative flex w-full flex-col items-center"
            exit={{ opacity: 0, transition: { duration: 0.35 } }}
          >
            <motion.button
              type="button"
              onClick={open}
              aria-label={`Abrir el disco. ${envelope.to}, ${envelope.from}`}
              className="relative aspect-square w-full max-w-[19rem] cursor-pointer outline-none focus-visible:ring-4 focus-visible:ring-carta-glow/60"
              // Sin fundido: la tapa ya viene dibujada del servidor, aunque el celu tarde en arrancar.
              initial={{ y: 24, rotate: -3 }}
              animate={{ y: opening ? 50 : 0, rotate: opening ? 0 : -2 }}
              transition={{ duration: 0.9, ease: easeWarm }}
            >
              <motion.span
                className="absolute inset-[3%] block"
                animate={{ y: opening ? '-62%' : '-7%' }}
                transition={{ duration: 1.2, ease: easeWarm }}
              >
                <Vinyl photo={record.photo} spinning={false} />
              </motion.span>
              <span className="absolute inset-0 flex flex-col overflow-hidden rounded-[3px] bg-carta-paper text-left shadow-[0_30px_60px_-20px_rgb(0_0_0/0.75)]">
                <span className="flex items-baseline justify-between px-4 pt-3 pb-2 text-carta-ink">
                  <span className="font-display text-[2.6rem] leading-none">{record.title}</span>
                  <span className="font-sans text-[0.65rem] tracking-[0.18em]">
                    {envelope.stamp}
                  </span>
                </span>
                {STRIPES.map((color) => (
                  <span key={color} className={cn('h-1.5 w-full shrink-0', color)} />
                ))}
                {record.photo && (
                  <img
                    src={record.photo.src}
                    alt={record.photo.alt}
                    draggable={false}
                    className="min-h-0 w-full flex-1 object-cover object-[50%_35%]"
                  />
                )}
              </span>
            </motion.button>

            <motion.div
              className="mt-14 flex flex-col items-center gap-3 text-center"
              animate={{ opacity: opening ? 0 : 1 }}
            >
              {resumeLabel ? (
                <>
                  <button
                    type="button"
                    onClick={resume}
                    className="rounded-full bg-carta-glow px-6 py-3.5 font-medium text-base text-carta-night transition-transform active:scale-95"
                  >
                    Seguir donde estabas
                  </button>
                  <span className="max-w-xs text-balance text-carta-night-foreground/80 text-sm">
                    Ibas por {resumeLabel}. O tocá la tapa para empezar de nuevo.
                  </span>
                </>
              ) : (
                <span className="font-display text-2xl text-carta-glow">Tocá la tapa</span>
              )}
              <span className="flex items-center gap-2 text-carta-night-foreground/70 text-sm">
                <Volume2 className="size-4" aria-hidden />
                {envelope.hint}
              </span>
            </motion.div>
          </motion.div>
        ) : (
          <motion.div
            key="turntable"
            className="relative flex w-full flex-col items-center"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: easeWarm }}
          >
            <div className="relative aspect-[1/1.02] w-full max-w-[21rem] rounded-2xl bg-carta-seal shadow-[0_30px_60px_-20px_rgb(0_0_0/0.7),inset_0_2px_0_rgb(255_255_255/0.18)]">
              <span className="absolute top-[9%] left-[4%] block size-[76%]">
                <Vinyl photo={record.photo} spinning={playing} />
              </span>
              <span className="absolute bottom-[4%] left-[5%] flex gap-1.5" aria-hidden>
                {STRIPES.slice(0, 2).map((color) => (
                  <span key={color} className={cn('h-1.5 w-10 rounded-full', color)} />
                ))}
              </span>
              <span
                ref={pivot}
                aria-hidden
                className="absolute top-[10%] right-[7%] size-11 rounded-full bg-carta-paper-edge shadow-md ring-4 ring-carta-night/25"
              />
              {/* El brazo gira sobre el eje: su borde de arriba es el centro del pivote. */}
              <motion.button
                type="button"
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerEnd}
                onPointerCancel={onPointerEnd}
                onClick={(event) => {
                  // Tocar (o Enter) también sirve; un arrastre corto, no.
                  if (event.detail === 0 || arm.get() < DRAG_SLOP_PX) dropNeedle();
                }}
                disabled={playing}
                aria-label={`${record.prompt} ${record.instruction}`}
                style={{ rotate: arm }}
                className="absolute top-[calc(10%+1.375rem)] right-[calc(7%+1.375rem-2rem)] h-[62%] w-16 origin-top cursor-grab touch-none outline-none [-webkit-tap-highlight-color:transparent] active:cursor-grabbing"
              >
                <span className="-translate-x-1/2 absolute top-0 left-1/2 h-[84%] w-1.5 rounded-full bg-carta-paper shadow-[2px_3px_5px_rgb(0_0_0/0.4)]" />
                <span
                  className={cn(
                    '-translate-x-1/2 absolute bottom-0 left-1/2 h-[19%] w-5 rounded-[4px] bg-carta-glow shadow-md',
                    !playing && 'animate-pulse',
                  )}
                />
              </motion.button>
            </div>

            <div
              className="mt-10 flex min-h-24 flex-col items-center gap-2 text-center"
              aria-live="polite"
            >
              <p className="font-display text-3xl">{playing ? record.after : record.prompt}</p>
              {!playing && (
                <p className="text-carta-night-foreground/70 text-sm">{record.instruction}</p>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
