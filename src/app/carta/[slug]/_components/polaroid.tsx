'use client';

import { polaroidDateLabel } from '@/lib/carta/dates';
import type { LetterPhoto } from '@/lib/carta/manifest';
import { cn } from '@/lib/utils';
import { Volume2 } from 'lucide-react';
import { motion, useAnimationControls, useInView } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { Tape } from './atmosphere';
import { LivingPhoto } from './living-photo';
import { usePhotoViewer } from './photo-viewer';
import { useOptionalSoundtrack } from './soundtrack-provider';

/**
 * Foto instantánea con cinta, que se "revela" al aparecer. Tocarla abre el
 * visor; si tiene sonido (`photo.sound`), en cambio, suena y da un saltito.
 */
export function Polaroid({
  photo,
  tilt,
  size = 'sm',
  develop = true,
  className,
  soundHint = 'Tocame',
  onSoundPlayed,
}: {
  photo: LetterPhoto;
  tilt: number;
  size?: 'sm' | 'lg';
  /** Si se revela al aparecer. Sin esto, entra ya con sus colores. */
  develop?: boolean;
  className?: string;
  soundHint?: string;
  onSoundPlayed?: () => void;
}) {
  const { openPhoto } = usePhotoViewer();
  const soundtrack = useOptionalSoundtrack()?.soundtrack;
  const bounce = useAnimationControls();
  const [played, setPlayed] = useState(false);
  const image = useRef<HTMLImageElement>(null);
  const seen = useInView(image, { once: true, amount: 0.4 });
  const [loaded, setLoaded] = useState(false);
  // Si ya estaba en caché, onLoad pudo dispararse antes de hidratar.
  useEffect(() => {
    if (image.current?.complete) setLoaded(true);
  }, []);
  const large = size === 'lg';
  const sound = soundtrack ? photo.sound : undefined;

  const onTap = () => {
    if (!sound || !soundtrack) {
      openPhoto(photo.src);
      return;
    }
    void soundtrack.playEffect(sound);
    void bounce.start({
      scale: [1, 1.05, 0.98, 1.02, 1],
      rotate: [0, -2.5, 2, -1, 0],
      transition: { duration: 0.9, ease: 'easeOut' },
    });
    setPlayed(true);
    onSoundPlayed?.();
  };

  return (
    <motion.figure
      className={cn(
        'relative bg-carta-polaroid shadow-[0_18px_34px_-18px_var(--carta-shadow)]',
        large ? 'p-3 pb-4' : 'p-2 pb-3',
        className,
      )}
      initial={{ opacity: 0, y: 28, rotate: tilt * 2.2 }}
      whileInView={{ opacity: 1, y: 0, rotate: tilt }}
      viewport={{ once: true, amount: 0.25 }}
      transition={{ type: 'spring', stiffness: 60, damping: 15 }}
    >
      <Tape
        className={cn('-top-3 -translate-x-1/2 left-1/2', large ? 'w-24' : 'w-14')}
        style={{ rotate: `${-tilt * 1.6}deg` }}
      />
      <motion.button
        type="button"
        onClick={onTap}
        animate={bounce}
        aria-label={sound ? `${soundHint}: ${photo.alt}` : `Ver foto: ${photo.alt}`}
        className={cn(
          'relative block w-full outline-none focus-visible:ring-4 focus-visible:ring-carta-glow/60',
          sound ? 'cursor-pointer' : 'cursor-zoom-in',
        )}
      >
        <img
          ref={image}
          onLoad={() => setLoaded(true)}
          src={photo.src}
          alt={photo.alt}
          width={photo.width}
          height={photo.height}
          loading="lazy"
          decoding="async"
          draggable={false}
          // La grande se ve entera; las chicas, recortadas parejas como en una tira.
          style={large ? { aspectRatio: `${photo.width} / ${photo.height}` } : undefined}
          className={cn(
            'w-full bg-carta-paper-edge',
            photo.fit === 'contain' ? 'object-contain' : 'object-cover',
            !large && 'aspect-[4/5]',
          )}
        />
        {/* El "revelado": un velo claro que se va cuando la foto está cargada y a
            la vista. Solo cambia la opacidad: un filtro animado traba el celular. */}
        <span
          aria-hidden
          className={cn(
            'pointer-events-none absolute inset-0 bg-carta-paper-edge transition-opacity ease-out',
            develop ? 'duration-[2400ms]' : 'duration-500',
            loaded && (seen || !develop) ? 'opacity-0' : 'opacity-100',
          )}
        />
        {large && photo.motionSrc && <LivingPhoto src={photo.motionSrc} />}
        {sound && (
          <span
            aria-hidden
            className="pointer-events-none absolute right-2 bottom-2 flex items-center gap-1.5 rounded-full bg-carta-polaroid/90 px-3 py-1 font-nota text-carta-ink text-xl shadow-md"
          >
            <Volume2 className={cn('size-4', !played && 'animate-pulse')} />
            {soundHint}
          </span>
        )}
      </motion.button>
      <figcaption className={cn('flex flex-col px-1', large ? 'pt-3' : 'pt-2')}>
        {photo.caption && (
          <span
            className={cn(
              'font-nota text-carta-ink leading-tight',
              large ? 'text-[1.6rem]' : 'text-[1.2rem]',
            )}
          >
            {photo.caption}
          </span>
        )}
        {photo.takenAt && (
          <span className="self-end font-nota text-carta-ink-soft text-sm">
            {polaroidDateLabel(photo.takenAt)}
          </span>
        )}
      </figcaption>
    </motion.figure>
  );
}
