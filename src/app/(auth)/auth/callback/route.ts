import { ensureFamilyForUser } from '@/lib/bootstrap-family';
import { env } from '@/lib/env';
import { publicOrigin } from '@/lib/public-origin';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';
import { type NextRequest, NextResponse } from 'next/server';

/** Una cuenta recién creada por Google sin familia es de alguien no invitado. */
const FRESH_ACCOUNT_MS = 10 * 60 * 1000;

/**
 * Vuelta del login con Google (y de cualquier link con `?code=`). Canjea el
 * código por la sesión con `exchangeCodeForSession`.
 *
 * Salu es solo por invitación: si la cuenta no tiene familia, se cierra la
 * sesión y se vuelve al login con un aviso. Si además la cuenta la acaba de
 * crear Google (alguien que no estaba invitado), se borra para no acumular
 * usuarios sueltos. Las cuentas de la familia con el mismo mail verificado
 * quedan vinculadas solas por Supabase: entran a su cuenta de siempre.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  // No `new URL(request.url).origin`: detrás de Caddy da localhost.
  const origin = publicOrigin(request, env.NEXT_PUBLIC_APP_URL);
  const code = searchParams.get('code');
  const next = searchParams.get('next') ?? '/home';

  if (!code) {
    return NextResponse.redirect(`${origin}/login?error=callback_missing_code`);
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);

  if (error || !data.user) {
    return NextResponse.redirect(`${origin}/login?error=callback_failed`);
  }

  const groupId = await ensureFamilyForUser(data.user.id);
  if (!groupId) {
    await supabase.auth.signOut();
    const user = data.user;
    const identities = user.identities ?? [];
    const onlyGoogle = identities.length > 0 && identities.every((i) => i.provider === 'google');
    const fresh = Date.now() - new Date(user.created_at).getTime() < FRESH_ACCOUNT_MS;
    if (onlyGoogle && fresh) {
      try {
        await createAdminClient().auth.admin.deleteUser(user.id);
      } catch (err) {
        console.error('[auth/callback] no se pudo borrar la cuenta sin familia:', err);
      }
    }
    return NextResponse.redirect(`${origin}/login?error=no_family`);
  }

  const safeNext = next.startsWith('/') && !next.startsWith('//') ? next : '/home';
  return NextResponse.redirect(`${origin}${safeNext}`);
}
