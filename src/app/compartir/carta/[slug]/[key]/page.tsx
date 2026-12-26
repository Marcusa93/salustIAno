import { LetterExperience } from '@/app/carta/[slug]/_components/letter-experience';
import { letterClassName } from '@/app/carta/fonts';
import { loadLetterByKey } from '@/lib/carta/load-letter';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { cache } from 'react';

/**
 * Una carta de la familia abierta con su enlace, sin cuenta. Solo existe
 * mientras el manifest tenga `linkKey`: al sacarla, el enlace deja de andar.
 */
export const dynamic = 'force-dynamic';

const load = cache(loadLetterByKey);

interface PageProps {
  params: Promise<{ slug: string; key: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug, key } = await params;
  const result = await load(slug, key);
  const title = result.ok ? result.letter.envelope.to : 'Una carta';
  const description = result.ok ? result.letter.envelope.hint : '';
  return {
    title: { absolute: title },
    description,
    robots: 'noindex, nofollow',
    referrer: 'no-referrer',
    // Sin imagen: la vista previa de WhatsApp no adelanta nada.
    openGraph: { title, description, type: 'website', locale: 'es_AR', images: [] },
    twitter: { card: 'summary', title, description, images: [] },
  };
}

export default async function SharedLetterPage({ params }: PageProps) {
  const { slug, key } = await params;
  const result = await load(slug, key);
  if (!result.ok) notFound();

  return (
    <div className={letterClassName(result.letter.theme)}>
      <LetterExperience letter={result.letter} />
    </div>
  );
}
