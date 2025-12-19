-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- ==========================================
-- USER PROFILES TABLE
-- ==========================================
-- Create 'profiles' table for storing user information
create table profiles (
  id uuid references auth.users on delete cascade primary key,
  email text unique not null,
  full_name text,
  role text default 'user' check (role in ('user', 'admin')),
  avatar_url text,
  is_active boolean default true not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable RLS for profiles
alter table profiles enable row level security;

-- RLS Policies for Profiles
create policy "Public profiles are viewable by everyone" 
  on profiles for select 
  using (true);

create policy "Users can insert their own profile" 
  on profiles for insert 
  with check (auth.uid() = id);

create policy "Users can update their own profile" 
  on profiles for update 
  using (auth.uid() = id);

-- Function to handle new user profile creation
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, new.raw_user_meta_data->>'full_name');
  return new;
end;
$$ language plpgsql security definer;

-- Trigger to automatically create profile on signup
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ==========================================
-- TESTS TABLE
-- ==========================================
-- Create 'tests' table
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

-- Enable RLS
alter table tests enable row level security;

-- Policies
create policy "Enable read access for all users" on tests for select using (auth.role() = 'authenticated');
create policy "Enable insert for authenticated users" on tests for insert with check (auth.role() = 'authenticated');
create policy "Enable update for authenticated users" on tests for update using (auth.role() = 'authenticated');

-- ==========================================
-- TEST IMAGES TABLE
-- ==========================================
create table test_images (
  id uuid default uuid_generate_v4() primary key,
  test_id uuid references tests(id) on delete cascade not null,
  storage_path text not null,
  public_url text not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table test_images enable row level security;
create policy "Enable read access for all users" on test_images for select using (auth.role() = 'authenticated');
create policy "Enable insert for authenticated users" on test_images for insert with check (auth.role() = 'authenticated');
create policy "Enable delete for authenticated users" on test_images for delete using (auth.role() = 'authenticated');

-- ==========================================
-- TEST UPDATES TABLE (HISTORY TRACKING)
-- ==========================================
create table test_updates (
  id uuid default uuid_generate_v4() primary key,
  test_id uuid references tests(id) on delete cascade not null,
  user_id uuid references auth.users not null,
  update_type text not null check (update_type in ('status_change', 'note', 'edit', 'image_added', 'image_removed')),
  old_value jsonb,
  new_value jsonb,
  note text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table test_updates enable row level security;
create policy "Enable read access for all users" on test_updates for select using (auth.role() = 'authenticated');
create policy "Enable insert for authenticated users" on test_updates for insert with check (auth.role() = 'authenticated');

-- ==========================================
-- CONSECUTIVE CODE GENERATION
-- ==========================================
create or replace function generate_consecutive_code()
returns trigger as $$
declare
  next_index int;
begin
  select coalesce(max(consecutive_index), 0) + 1 into next_index
  from tests
  where application = new.application;

  new.consecutive_index := next_index;
  new.consecutive_code := new.application || '-' || lpad(next_index::text, 4, '0');

  return new;
end;
$$ language plpgsql;

create trigger set_consecutive_code
before insert on tests
for each row
execute function generate_consecutive_code();

-- ==========================================
-- STORAGE CONFIGURATION
-- ==========================================
insert into storage.buckets (id, name, public) values ('evidence', 'evidence', true);

create policy "Give users access to their own folder 1q343" 
on storage.objects for select 
using ( bucket_id = 'evidence' );

create policy "Give users upload access 1q343" 
on storage.objects for insert 
with check ( bucket_id = 'evidence' and auth.role() = 'authenticated' );

create policy "Give users delete access to evidence"
on storage.objects for delete
using ( bucket_id = 'evidence' and auth.role() = 'authenticated' );

-- ==========================================
-- INDEXES FOR PERFORMANCE
-- ==========================================
create index idx_test_updates_test_id on test_updates(test_id);
create index idx_test_updates_created_at on test_updates(created_at desc);
create index idx_test_images_test_id on test_images(test_id);
create index idx_tests_status on tests(status);
create index idx_tests_application on tests(application);
create index idx_tests_created_at on tests(created_at desc);

-- ==========================================
-- TEST STATUSES TABLE (CUSTOM STATUSES)
-- ==========================================
-- Create table for customizable test statuses
create table test_statuses (
  id uuid default uuid_generate_v4() primary key,
  name text unique not null,
  color text not null,
  is_active boolean default true not null,
  sort_order int not null default 0,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable RLS
alter table test_statuses enable row level security;

-- RLS Policies for test_statuses
create policy "Enable read access for authenticated users" 
  on test_statuses for select 
  using (auth.role() = 'authenticated');

create policy "Enable insert for admin users" 
  on test_statuses for insert 
  with check (
    exists (
      select 1 from profiles 
      where id = auth.uid() and role = 'admin'
    )
  );

create policy "Enable update for admin users" 
  on test_statuses for update 
  using (
    exists (
      select 1 from profiles 
      where id = auth.uid() and role = 'admin'
    )
  );

create policy "Enable delete for admin users" 
  on test_statuses for delete 
  using (
    exists (
      select 1 from profiles 
      where id = auth.uid() and role = 'admin'
    )
  );

-- Insert default statuses (migrating from hardcoded values)
insert into test_statuses (name, color, sort_order) values
  ('Pendiente ingeniería', '#EAB308', 1),
  ('Pendiente por mi', '#F97316', 2),
  ('Finalizada', '#22C55E', 3);

-- Add status_id column to tests table
alter table tests add column status_id uuid references test_statuses(id);

-- Migrate existing data from status text to status_id
update tests set status_id = (
  select id from test_statuses where name = tests.status
);

-- Make status_id not null after migration
alter table tests alter column status_id set not null;

-- Drop old status column
alter table tests drop column status;

-- Add index for status_id
create index idx_tests_status_id on tests(status_id);
