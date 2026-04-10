-- Add optional phone detail columns for tenant registration contact data.
-- Safe to run multiple times.

ALTER TABLE tenant_registry
  ADD COLUMN IF NOT EXISTS office_phone TEXT,
  ADD COLUMN IF NOT EXISTS office_ext TEXT,
  ADD COLUMN IF NOT EXISTS mobile_phone TEXT;
