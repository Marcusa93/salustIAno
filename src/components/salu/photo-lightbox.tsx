'use client';

import { cn } from '@/lib/utils';
import { Dialog } from '@base-ui/react/dialog';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { type KeyboardEvent, type TouchEvent, useRef, useState } from 'react';

interface Photo {
  id: string;
  url: string;
}

/**
 * Fila de miniaturas que abren las fotos en grande dentro de la app.
 *
 * Antes cada miniatura era un link a la URL firmada del Storage: en Android y
 * en la app instalada eso terminaba descargando el archivo en vez de
 * mostrarlo. Acá la foto se ve en un visor a pantalla completa, con flechas,
 * deslizar y Escape para cerrar.
 */
export function PhotoThumbs({
  photos,
  alt,
  className,
  thumbClassName,
}: {
  photos: readonly Photo[];
  alt: string;
  className?: string;
  thumbClassName?: string;
}) {
  const [index, setIndex] = useState<number | null>(null);
  const touchStartX = useRef<number | null>(null);
  const open = index !== null;
  const current = index !== null ? photos[index] : null;
  const many = photos.length > 1;

  function go(delta: number) {
    setIndex((i) => (i === null ? i : (i + delta + photos.length) % photos.length));
  }

  function onKeyDown(e: KeyboardEvent) {
    if (e.key === 'ArrowRight') go(1);
    if (e.key === 'ArrowLeft') go(-1);
  }

  function onTouchStart(e: TouchEvent) {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  }

  function onTouchEnd(e: TouchEvent) {
    const start = touchStartX.current;
    const end = e.changedTouches[0]?.clientX;
    touchStartX.current = null;
    if (start === null || end === undefined || !many) return;
    const dx = end - start;
    if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
  }

  return (
    <>
      <div className={cn('-mx-1 flex gap-2 overflow-x-auto px-1', className)}>
        {photos.map((p, i) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setIndex(i)}
            aria-label={many ? `Ver foto ${i + 1} de ${photos.length}` : 'Ver foto'}
            className="shrink-0 overflow-hidden rounded-2xl ring-1 ring-foreground/[0.06] transition-transform active:scale-[0.98]"
          >
            <img
              src={p.url}
              alt={alt}
              loading="lazy"
              className={cn('h-40 w-auto max-w-[16rem] object-cover', thumbClassName)}
            />
          </button>
        ))}
      </div>

      <Dialog.Root open={open} onOpenChange={(o) => !o && setIndex(null)}>
        <Dialog.Portal>
          <Dialog.Backdrop className="fixed inset-0 z-[60] bg-black/90 backdrop-blur-sm transition-opacity duration-200 data-ending-style:opacity-0 data-starting-style:opacity-0" />
          <Dialog.Popup
            onKeyDown={onKeyDown}
            onTouchStart={onTouchStart}
            onTouchEnd={onTouchEnd}
            className="fixed inset-0 z-[61] flex flex-col text-white outline-none transition-opacity duration-200 data-ending-style:opacity-0 data-starting-style:opacity-0"
          >
            <Dialog.Title className="sr-only">{alt}</Dialog.Title>
            <div className="flex items-center justify-between px-4 pt-[max(0.75rem,env(safe-area-inset-top))]">
              <span className="text-sm text-white/70 tabular-nums">
                {many && index !== null ? `${index + 1} / ${photos.length}` : ''}
              </span>
              <Dialog.Close
                aria-label="Cerrar"
                className="grid size-11 place-items-center rounded-full bg-white/10 hover:bg-white/20"
              >
                <X className="size-5" aria-hidden />
              </Dialog.Close>
            </div>

            <div className="relative flex min-h-0 flex-1 items-center justify-center p-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
              {current && (
                <img
                  key={current.id}
                  src={current.url}
                  alt={alt}
                  className="max-h-full max-w-full select-none rounded-xl object-contain"
                  draggable={false}
                />
              )}
              {many && (
                <>
                  <button
                    type="button"
                    onClick={() => go(-1)}
                    aria-label="Foto anterior"
                    className="-translate-y-1/2 absolute top-1/2 left-2 grid size-11 place-items-center rounded-full bg-white/10 hover:bg-white/20"
                  >
                    <ChevronLeft className="size-6" aria-hidden />
                  </button>
                  <button
                    type="button"
                    onClick={() => go(1)}
                    aria-label="Foto siguiente"
                    className="-translate-y-1/2 absolute top-1/2 right-2 grid size-11 place-items-center rounded-full bg-white/10 hover:bg-white/20"
                  >
                    <ChevronRight className="size-6" aria-hidden />
                  </button>
                </>
              )}
            </div>
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}
