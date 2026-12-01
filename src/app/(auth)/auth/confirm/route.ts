import { ensureFamilyForUser } from '@/lib/bootstrap-family';
import { env } from '@/lib/env';
import { publicOrigin } from '@/lib/public-origin';
import { createClient } from '@/lib/supabase/server';
import { type NextRequest, NextResponse } from 'next/server';

/**
 * Maneja el link que viene en el email de confirmación de Supabase.
 *
 * Supabase manda al usuario a `/auth/confirm?token_hash=...&type=signup&next=...`.
 * Acá llamamos a `verifyOtp` con esos parámetros; en éxito el cookie de
 * sesión se setea, garantizamos que tenga family_group + admin membership
 * (bootstrap idempotente) y redirigimos al `next` (default /home).
 *
 * Si falta el token o falla la verificación, redirigimos a /login con un
 * mensaje de error en query.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  // No `new URL(request.url).origin`: detrás de Caddy da localhost.
  const origin = publicOrigin(request, env.NEXT_PUBLIC_APP_URL);
  const tokenHash = searchParams.get('token_hash');
  const type = searchParams.get('type') as
    | 'signup'
    | 'invite'
    | 'magiclink'
    | 'recovery'
    | 'email_change'
    | 'email'
    | null;
  const next = searchParams.get('next') ?? '/home';
  // Con la plantilla de mail por defecto de Supabase ({{ .ConfirmationURL }})
  // el link no trae token_hash: Supabase verifica de su lado y vuelve acá con
  // `?code=` (PKCE). Ese código solo se puede canjear en el mismo navegador
  // que pidió el mail; la plantilla con token_hash anda en cualquiera.
  const code = searchParams.get('code');

  if (!code && (!tokenHash || !type)) {
    return NextResponse.redirect(`${origin}/login?error=confirm_invalid_link`);
  }

  const supabase = await createClient();
  const { data, error } =
    tokenHash && type
      ? await supabase.auth.verifyOtp({ type, token_hash: tokenHash })
      : await supabase.auth.exchangeCodeForSession(code as string);

  if (error) {
    return NextResponse.redirect(`${origin}/login?error=confirm_failed`);
  }

  // Lookup de familia: si el user no tiene membership (caso raro: alguien
  // confirmó un mail viejo de cuando había signup público, o un magic
  // link de recovery sin grupo asignado), lo mandamos a /signup con un
  // mensaje claro. La función ya no auto-crea grupos — eso pasa solo
  // vía redeem de código o createMemberAction.
  if (data.user) {
    const groupId = await ensureFamilyForUser(data.user.id);
    if (!groupId) {
      return NextResponse.redirect(`${origin}/signup?error=no_family`);
    }
  }

  const safeNext = next.startsWith('/') && !next.startsWith('//') ? next : '/home';
  return NextResponse.redirect(`${origin}${safeNext}`);
}
