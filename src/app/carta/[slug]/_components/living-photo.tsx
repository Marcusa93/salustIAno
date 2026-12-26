'use client';

import { cn } from '@/lib/utils';
import { useInView, useReducedMotion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';

// Primero se revela y queda quieta: que parezca una foto antes de moverse.
const STILL_MS = 3400;

/**
 * El movimiento de una Live Photo encima de su foto: corre una sola vez, sin
 * sonido, y se funde de vuelta a la imagen quieta. Si el teléfono no deja
 * reproducir (ahorro de batería), no pasa nada: queda la foto.
 */
export function LivingPhoto({ src }: { src: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const near = useInView(ref, { once: true, margin: '600px 0px' });
  const centered = useInView(ref, { amount: 0.6 });
  const reduced = useReducedMotion();
  const [state, setState] = useState<'still' | 'moving' | 'done'>('still');

  useEffect(() => {
    if (!centered || reduced || state !== 'still') return;
    const timer = window.setTimeout(() => {
      ref.current?.play().catch(() => {});
    }, STILL_MS);
    return () => window.clearTimeout(timer);
  }, [centered, reduced, state]);

  return (
    <video
      ref={ref}
      aria-hidden
      tabIndex={-1}
      src={near && !reduced ? src : undefined}
      muted
      playsInline
      disablePictureInPicture
      preload="auto"
      onPlaying={() => setState('moving')}
      onEnded={() => setState('done')}
      className={cn(
        'pointer-events-none absolute inset-0 size-full object-cover transition-opacity duration-700',
        state === 'moving' ? 'opacity-100' : 'opacity-0',
      )}
    />
  );
}
