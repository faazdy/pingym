-- Estado activo de gimnasios y cuentas: permite desactivar el acceso sin borrar nada.
-- Todo lo existente queda activo. Si las columnas ya existen, no hace nada.
-- Ejecutar ANTES de desplegar el backend que las usa.

ALTER TABLE public.gyms ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT TRUE;
