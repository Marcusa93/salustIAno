import { PageHeader } from '@/components/salu/page-header';
import { loadCarePlans } from '@/lib/care-plan/load';
import { createClient } from '@/lib/supabase/server';
import { ArrowLeft } from 'lucide-react';
import type { Metadata, Route } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { MenuForm } from '../_components/menu-form';
import { RoutineForm } from '../_components/routine-form';

export const metadata: Metadata = {
  title: 'Editar rutina y menú',
};

export default async function EditarRutinaPage({
  searchParams,
}: {
  searchParams: Promise<{ parte?: string }>;
}) {
  const { parte } = await searchParams;
  const isMenu = parte === 'menu';

  const supabase = await createClient();
  const [{ data: userData }, { data: child }] = await Promise.all([
    supabase.auth.getUser(),
    supabase
      .from('child_profiles')
      .select('id')
      .is('deleted_at', null)
      .order('created_at', { ascending: true })
      .limit(1)
      .maybeSingle(),
  ]);
  if (!child) redirect('/rutina' as Route);

  const [plans, { data: membership }] = await Promise.all([
    loadCarePlans(supabase, child.id),
    supabase
      .from('family_memberships')
      .select('role')
      .eq('user_id', userData.user?.id ?? '')
      .is('deleted_at', null)
      .maybeSingle(),
  ]);
  const canEdit =
    plans.storageAvailable && (membership?.role === 'admin' || membership?.role === 'caregiver');
  if (!canEdit) redirect('/rutina' as Route);

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-8 pb-10">
      <Link
        href={'/rutina' as Route}
        className="inline-flex items-center gap-1 self-start text-muted-foreground text-sm"
      >
        <ArrowLeft className="size-4" aria-hidden />
        Rutina y menú
      </Link>
      <PageHeader
        eyebrow="Cuidar · Rutina"
        title={isMenu ? 'Editar el menú' : 'Editar la rutina'}
        description="Lo que guardes lo ve toda la familia. La versión anterior queda guardada."
      />
      {isMenu ? <MenuForm initial={plans.menu} /> : <RoutineForm initial={plans.routine} />}
    </div>
  );
}
