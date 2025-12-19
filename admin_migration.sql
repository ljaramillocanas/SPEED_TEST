-- ==========================================
-- ADMIN MODULES - SQL UPDATES
-- ==========================================
-- Ejecutar estas queries en Supabase SQL Editor
-- IMPORTANTE: Ejecutar en orden

-- ==========================================
-- 1. ACTUALIZAR TABLA PROFILES
-- ==========================================
-- Agregar campo is_active para soft delete de usuarios
ALTER TABLE profiles ADD COLUMN is_active boolean DEFAULT true NOT NULL;

-- ==========================================
-- 2. CREAR TABLA TEST_STATUSES
-- ==========================================
-- Tabla para estados personalizables
CREATE TABLE test_statuses (
  id uuid DEFAULT uuid_generate_v4() PRIMARY KEY,
  name text UNIQUE NOT NULL,
  color text NOT NULL,
  is_active boolean DEFAULT true NOT NULL,
  sort_order int NOT NULL DEFAULT 0,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable RLS
ALTER TABLE test_statuses ENABLE ROW LEVEL SECURITY;

-- ==========================================
-- 3. RLS POLICIES PARA TEST_STATUSES
-- ==========================================
-- Lectura para todos los usuarios autenticados
CREATE POLICY "Enable read access for authenticated users" 
  ON test_statuses FOR SELECT 
  USING (auth.role() = 'authenticated');

-- Solo admin puede insertar
CREATE POLICY "Enable insert for admin users" 
  ON test_statuses FOR INSERT 
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Solo admin puede actualizar
CREATE POLICY "Enable update for admin users" 
  ON test_statuses FOR UPDATE 
  USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Solo admin puede eliminar
CREATE POLICY "Enable delete for admin users" 
  ON test_statuses FOR DELETE 
  USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- ==========================================
-- 4. INSERTAR ESTADOS INICIALES
-- ==========================================
-- Migrar estados hardcoded a la nueva tabla
INSERT INTO test_statuses (name, color, sort_order) VALUES
  ('Pendiente ingeniería', '#EAB308', 1),
  ('Pendiente por mi', '#F97316', 2),
  ('Finalizada', '#22C55E', 3);

-- ==========================================
-- 5. MIGRAR TABLA TESTS
-- ==========================================
-- Agregar columna status_id
ALTER TABLE tests ADD COLUMN status_id uuid REFERENCES test_statuses(id);

-- Migrar datos existentes de status a status_id
UPDATE tests SET status_id = (
  SELECT id FROM test_statuses WHERE name = tests.status
);

-- Hacer status_id NOT NULL
ALTER TABLE tests ALTER COLUMN status_id SET NOT NULL;

-- Eliminar columna antigua status
ALTER TABLE tests DROP COLUMN status;

-- ==========================================
-- 6. ACTUALIZAR ÍNDICES
-- ==========================================
-- Reemplazar índice de status por status_id
DROP INDEX IF EXISTS idx_tests_status;
CREATE INDEX idx_tests_status_id ON tests(status_id);

-- ==========================================
-- 7. ASIGNAR PRIMER ADMIN (OPCIONAL)
-- ==========================================
-- Descomentar y modificar con tu email
-- UPDATE profiles 
-- SET role = 'admin' 
-- WHERE email = 'tu@email.com';

-- ==========================================
-- VERIFICACIÓN
-- ==========================================
-- Ejecutar para verificar que todo funcionó:

-- Ver estados creados
-- SELECT * FROM test_statuses ORDER BY sort_order;

-- Ver que tests migraron correctamente
-- SELECT COUNT(*) FROM tests WHERE status_id IS NOT NULL;

-- Ver usuarios y sus roles
-- SELECT email, full_name, role, is_active FROM profiles;
