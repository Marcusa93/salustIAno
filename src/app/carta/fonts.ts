import type { LetterManifest } from '@/lib/carta/manifest';
import { Caprasimo, Caveat, Newsreader, Reenie_Beanie } from 'next/font/google';

// Letra manuscrita solo para las cartas: no se descarga en el resto de la app.
const caveat = Caveat({
  variable: '--font-caveat',
  subsets: ['latin', 'latin-ext'],
  display: 'swap',
});

// Tema "vinilo". Sin preload: las demás cartas no las usan.
const viniloTitulo = Caprasimo({
  variable: '--font-vinilo-titulo',
  weight: '400',
  subsets: ['latin'],
  display: 'swap',
  preload: false,
});
const viniloTexto = Newsreader({
  variable: '--font-vinilo-texto',
  subsets: ['latin'],
  display: 'swap',
  preload: false,
});
const viniloNota = Reenie_Beanie({
  variable: '--font-vinilo-nota',
  weight: '400',
  subsets: ['latin'],
  display: 'swap',
  preload: false,
});

/** Letras y colores de una carta según su tema. */
export function letterClassName(theme?: LetterManifest['theme']): string {
  if (theme === 'vinilo') {
    return `${viniloTitulo.variable} ${viniloTexto.variable} ${viniloNota.variable} letter-serif carta-vinilo`;
  }
  return `${caveat.variable} letter-serif`;
}
