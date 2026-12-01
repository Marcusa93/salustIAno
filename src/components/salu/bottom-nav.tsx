'use client';

import { cn } from '@/lib/utils';
import { Baby, BookHeart, Home, ImageIcon, UtensilsCrossed } from 'lucide-react';
import type { Route } from 'next';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

// Bottom nav mobile: 5 ítems, los de uso diario. Comidas entró cuando
// Salu empezó con sólidos; Diversión (/crear) y Familia siguen en el menú
// de arriba.
const items = [
  { href: '/home', label: 'Inicio', icon: Home },
  { href: '/cuidar', label: 'Cuidar', icon: Baby },
  { href: '/comidas', label: 'Comidas', icon: UtensilsCrossed },
  { href: '/timeline', label: 'Registro', icon: BookHeart },
  { href: '/album', label: 'Álbum', icon: ImageIcon },
] as const;

export function BottomNav() {
  const pathname = usePathname();

  return (
    // Píldora flotante de vidrio (rediseño bento): no pega contra el borde y
    // respeta el área segura del iPhone.
    <nav
      className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 rounded-[1.75rem] bg-background/75 p-1.5 shadow-[0_18px_40px_-18px_var(--elevation)] ring-1 ring-foreground/[0.08] backdrop-blur-xl backdrop-saturate-150 md:hidden"
      aria-label="Navegación principal"
    >
      <div className="flex gap-1">
        {items.map(({ href, label, icon: Icon }) => {
          const isActive =
            href === '/home'
              ? pathname === href
              : pathname === href || pathname.startsWith(`${href}/`);
          return (
            <Link
              key={href}
              href={href as Route}
              aria-current={isActive ? 'page' : undefined}
              className={cn(
                'group/bnav relative flex min-h-[52px] min-w-[44px] flex-1 flex-col items-center justify-center gap-0.5 rounded-[1.35rem] px-1 py-1.5 font-medium text-[10px] tracking-wide transition-all duration-200 active:scale-95',
                isActive
                  ? 'bg-primary/12 text-primary'
                  : 'text-muted-foreground hover:bg-muted/50 hover:text-foreground',
              )}
            >
              <Icon className={cn('size-5', isActive && 'scale-110')} aria-hidden />
              {/* Label se oculta en pantallas muy chicas (<360px) para que
                  el ícono respire. En ≥360px se muestra normal. */}
              <span className="hidden truncate min-[360px]:inline">{label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
