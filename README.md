# Gestión de Pruebas Integrales

Aplicación web moderna para el registro y gestión de pruebas de aplicativos (SFL, SPL, SCA).

## 1. Arquitectura de la Aplicación

La solución sigue una arquitectura **JAMstack** optimizada para rendimiento y facilidad de mantenimiento.

### Frontend
- **Framework**: [Next.js 14+](https://nextjs.org/) (App Router) para renderizado y enrutamiento.
- **Estilos**: [Tailwind CSS](https://tailwindcss.com/) para un diseño responsivo, moderno y mantenible.
- **Componentes**: React con TypeScript para seguridad de tipos.
- **Iconos**: `lucide-react` para interfaz visual limpia.

### Backend y Base de Datos
- **Plataforma**: [Supabase](https://supabase.com/) (Backend-as-a-Service).
- **Base de Datos**: PostgreSQL para almacenamiento relacional estructurado.
- **Autenticación**: Supabase Auth (Email/Password) gestionada desde el cliente.
- **Almacenamiento**: Supabase Storage para guardar las evidencias (imágenes) de las pruebas.

### Flujo de Datos
1. El usuario se autentica (Login) contra Supabase Auth.
2. El Dashboard obtiene estadísticas en tiempo real consultando la tabla `tests`.
3. El registro de pruebas envía datos a la tabla `tests` e imágenes al Storage, guardando referencias en `test_images`.
4. Un **Trigger de Base de Datos** se encarga automáticamente de generar el consecutivo (ej: SFL-0001) para evitar condiciones de carrera y mantener la integridad.

## 2. Estructura de Base de Datos

El diseño consta de dos tablas principales y triggers de automatización.

### Tablas Principales

| Tabla | Descripción |
|-------|-------------|
| `tests` | Almacena la información central de cada prueba, incluyendo estado y consecutivos. |
| `test_images` | Almacena las URL de las imágenes adjuntas, vinculadas a un test. |

### Queries SQL

Ejecuta el siguiente script en el **SQL Editor** de tu proyecto Supabase para configurar toda la infraestructura:

```sql
-- 1. Habilitar extensión UUID
create extension if not exists "uuid-ossp";

-- 2. Tabla de Pruebas (test)
create table tests (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references auth.users not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  test_date date not null,
  application text not null check (application in ('SFL', 'SPL', 'SCA')),
  consecutive_index int not null,
  consecutive_code text not null,
  description text,
  status text not null check (status in ('Pendiente ingeniería', 'Pendiente por mi', 'Finalizada')) default 'Pendiente ingeniería'
);

-- Políticas de Seguridad (RLS)
alter table tests enable row level security;
create policy "Acceso total para usuarios autenticados" on tests 
  for all using (auth.role() = 'authenticated');

-- 3. Tabla de Imágenes (test_images)
create table test_images (
  id uuid default uuid_generate_v4() primary key,
  test_id uuid references tests(id) on delete cascade not null,
  storage_path text not null,
  public_url text not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table test_images enable row level security;
create policy "Acceso total para usuarios autenticados" on test_images 
  for all using (auth.role() = 'authenticated');

-- 4. Función y Trigger para Consecutivo Automático (Ej: SPL-0005)
create or replace function generate_consecutive_code()
returns trigger as $$
declare
  next_index int;
begin
  -- Obtener el siguiente índice para el aplicativo específico
  select coalesce(max(consecutive_index), 0) + 1 into next_index
  from tests
  where application = new.application;

  -- Asignar índice y formatear código
  new.consecutive_index := next_index;
  new.consecutive_code := new.application || '-' || lpad(next_index::text, 4, '0');

  return new;
end;
$$ language plpgsql;

create trigger set_consecutive_code
before insert on tests
for each row
execute function generate_consecutive_code();

-- 5. Configurar Storage (Bucket 'evidence')
insert into storage.buckets (id, name, public) values ('evidence', 'evidence', true);

create policy "Permitir ver evidencias a autenticados" 
on storage.objects for select 
using ( bucket_id = 'evidence' );

create policy "Permitir subir evidencias a autenticados" 
on storage.objects for insert 
with check ( bucket_id = 'evidence' and auth.role() = 'authenticated' );
```

## 3. Instalación y Ejecución

1. Rellenar `.env.local` con tus credenciales de Supabase:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=tu_url
   NEXT_PUBLIC_SUPABASE_ANON_KEY=tu_anon_key
   ```
2. Instalar dependencias:
   ```bash
   npm install
   ```
3. Correr entorno de desarrollo:
   ```bash
   npm run dev
   ```
