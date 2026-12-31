-- Acceso a las cuentas:
--   is_active: desactivar un gimnasio o una cuenta sin borrar nada. Todo lo existente queda activo.
--   password_changed_at: cerrar las sesiones abiertas cuando se restablece la contraseña.
-- Si las columnas ya existen, no hace nada. Ejecutar ANTES de desplegar el backend que las usa.

ALTER TABLE public.gyms ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS password_changed_at TIMESTAMPTZ;
