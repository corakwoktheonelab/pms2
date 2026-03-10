-- Add central_user_id column to central_login_history to match Prisma schema
ALTER TABLE central_login_histories
  ADD COLUMN IF NOT EXISTS central_user_id VARCHAR(100);

-- Add FK constraint if central_user exists
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name='central_users') THEN
    IF NOT EXISTS (
      SELECT 1 FROM information_schema.table_constraints tc
      JOIN information_schema.key_column_usage kcu ON tc.constraint_name = kcu.constraint_name
      WHERE tc.table_name = 'central_login_histories' AND tc.constraint_type = 'FOREIGN KEY' AND kcu.column_name = 'central_user_id'
    ) THEN
      ALTER TABLE central_login_histories
      ADD CONSTRAINT fk_central_login_history_central_user_id FOREIGN KEY (central_user_id)
        REFERENCES central_users(id) ON DELETE SET NULL;
    END IF;
  END IF;
END$$;

CREATE INDEX IF NOT EXISTS idx_central_login_history_central_user_id ON central_login_histories(central_user_id);
