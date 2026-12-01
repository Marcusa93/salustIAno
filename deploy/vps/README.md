# salustIAno en la VPS

Desde el 01/12/2026 la app corre en la VPS compartida (`mr-vps`, 2.25.185.242) en
**https://salu.marcorossi.com.ar**. Supabase (base, login, fotos, tiempo real y la
edge function `scheduled-reminders`) sigue igual. `salust-ia-no.vercel.app` solo
redirige al dominio nuevo (ver `vercel.json`). La decisión está en
`decisions/0017-hosting-en-vps.md`.

## Cómo está armado

| Pieza | Dónde |
| --- | --- |
| Usuario Linux sin privilegios | `salustiano` (`/home/salustiano`) |
| Clon de GitHub (solo lectura, HTTPS) | `/home/salustiano/repo` |
| Releases compiladas | `/home/salustiano/releases/<fecha>-<sha>` (quedan las 3 últimas) |
| Release en uso | `/home/salustiano/current` (symlink) |
| Variables de entorno | `/etc/salustiano/app.env` (root:salustiano, 640) |
| Servicio | `salustiano.service`, `next start` en `127.0.0.1:3200` |
| Proxy y HTTPS | `/etc/caddy/salustiano.caddy`, importado en el `Caddyfile` |
| Despliegue y aviso diario | `/etc/cron.d/salustiano` |

Los archivos de esta carpeta son la copia versionada de lo que está instalado.
Si se cambia uno en la VPS, actualizarlo acá también.

## Despliegue

Igual que con Vercel: **push a `main` y listo**. Cada 5 minutos `salustiano-deploy`
se fija si `main` cambió; si cambió, compila en una carpeta nueva y recién si el
build sale bien cambia el symlink y reinicia. Si el build falla, sigue andando la
versión anterior y ese commit no se reintenta hasta que llegue otro.

```bash
ssh mr-vps 'journalctl -t salustiano-deploy -n 50 --no-pager'   # qué pasó
ssh mr-vps 'salustiano-deploy --force'                          # recompilar main ya
ssh mr-vps 'salustiano-deploy --rollback'                       # volver a la anterior
ssh mr-vps 'journalctl -u salustiano -n 100 --no-pager'         # logs de la app
```

Las variables `NEXT_PUBLIC_*` se graban en el build: si se cambia una en
`app.env`, hay que correr `salustiano-deploy --force`. Las demás alcanzan con
`systemctl restart salustiano`.

## Instalar de cero

```bash
useradd -m -s /bin/bash -d /home/salustiano salustiano
mkdir -p /etc/salustiano            # y crear app.env (root:salustiano, 640)
runuser -u salustiano -- mkdir -p /home/salustiano/releases
runuser -u salustiano -- git clone https://github.com/Marcusa93/salustIAno.git /home/salustiano/repo
install -m 755 deploy/vps/salustiano-deploy /usr/local/bin/
install -m 644 deploy/vps/salustiano.service /etc/systemd/system/
install -m 644 deploy/vps/salustiano.caddy /etc/caddy/
install -m 644 deploy/vps/salustiano.cron /etc/cron.d/salustiano
printf 'header = "Authorization: Bearer %s"\n' "<CRON_SECRET de app.env>" > /etc/salustiano/cron.curlrc
chmod 600 /etc/salustiano/cron.curlrc
systemctl daemon-reload && systemctl enable salustiano
salustiano-deploy --force
# Recién cuando el DNS resuelva a la VPS (si no, Let's Encrypt puede bloquear el dominio):
echo 'import /etc/caddy/salustiano.caddy' >> /etc/caddy/Caddyfile
caddy validate --config /etc/caddy/Caddyfile && systemctl reload caddy
```

## Cosas a tener en cuenta

- **Hora del servidor en UTC**, como en Vercel: el código de fechas lo asume.
- **Push y PWA van atados al dominio.** Al pasar de `salust-ia-no.vercel.app` a
  `salu.marcorossi.com.ar` cada celular tiene que volver a instalar la app y
  reactivar las notificaciones en Perfil.
- **Alexa** apunta a `https://salu.marcorossi.com.ar/api/alexa` (Alexa no sigue
  redirecciones).
- **Supabase Auth** tiene que tener `https://salu.marcorossi.com.ar` como Site URL
  y `https://salu.marcorossi.com.ar/**` en Redirect URLs.
