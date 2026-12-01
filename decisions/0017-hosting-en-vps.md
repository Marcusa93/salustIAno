# 0017 — La web pasa de Vercel a la VPS

**Estado:** aceptada
**Fecha:** 2026-12-01

## Contexto

La web estaba en Vercel, plan Hobby. Ese plan solo deja crons diarios: un cron más frecuente hizo fallar todos los deploys entre agosto y octubre de 2026 sin aviso. Además, las URLs de cada deploy piden el SSO de Vercel y el resto de los sistemas de Marco ya corren en la VPS compartida (`mr-vps`), con Caddy, systemd y el mismo patrón de despliegue.

## Decisión

La app Next.js corre en la VPS en `https://salu.marcorossi.com.ar`, como `next start` bajo un usuario propio (`salustiano`) detrás de Caddy. Se despliega sola: cada 5 minutos un script se fija si `main` cambió, compila en una carpeta nueva y cambia de versión solo si el build y el chequeo de salud pasan. El aviso diario de las 18:00 lo corre el cron de la VPS con `CRON_SECRET`.

Supabase no se mueve: base, login, fotos, tiempo real y la edge function siguen donde estaban. `salust-ia-no.vercel.app` queda como redirección temporal (307) al dominio nuevo, para no romper los links que ya circulan (por ejemplo `/tibu`).

Los detalles operativos están en `deploy/vps/README.md`.

## Alternativas consideradas

- **Quedarse en Vercel y pasar a Pro.** Resuelve los crons, pero suma un costo mensual para una app familiar cuando la VPS ya está paga.
- **Mover también Supabase a la VPS** (Postgres propio, Garage para las fotos, login propio). Implica reescribir el login, las policies de RLS de 19 migraciones, el tiempo real y los avisos programados. Es un proyecto de semanas sin una necesidad concreta hoy. Si algún día hace falta, la exportación total y los backups ya dejan los datos listos para moverse.
- **Desplegar con GitHub Actions por SSH.** Necesita guardar una clave de la VPS en GitHub. El sondeo desde la VPS no expone nada afuera y tarda como mucho 5 minutos más.

## Consecuencias

- Push a `main` sigue siendo el único paso para publicar.
- Un build roto no tira abajo la versión que anda, y hay `salustiano-deploy --rollback`.
- Se pueden programar tareas tan seguido como haga falta (`/etc/cron.d/salustiano`).
- El endpoint del cron ahora exige `CRON_SECRET`. En Vercel no estaba configurado y cualquiera podía dispararlo.
- La app comparte 2 núcleos y 8 GB con unos 20 servicios: tiene techo de 1 GB de memoria y prioridad baja.
- Las suscripciones push y la PWA instalada van atadas al dominio: cada celular tiene que reinstalar la app y reactivar las notificaciones.
- Si la VPS se cae, la app se cae. No hay réplica.
