'use client';

import type { LetterFinale, LetterPhoto } from '@/lib/carta/manifest';
import { easeWarm } from '@/lib/motion';
import { cn } from '@/lib/utils';
import { Play, Volume2 } from 'lucide-react';
import { motion, useInView } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { Vinyl } from './record-opening';
import { useSoundtrack } from './soundtrack-provider';

const SILENCE_MS = 5000;

/**
 * Pista oculta: la carta parece terminada, la música se apaga y el disco
 * sigue girando en silencio. Unos segundos después aparece algo más.
 */
export function HiddenTrack({
  track,
  photo,
}: {
  track: NonNullable<LetterFinale['hidden']>;
  photo: LetterPhoto | undefined;
}) {
  const { soundtrack } = useSoundtrack();
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.6 });
  const [found, setFound] = useState(false);
  const [state, setState] = useState<'waiting' | 'playing' | 'heard'>('waiting');

  // Silencio mientras mira el disco o suena la pista; si se va, vuelve la música.
  const silent = state === 'playing' || (inView && state === 'waiting');
  useEffect(() => {
    soundtrack.setSilenced(silent);
  }, [silent, soundtrack]);
  useEffect(() => () => soundtrack.setSilenced(false), [soundtrack]);

  useEffect(() => {
    if (!inView || found) return;
    soundtrack.preloadEffect(track.sound);
    const timer = window.setTimeout(() => setFound(true), SILENCE_MS);
    return () => window.clearTimeout(timer);
  }, [inView, found, soundtrack, track.sound]);

  const listen = async () => {
    if (state === 'playing') return;
    setState('playing');
    const started = await soundtrack.playEffect(track.sound, () => setState('heard'));
    if (!started) setState('waiting');
  };

  return (
    <div ref={ref} className="mt-16 flex flex-col items-center">
      <div className="size-36">
        <Vinyl photo={photo} spinning />
      </div>
      {/* El lugar está reservado de antes: al aparecer, nada se corre. */}
      <div className="mt-6 h-24" aria-live="polite">
        {found && (
          <motion.button
            type="button"
            onClick={() => void listen()}
            aria-disabled={state === 'playing'}
            className="flex flex-col items-center gap-3 rounded-2xl px-6 py-2 outline-none focus-visible:ring-4 focus-visible:ring-carta-glow/50"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1.6, ease: easeWarm }}
          >
            <span className="font-display text-[1.7rem] text-carta-glow italic leading-none">
              {track.title}
            </span>
            <span
              className={cn(
                'flex items-center gap-2 rounded-full bg-carta-night-foreground/10 px-4 py-2 text-sm',
                state === 'playing' && 'animate-pulse',
              )}
            >
              {state === 'playing' ? (
                <Volume2 className="size-4" aria-hidden />
              ) : (
                <Play className="size-4 fill-current" aria-hidden />
              )}
              {state === 'playing'
                ? 'Sonando'
                : state === 'heard'
                  ? 'Escuchar otra vez'
                  : track.hint}
            </span>
          </motion.button>
        )}
      </div>
    </div>
  );
}
