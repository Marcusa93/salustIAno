'use client';

import type { LetterFinale } from '@/lib/carta/manifest';
import { easeWarm } from '@/lib/motion';
import { motion } from 'motion/react';

const STRIPES = ['bg-carta-glow', 'bg-carta-rose', 'bg-carta-seal'] as const;

/** La contratapa del disco, con sus créditos. */
export function BackCover({ credits }: { credits: NonNullable<LetterFinale['credits']> }) {
  return (
    <motion.div
      className="mx-auto w-full max-w-[20rem] bg-carta-paper px-6 pt-6 pb-7 text-carta-ink shadow-[0_24px_44px_-18px_rgb(0_0_0/0.7)]"
      initial={{ opacity: 0, y: 24, rotate: 4 }}
      whileInView={{ opacity: 1, y: 0, rotate: 1.5 }}
      viewport={{ once: true, amount: 0.4 }}
      transition={{ duration: 1.2, ease: easeWarm }}
    >
      <p className="font-display text-2xl italic">{credits.title}</p>
      <div aria-hidden className="mt-3 flex flex-col gap-1">
        {STRIPES.map((stripe) => (
          <span key={stripe} className={`h-1 ${stripe}`} />
        ))}
      </div>
      <dl className="mt-5 flex flex-col gap-2.5">
        {credits.items.map((item) => (
          <div key={item.role} className="flex items-baseline justify-between gap-4">
            <dt className="text-carta-ink-soft text-sm">{item.role}</dt>
            <dd className="text-right font-display text-lg leading-tight">{item.name}</dd>
          </div>
        ))}
      </dl>
      {credits.note && (
        <p className="mt-5 border-carta-ink/15 border-t pt-4 text-carta-ink-soft text-sm">
          {credits.note}
        </p>
      )}
    </motion.div>
  );
}
