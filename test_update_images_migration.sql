-- Test Update Images Migration

-- Create test_update_images table
CREATE TABLE IF NOT EXISTS test_update_images (
    id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
    test_update_id uuid REFERENCES test_updates(id) ON DELETE CASCADE NOT NULL,
    storage_path text NOT NULL,
    public_url text NOT NULL,
    created_at timestamp with time zone DEFAULT now()
);

-- Add index for better performance
CREATE INDEX idx_test_update_images_update_id ON test_update_images(test_update_id);

-- Enable RLS
ALTER TABLE test_update_images ENABLE ROW LEVEL SECURITY;

-- Policies for test_update_images
CREATE POLICY "Users can view images for their test updates"
    ON test_update_images FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM test_updates tu
            JOIN tests t ON t.id = tu.test_id
            WHERE tu.id = test_update_images.test_update_id
            AND t.user_id = auth.uid()
        )
    );

CREATE POLICY "Users can insert images for their test updates"
    ON test_update_images FOR INSERT
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM test_updates tu
            JOIN tests t ON t.id = tu.test_id
            WHERE tu.id = test_update_images.test_update_id
            AND t.user_id = auth.uid()
        )
    );

CREATE POLICY "Users can delete images for their test updates"
    ON test_update_images FOR DELETE
    USING (
        EXISTS (
            SELECT 1 FROM test_updates tu
            JOIN tests t ON t.id = tu.test_id
            WHERE tu.id = test_update_images.test_update_id
            AND t.user_id = auth.uid()
        )
    );
