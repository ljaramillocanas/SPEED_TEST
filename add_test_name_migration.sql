-- Add test_name column to tests table
ALTER TABLE tests 
ADD COLUMN test_name VARCHAR(255);

-- Add comment
COMMENT ON COLUMN tests.test_name IS 'Name/title of the test';
