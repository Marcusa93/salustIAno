'use client';

import { GROUP_COLOR_VAR, GROUP_LABELS, categoryMeta } from '@/lib/expenses/categories';
import { compactPesos, formatPesos, shortMonthLabel } from '@/lib/expenses/money';
import type { CategoryTotal, MonthPoint } from '@/lib/expenses/summary';
import { cn } from '@/lib/utils';
import type { Route } from 'next';
import { useRouter } from 'next/navigation';
import { type PointerEvent, type ReactNode, useEffect, useRef, useState } from 'react';

/* Pautas (skill dataviz): marcas finas con 4 px de radio en la punta, 2 px de
   separación entre segmentos, grilla tenue, leyenda siempre que haya más de
   una serie y tooltip al pasar o tocar. Los colores salen de --money-*. */

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setWidth(entry?.contentRect.width ?? 0));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, width] as const;
}

function niceMax(value: number): number {
  if (value <= 0) return 1;
  const exp = 10 ** Math.floor(Math.log10(value));
  const n = value / exp;
  const step = n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10;
  return step * exp;
}

export function Legend({ items }: { items: { label: string; color: string; dashed?: boolean }[] }) {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-muted-foreground text-xs">
      {items.map((it) => (
        <li key={it.label} className="flex items-center gap-1.5">
          {it.dashed ? (
            <span
              aria-hidden
              className="h-0 w-4 border-t-2 border-dashed"
              style={{ borderColor: it.color }}
            />
          ) : (
            <span aria-hidden className="size-2.5 rounded-sm" style={{ background: it.color }} />
          )}
          {it.label}
        </li>
      ))}
    </ul>
  );
}

function Tooltip({
  x,
  y,
  width,
  children,
}: { x: number; y: number; width: number; children: ReactNode }) {
  const tipWidth = 176;
  const left = Math.min(Math.max(x - tipWidth / 2, 0), Math.max(width - tipWidth, 0));
  return (
    <div
      aria-live="polite"
      className="pointer-events-none absolute z-10 rounded-xl bg-popover px-3 py-2 text-popover-foreground text-xs shadow-lg ring-1 ring-foreground/10"
      style={{ left, top: Math.max(y - 8, 0), width: tipWidth, transform: 'translateY(-100%)' }}
    >
      {children}
    </div>
  );
}

function TipRow({
  color,
  label,
  value,
  strong,
}: { color?: string; label: string; value: string; strong?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="flex items-center gap-1.5 text-muted-foreground">
        {color && <span aria-hidden className="size-2 rounded-sm" style={{ background: color }} />}
        {label}
      </span>
      <span className={cn('tabular-nums', strong && 'font-medium text-foreground')}>{value}</span>
    </div>
  );
}

/* ─────────────────────────── Últimos meses ─────────────────────────── */

export function MonthlyBarsChart({
  data,
  selected,
  currentMonth,
}: {
  data: MonthPoint[];
  /** Mes que se está mirando (se resalta). */
  selected: string;
  currentMonth: string;
}) {
  const router = useRouter();
  const [ref, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const height = 200;
  const padTop = 12;
  const padBottom = 26;
  const axisW = 54;
  const plotW = Math.max(width - axisW, 0);
  const plotH = height - padTop - padBottom;
  const max = niceMax(Math.max(...data.map((d) => Math.max(d.income, d.casa + d.salu)), 0));
  const y = (v: number) => padTop + plotH - (v / max) * plotH;
  const slot = data.length > 0 ? plotW / data.length : 0;
  const barW = Math.min(18, Math.max(6, slot * 0.26));
  const gap = 4;
  const ticks = [0, max / 2, max];
  const empty = data.every((d) => d.income + d.casa + d.salu === 0);

  return (
    <div ref={ref} className="relative w-full select-none">
      {width > 0 && (
        <svg
          width={width}
          height={height}
          role="img"
          aria-label="Ingresos y gastos de los últimos meses"
        >
          {ticks.map((t) => (
            <g key={t}>
              <line
                x1={axisW}
                x2={width}
                y1={y(t)}
                y2={y(t)}
                stroke="currentColor"
                className="text-border"
                strokeWidth={1}
              />
              <text
                x={axisW - 8}
                y={y(t)}
                dy="0.32em"
                textAnchor="end"
                className="fill-muted-foreground text-[10px]"
              >
                {compactPesos(t)}
              </text>
            </g>
          ))}
          {data.map((d, i) => {
            const cx = axisW + slot * i + slot / 2;
            const incomeX = cx - barW - gap / 2;
            const expX = cx + gap / 2;
            const isSel = d.month === selected;
            const dim = hover !== null ? hover !== i : !isSel;
            const casaTop = y(d.casa);
            const saluTop = y(d.casa + d.salu);
            return (
              <g key={d.month} opacity={dim ? 0.55 : 1}>
                {d.income > 0 && (
                  <rect
                    x={incomeX}
                    y={y(d.income)}
                    width={barW}
                    height={y(0) - y(d.income)}
                    rx={4}
                    fill={GROUP_COLOR_VAR.ingreso}
                  />
                )}
                {d.casa > 0 && (
                  <rect
                    x={expX}
                    y={casaTop}
                    width={barW}
                    height={y(0) - casaTop}
                    rx={4}
                    fill={GROUP_COLOR_VAR.casa}
                  />
                )}
                {d.salu > 0 && (
                  <rect
                    x={expX}
                    y={saluTop}
                    width={barW}
                    height={Math.max(casaTop - saluTop - (d.casa > 0 ? 2 : 0), 1)}
                    rx={4}
                    fill={GROUP_COLOR_VAR.salu}
                  />
                )}
                <text
                  x={cx}
                  y={height - 8}
                  textAnchor="middle"
                  className={cn(
                    'text-[11px]',
                    isSel ? 'fill-foreground font-medium' : 'fill-muted-foreground',
                  )}
                >
                  {shortMonthLabel(d.month, currentMonth)}
                </text>
                {/* Zona de toque más grande que la barra; es un link al mes. */}
                <a
                  href={`/gastos?mes=${d.month}`}
                  aria-label={`Ver ${shortMonthLabel(d.month, currentMonth)}`}
                  onClick={(e) => {
                    e.preventDefault();
                    router.push(`/gastos?mes=${d.month}` as Route);
                  }}
                  onFocus={() => setHover(i)}
                  onBlur={() => setHover(null)}
                >
                  <rect
                    x={axisW + slot * i}
                    y={padTop}
                    width={slot}
                    height={plotH + padBottom}
                    fill="transparent"
                    className="cursor-pointer"
                    onPointerEnter={() => setHover(i)}
                    onPointerLeave={() => setHover(null)}
                  />
                </a>
              </g>
            );
          })}
        </svg>
      )}
      {empty && width > 0 && (
        <p className="absolute inset-x-0 top-16 text-center text-muted-foreground text-sm">
          Todavía no hay movimientos en estos meses.
        </p>
      )}
      {hover !== null && data[hover] && width > 0 && (
        <Tooltip
          x={axisW + slot * hover + slot / 2}
          y={y(Math.max(data[hover].income, data[hover].casa + data[hover].salu))}
          width={width}
        >
          <p className="mb-1 font-medium text-foreground capitalize">
            {shortMonthLabel(data[hover].month, currentMonth)}
          </p>
          <TipRow
            color={GROUP_COLOR_VAR.ingreso}
            label="Ingresos"
            value={formatPesos(data[hover].income)}
          />
          <TipRow color={GROUP_COLOR_VAR.casa} label="Casa" value={formatPesos(data[hover].casa)} />
          <TipRow color={GROUP_COLOR_VAR.salu} label="Salu" value={formatPesos(data[hover].salu)} />
          <div className="mt-1 border-border/60 border-t pt-1">
            <TipRow
              label="Balance"
              value={formatPesos(data[hover].income - data[hover].casa - data[hover].salu)}
              strong
            />
          </div>
        </Tooltip>
      )}
    </div>
  );
}

/* ─────────────────────────── Ritmo del mes ─────────────────────────── */

export function CumulativeLineChart({
  current,
  previous,
  currentLabel,
  previousLabel,
}: {
  current: (number | null)[];
  previous: (number | null)[];
  currentLabel: string;
  previousLabel: string;
}) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const height = 180;
  const padTop = 12;
  const padBottom = 22;
  const axisW = 54;
  const plotW = Math.max(width - axisW - 8, 0);
  const plotH = height - padTop - padBottom;
  const days = Math.max(current.length, previous.length, 1);
  const values = [...current, ...previous].filter((v): v is number => v !== null);
  const max = niceMax(Math.max(...values, 0));
  const x = (i: number) => axisW + (days > 1 ? (i / (days - 1)) * plotW : 0);
  const y = (v: number) => padTop + plotH - (v / max) * plotH;
  const path = (series: (number | null)[]) =>
    series
      .map((v, i) =>
        v === null ? null : `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(v).toFixed(1)}`,
      )
      .filter(Boolean)
      .join(' ');
  const lastIdx = current.reduce<number>((acc, v, i) => (v !== null ? i : acc), -1);
  const ticks = [0, max / 2, max];

  function onMove(e: PointerEvent<SVGRectElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const rel = (e.clientX - rect.left) / Math.max(rect.width, 1);
    setHover(Math.min(days - 1, Math.max(0, Math.round(rel * (days - 1)))));
  }

  return (
    <div ref={ref} className="relative w-full select-none">
      {width > 0 && (
        <svg
          width={width}
          height={height}
          role="img"
          aria-label={`Gasto acumulado de ${currentLabel} contra ${previousLabel}`}
        >
          {ticks.map((t) => (
            <g key={t}>
              <line
                x1={axisW}
                x2={width}
                y1={y(t)}
                y2={y(t)}
                stroke="currentColor"
                className="text-border"
                strokeWidth={1}
              />
              <text
                x={axisW - 8}
                y={y(t)}
                dy="0.32em"
                textAnchor="end"
                className="fill-muted-foreground text-[10px]"
              >
                {compactPesos(t)}
              </text>
            </g>
          ))}
          {[1, 10, 20, days].map((d) => (
            <text
              key={d}
              x={x(d - 1)}
              y={height - 6}
              textAnchor="middle"
              className="fill-muted-foreground text-[10px]"
            >
              {d}
            </text>
          ))}
          <path
            d={path(previous)}
            fill="none"
            stroke="var(--muted-foreground)"
            strokeWidth={2}
            strokeDasharray="4 4"
            strokeLinecap="round"
            opacity={0.6}
          />
          <path
            d={path(current)}
            fill="none"
            stroke={GROUP_COLOR_VAR.casa}
            strokeWidth={2}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          {lastIdx >= 0 && current[lastIdx] !== null && (
            <circle
              cx={x(lastIdx)}
              cy={y(current[lastIdx] as number)}
              r={4}
              fill={GROUP_COLOR_VAR.casa}
              stroke="var(--card)"
              strokeWidth={2}
            />
          )}
          {hover !== null && (
            <line
              x1={x(hover)}
              x2={x(hover)}
              y1={padTop}
              y2={padTop + plotH}
              stroke="var(--muted-foreground)"
              strokeWidth={1}
              opacity={0.5}
            />
          )}
          <rect
            x={axisW}
            y={padTop}
            width={plotW}
            height={plotH}
            fill="transparent"
            onPointerMove={onMove}
            onPointerDown={onMove}
            onPointerLeave={() => setHover(null)}
          />
        </svg>
      )}
      {hover !== null && width > 0 && (
        <Tooltip x={x(hover)} y={padTop + 8} width={width}>
          <p className="mb-1 font-medium text-foreground">Día {hover + 1}</p>
          <TipRow
            color={GROUP_COLOR_VAR.casa}
            label={currentLabel}
            value={
              current[hover] !== null && current[hover] !== undefined
                ? formatPesos(current[hover] as number)
                : '—'
            }
          />
          <TipRow
            color="var(--muted-foreground)"
            label={previousLabel}
            value={
              previous[hover] !== null && previous[hover] !== undefined
                ? formatPesos(previous[hover] as number)
                : '—'
            }
          />
        </Tooltip>
      )}
    </div>
  );
}

/* ─────────────────────────── Por categoría ─────────────────────────── */

export function CategoryBars({ items }: { items: CategoryTotal[] }) {
  const max = Math.max(...items.map((i) => i.total), 1);
  return (
    <ul className="flex flex-col gap-3.5">
      {items.map((item) => {
        const meta = categoryMeta(item.category);
        const Icon = meta.Icon;
        return (
          <li key={item.category} className="group flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2 text-sm">
              <span className="flex min-w-0 items-center gap-2 text-foreground">
                <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                <span className="truncate">{meta.label}</span>
              </span>
              <span className="shrink-0 text-foreground tabular-nums">
                {formatPesos(item.total)}
                <span className="ml-2 text-muted-foreground text-xs">
                  {Math.round(item.share * 100)}%
                </span>
              </span>
            </div>
            <div
              className="h-2 overflow-hidden rounded-full bg-muted"
              title={`${item.count} ${item.count === 1 ? 'movimiento' : 'movimientos'}`}
            >
              <div
                className="h-full rounded-full transition-[width] duration-700 ease-out"
                style={{
                  width: `${Math.max(2, (item.total / max) * 100)}%`,
                  background: GROUP_COLOR_VAR[item.group],
                }}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}

/* ─────────────────────────── Casa vs Salu ─────────────────────────── */

export function GroupSplit({ casa, salu }: { casa: number; salu: number }) {
  const total = casa + salu;
  const saluPct = total > 0 ? Math.round((salu / total) * 100) : 0;
  const casaPct = total > 0 ? 100 - saluPct : 0;
  return (
    <div className="flex flex-col gap-3">
      <div className="flex h-3 gap-0.5 overflow-hidden rounded-full bg-muted">
        {casa > 0 && (
          <div
            className="h-full rounded-full transition-[width] duration-700"
            style={{ width: `${casaPct}%`, background: GROUP_COLOR_VAR.casa }}
          />
        )}
        {salu > 0 && (
          <div
            className="h-full rounded-full transition-[width] duration-700"
            style={{ width: `${saluPct}%`, background: GROUP_COLOR_VAR.salu }}
          />
        )}
      </div>
      <dl className="grid grid-cols-2 gap-2 text-sm">
        {(['casa', 'salu'] as const).map((g) => (
          <div key={g} className="flex flex-col">
            <dt className="flex items-center gap-1.5 text-muted-foreground text-xs">
              <span
                aria-hidden
                className="size-2.5 rounded-sm"
                style={{ background: GROUP_COLOR_VAR[g] }}
              />
              {GROUP_LABELS[g]}
            </dt>
            <dd className="text-foreground tabular-nums">
              {formatPesos(g === 'casa' ? casa : salu)}
              <span className="ml-1.5 text-muted-foreground text-xs">
                {g === 'casa' ? casaPct : saluPct}%
              </span>
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
