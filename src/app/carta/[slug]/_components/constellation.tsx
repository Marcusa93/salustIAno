'use client';

import type { LetterFinale } from '@/lib/carta/manifest';
import { easeWarm } from '@/lib/motion';
import { cn } from '@/lib/utils';
import { AnimatePresence, motion } from 'motion/react';
import { type PointerEvent, useEffect, useRef, useState } from 'react';
import { useSoundtrack } from './soundtrack-provider';

// Posiciones en un lienzo de 300 × 300.
const POINTS = [
  { x: 74, y: 78 },
  { x: 236, y: 112 },
  { x: 132, y: 224 },
] as const;
// Radio (en unidades del lienzo) en el que el dedo "toca" una estrella.
const HIT_RADIUS = 36;
const COMPLETE_DELAY_MS = 1500;

const STAR_PATH = 'M0 -13 L3 -3 L13 0 L3 3 L0 13 L-3 3 L-13 0 L-3 -3 Z';

/**
 * El cierre sin corazón: tres estrellas sueltas que se unen pasando el dedo
 * de una a otra (o tocándolas, en cualquier orden). Al encender la tercera
 * se cierra la figura y la carta termina de abrirse.
 */
export function Constellation({
  stars,
  prompt,
  onComplete,
}: {
  stars: NonNullable<LetterFinale['stars']>;
  prompt: string;
  onComplete: () => void;
}) {
  const { soundtrack } = useSoundtrack();
  const [lit, setLit] = useState<number[]>([]);
  const litRef = useRef<number[]>([]);
  const timer = useRef<number | null>(null);
  const area = useRef<HTMLDivElement>(null);
  const done = lit.length === POINTS.length;

  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
    },
    [],
  );

  const light = (index: number) => {
    if (litRef.current.includes(index)) return;
    const next = [...litRef.current, index];
    litRef.current = next;
    setLit(next);
    navigator.vibrate?.(22);
    const sound = stars.sounds?.[next.length - 1];
    if (sound) void soundtrack.playEffect(sound);
    if (next.length === POINTS.length) {
      timer.current = window.setTimeout(onComplete, COMPLETE_DELAY_MS);
    }
  };

  const onPointer = (event: PointerEvent) => {
    const box = area.current?.getBoundingClientRect();
    if (!box) return;
    const x = ((event.clientX - box.left) / box.width) * 300;
    const y = ((event.clientY - box.top) / box.height) * 300;
    const hit = POINTS.findIndex((p) => Math.hypot(p.x - x, p.y - y) < HIT_RADIUS);
    if (hit >= 0) light(hit);
  };

  // Un trazo entre cada par consecutivo y, al final, el que cierra la figura.
  const path = done && lit[0] !== undefined ? [...lit, lit[0]] : lit;
  const lines = path.slice(1).map((to, i) => ({ from: path[i] ?? to, to }));

  return (
    <div className="mt-14 flex flex-col items-center text-center">
      <div
        ref={area}
        onPointerDown={onPointer}
        onPointerMove={onPointer}
        className="relative aspect-square w-full max-w-[20rem] touch-none select-none"
      >
        <svg aria-hidden viewBox="0 0 300 300" className="absolute inset-0 size-full">
          {lines.map(({ from, to }) => {
            const a = POINTS[from];
            const b = POINTS[to];
            if (!a || !b) return null;
            return (
              <motion.line
                key={`${from}-${to}`}
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                strokeWidth="1.5"
                strokeLinecap="round"
                className="stroke-carta-glow"
                initial={{ pathLength: 0, opacity: 0 }}
                animate={{ pathLength: 1, opacity: 0.85 }}
                transition={{ duration: 0.7, ease: easeWarm }}
              />
            );
          })}
          {POINTS.map((point, i) => (
            <g key={point.x} transform={`translate(${point.x} ${point.y})`}>
              <circle
                r="20"
                className={cn(
                  'fill-carta-glow/20 transition-opacity duration-700',
                  lit.includes(i) ? 'opacity-100' : 'animate-pulse opacity-40',
                )}
              />
              <path
                d={STAR_PATH}
                className={cn(
                  'transition-colors duration-500',
                  lit.includes(i) ? 'fill-carta-glow' : 'fill-carta-night-foreground/70',
                )}
              />
            </g>
          ))}
        </svg>
        {POINTS.map((point, i) => (
          <button
            key={point.x}
            type="button"
            onClick={() => light(i)}
            disabled={lit.includes(i)}
            aria-label={`Encender la estrella ${i + 1} de 3`}
            className="-translate-x-1/2 -translate-y-1/2 absolute size-16 rounded-full outline-none focus-visible:ring-4 focus-visible:ring-carta-glow/50"
            style={{ left: `${point.x / 3}%`, top: `${point.y / 3}%` }}
          />
        ))}
        {POINTS.map((point, i) => (
          <motion.span
            key={point.x}
            className="-translate-x-1/2 pointer-events-none absolute font-nota text-[1.9rem] text-carta-night-foreground leading-none"
            style={{ left: `${point.x / 3}%`, top: `${(point.y + 24) / 3}%` }}
            initial={{ opacity: 0 }}
            animate={{ opacity: lit.includes(i) ? 1 : 0 }}
            transition={{ duration: 0.8 }}
          >
            {stars.names[i]}
          </motion.span>
        ))}
      </div>
      <AnimatePresence mode="wait">
        <motion.p
          key={done ? 'after' : 'prompt'}
          aria-live="polite"
          className="mt-4 font-display text-carta-glow text-xl"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
        >
          {done ? stars.after : prompt}
        </motion.p>
      </AnimatePresence>
    </div>
  );
}
