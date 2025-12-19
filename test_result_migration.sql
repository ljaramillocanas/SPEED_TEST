-- Add test_result column to tests table
ALTER TABLE tests 
ADD COLUMN test_result VARCHAR(20) 
CHECK (test_result IN ('satisfactory', 'escalated_to_dev'));

-- Add comment
COMMENT ON COLUMN tests.test_result IS 'Final result of the test: satisfactory or escalated_to_dev';
