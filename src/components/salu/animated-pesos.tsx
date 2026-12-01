'use client';

import { formatPesos } from '@/lib/expenses/money';
import { animate } from 'motion';
import { useEffect, useRef } from 'react';

/** Un monto en pesos que cuenta hasta su valor (respeta "reducir movimiento"). */
export function AnimatedPesos({
  value,
  className,
  signed = false,
}: {
  value: number;
  className?: string;
  /** Muestra "+" adelante si es positivo. */
  signed?: boolean;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const prev = useRef(0);
  const format = (v: number) => `${signed && v > 0 ? '+' : ''}${formatPesos(Math.round(v))}`;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const from = prev.current;
    prev.current = value;
    if (reduce || from === value) {
      el.textContent = format(value);
      return;
    }
    const controls = animate(from, value, {
      duration: 0.8,
      ease: [0.25, 0.46, 0.45, 0.94],
      onUpdate: (v) => {
        el.textContent = format(v);
      },
    });
    return () => controls.stop();
    // biome-ignore lint/correctness/useExhaustiveDependencies: format depende solo de signed
  }, [value, signed]);

  return (
    <span ref={ref} className={className}>
      {format(value)}
    </span>
  );
}
