/**
 * Origen público (https://salu.marcorossi.com.ar) para armar redirecciones
 * desde un route handler.
 *
 * En la VPS, Next corre detrás de Caddy con `next start -H 127.0.0.1`, y
 * `new URL(request.url).origin` devuelve la dirección interna
 * (`https://localhost:3200`): el login con Google y los links de los mails
 * terminaban en localhost. Caddy manda el dominio real en `Host` (o
 * `X-Forwarded-Host`) y el esquema en `X-Forwarded-Proto`, así que se arma
 * desde ahí.
 *
 * Solo se acepta un host que sea el de la app (`appUrl`) o localhost: con
 * cualquier otro se usa `appUrl`, para que un header inventado no pueda
 * mandar a nadie a otro sitio.
 */
export function publicOrigin(request: Pick<Request, 'headers'>, appUrl: string): string {
  const configured = new URL(appUrl);
  const headers = request.headers;
  const host = (headers.get('x-forwarded-host') ?? headers.get('host') ?? '')
    .split(',')[0]
    ?.trim()
    .toLowerCase();
  const proto = (headers.get('x-forwarded-proto') ?? '').split(',')[0]?.trim().toLowerCase();

  if (!host) return configured.origin;

  const hostname = host.replace(/:\d+$/, '');
  const isLocal = hostname === 'localhost' || hostname === '127.0.0.1';
  if (hostname !== configured.hostname && !isLocal) return configured.origin;

  // El dominio de la app: siempre su origen configurado (con su esquema).
  if (!isLocal) return configured.origin;
  // localhost con https adelante es la dirección interna detrás de Caddy, no
  // un entorno de desarrollo: se usa el dominio configurado.
  if (proto === 'https') return configured.origin;
  return `http://${host}`;
}
