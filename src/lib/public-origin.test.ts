import { describe, expect, it } from 'vitest';
import { publicOrigin } from './public-origin';

const APP = 'https://salu.marcorossi.com.ar';

// `new Request()` de Node descarta el header Host (es "prohibido" en fetch):
// alcanza con un objeto que tenga los headers, como lo que lee la función.
function req(headers: Record<string, string>): Pick<Request, 'headers'> {
  return { headers: new Headers(headers) };
}

describe('publicOrigin', () => {
  it('detrás de Caddy usa el dominio público, no localhost', () => {
    const r = req({ host: 'salu.marcorossi.com.ar', 'x-forwarded-proto': 'https' });
    expect(publicOrigin(r, APP)).toBe('https://salu.marcorossi.com.ar');
  });

  it('respeta X-Forwarded-Host aunque el Host sea el interno', () => {
    const r = req({
      host: '127.0.0.1:3200',
      'x-forwarded-host': 'salu.marcorossi.com.ar',
      'x-forwarded-proto': 'https',
    });
    expect(publicOrigin(r, APP)).toBe('https://salu.marcorossi.com.ar');
  });

  it('en desarrollo usa localhost con su puerto', () => {
    expect(publicOrigin(req({ host: 'localhost:3001' }), APP)).toBe('http://localhost:3001');
  });

  it('un host ajeno no puede desviar la redirección', () => {
    const r = req({ host: 'sitio-malo.com', 'x-forwarded-proto': 'https' });
    expect(publicOrigin(r, APP)).toBe('https://salu.marcorossi.com.ar');
  });

  it('localhost con https adelante es Caddy por dentro: usa el dominio', () => {
    const r = req({ host: 'localhost:3200', 'x-forwarded-proto': 'https' });
    expect(publicOrigin(r, APP)).toBe('https://salu.marcorossi.com.ar');
  });

  it('sin Host usa el dominio configurado', () => {
    expect(publicOrigin(req({}), APP)).toBe('https://salu.marcorossi.com.ar');
  });
});
