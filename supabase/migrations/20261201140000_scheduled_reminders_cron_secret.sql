-- ============================================================================
-- scheduled-reminders solo acepta llamadas del cron.
--
-- La edge function está desplegada con --no-verify-jwt (el cron no manda
-- JWT, ver 20260711120000_fix_scheduled_reminders_cron.sql) y hasta ahora
-- corría todos los avisos con cualquier request: alguien que conociera la URL
-- podía mandarle notificaciones a la familia.
--
-- Desde ahora el cron manda el header x-cron-secret con un secreto
-- compartido, y la función rechaza (401) lo que no lo traiga:
--   - en la base vive en Vault, con el nombre scheduled_reminders_cron_secret;
--   - en la función, en el secret CRON_SECRET.
-- El valor NO va en el repo. Para rotarlo hay que cambiar los dos:
--   select vault.update_secret(id, '<nuevo>') from vault.secrets
--    where name = 'scheduled_reminders_cron_secret';
--   supabase secrets set CRON_SECRET=<nuevo>
--
-- Si el secreto de Vault no existe, el header queda en null y la función
-- rechaza la llamada: falla cerrada, no abierta.
-- ============================================================================

do $$
declare
  v_project_ref text := 'nszwkhwqfezcrvvqskdb';
begin
  if exists (select 1 from cron.job where jobname = 'salu-scheduled-reminders') then
    perform cron.unschedule('salu-scheduled-reminders');
  end if;

  perform cron.schedule(
    'salu-scheduled-reminders',
    '5 * * * *',
    format(
      $cron$
        select net.http_post(
          url := 'https://%s.supabase.co/functions/v1/scheduled-reminders',
          headers := jsonb_build_object(
            'Content-Type', 'application/json',
            'x-cron-secret', (
              select decrypted_secret from vault.decrypted_secrets
              where name = 'scheduled_reminders_cron_secret'
            )
          ),
          body := '{}'::jsonb,
          timeout_milliseconds := 60000
        );
      $cron$,
      v_project_ref
    )
  );
end $$;
