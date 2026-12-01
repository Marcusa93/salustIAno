import 'server-only';

import { env } from '@/lib/env';

/**
 * ¿Está activado el login con Google en Supabase? Lo pregunta al endpoint
 * público `/auth/v1/settings` (no necesita la secret key) y lo cachea 5 min.
 * Así el botón aparece solo cuando el proveedor está configurado, sin
 * redeploy, y nunca se muestra un botón que tira "provider is not enabled".
 */
export async function isGoogleAuthEnabled(): Promise<boolean> {
  try {
    const res = await fetch(`${env.NEXT_PUBLIC_SUPABASE_URL}/auth/v1/settings`, {
      headers: { apikey: env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY },
      next: { revalidate: 300 },
      signal: AbortSignal.timeout(3000),
    });
    if (!res.ok) return false;
    const settings = (await res.json()) as { external?: { google?: boolean } };
    return settings.external?.google === true;
  } catch {
    return false;
  }
}
