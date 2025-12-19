-- Test Checklist System Migration

-- Create test_checklist_items table
CREATE TABLE IF NOT EXISTS test_checklist_items (
    id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
    test_id uuid REFERENCES tests(id) ON DELETE CASCADE NOT NULL,
    item_text text NOT NULL,
    is_completed boolean DEFAULT false,
    sort_order integer NOT NULL,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);

-- Add index for better performance
CREATE INDEX idx_test_checklist_items_test_id ON test_checklist_items(test_id);
CREATE INDEX idx_test_checklist_items_sort_order ON test_checklist_items(test_id, sort_order);

-- Enable RLS
ALTER TABLE test_checklist_items ENABLE ROW LEVEL SECURITY;

-- Policies for test_checklist_items
CREATE POLICY "Users can view checklist items for their tests"
    ON test_checklist_items FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM tests
            WHERE tests.id = test_checklist_items.test_id
            AND tests.user_id = auth.uid()
        )
    );

CREATE POLICY "Users can insert checklist items for their tests"
    ON test_checklist_items FOR INSERT
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM tests
            WHERE tests.id = test_checklist_items.test_id
            AND tests.user_id = auth.uid()
        )
    );

CREATE POLICY "Users can update checklist items for their tests"
    ON test_checklist_items FOR UPDATE
    USING (
        EXISTS (
            SELECT 1 FROM tests
            WHERE tests.id = test_checklist_items.test_id
            AND tests.user_id = auth.uid()
        )
    );

CREATE POLICY "Users can delete checklist items for their tests"
    ON test_checklist_items FOR DELETE
    USING (
        EXISTS (
            SELECT 1 FROM tests
            WHERE tests.id = test_checklist_items.test_id
            AND tests.user_id = auth.uid()
        )
    );

-- Add task_file_path column to tests table
ALTER TABLE tests ADD COLUMN IF NOT EXISTS task_file_path text;
ALTER TABLE tests ADD COLUMN IF NOT EXISTS task_file_name text;

-- Create storage bucket for task files (execute in Supabase Dashboard -> Storage)
-- Bucket name: 'task-files'
-- Public: false
-- File size limit: 10MB
-- Allowed MIME types: application/pdf, text/markdown, text/plain

-- Storage policies for task-files bucket
-- INSERT policy:
-- authenticated users can upload: (bucket_id = 'task-files')

-- SELECT policy:
-- authenticated users can view: (bucket_id = 'task-files')

-- DELETE policy:
-- users can delete their own files: (bucket_id = 'task-files')
