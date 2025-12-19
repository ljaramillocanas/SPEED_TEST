-- ==========================================
-- ROLLBACK: TEMP FIX FOR STATUS MIGRATION
-- ==========================================
-- Este script temporalmente revierte el cambio de status
-- para que la aplicación funcione mientras se actualizan las páginas

-- Agregar columna status nuevamente (temporal)
ALTER TABLE tests ADD COLUMN status text;

-- Copiar datos de status_id a status
UPDATE tests SET status = (
  SELECT name FROM test_statuses WHERE id = tests.status_id
);

-- Hacer status NOT NULL
ALTER TABLE tests ALTER COLUMN status SET NOT NULL;

-- Ahora la app funcionará con "status" mientras actualizamos el código
-- Después ejecutar admin_migration.sql cuando todo el código esté listo
