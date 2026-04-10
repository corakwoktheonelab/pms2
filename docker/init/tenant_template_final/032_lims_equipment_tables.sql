-- ###########################################################
-- EQUIPMENT
-- ###########################################################
DROP TABLE IF EXISTS equipment;

CREATE TABLE equipment (
  id VARCHAR(100) PRIMARY KEY
    DEFAULT gen_nano_id('equipment'),

  equipment_code TEXT NOT NULL,                 -- EQ-2024-00001
  equipment_name TEXT NOT NULL,
  equipment_type TEXT,
  serial_number TEXT,
  location TEXT,

  equipment_status equipment_status_enum DEFAULT 'active',

  -- Custodian
  manager_personal_id VARCHAR(100),

  -- Numbering tracking
  calibration_required BOOLEAN DEFAULT FALSE,
  calibration_interval_days INTEGER,

  -- Soft-delete
  isDeleted Boolean DEFAULT FALSE,
  deleted_at TIMESTAMPTZ,
  deleted_by VARCHAR(100),

  -- Audit
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by VARCHAR(100),
  updated_by VARCHAR(100)
);

CREATE INDEX idx_equipment_code ON equipment(equipment_code);


-- ###########################################################
-- EQUIPMENT CALIBRATION LOG
-- ###########################################################
DROP TABLE IF EXISTS equipment_calibration;

CREATE TABLE equipment_calibration (
  id VARCHAR(100) PRIMARY KEY
    DEFAULT gen_nano_id('equip_cal'),

  equipment_id VARCHAR(100) NOT NULL,
  calibration_date DATE NOT NULL,
  next_calibration_date DATE,
  calibration_doc_id VARCHAR(100),
  result TEXT,

  -- Soft-delete
  isDeleted Boolean DEFAULT FALSE,
  deleted_at TIMESTAMPTZ,
  deleted_by VARCHAR(100),

  -- Audit
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by VARCHAR(100),
  updated_by VARCHAR(100)
);

CREATE INDEX idx_calibration_equipment ON equipment_calibration(equipment_id);


-- ###########################################################
-- EQUIPMENT MAINTENANCE
-- ###########################################################
DROP TABLE IF EXISTS equipment_maintenance;

CREATE TABLE equipment_maintenance (
  id VARCHAR(100) PRIMARY KEY
    DEFAULT gen_nano_id('equip_maint'),

  equipment_id VARCHAR(100) NOT NULL,
  maintenance_date DATE NOT NULL,
  maintenance_type TEXT,
  remark TEXT,

  -- Soft-delete
  isDeleted Boolean DEFAULT FALSE,
  deleted_at TIMESTAMPTZ,
  deleted_by VARCHAR(100),

  -- Audit
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by VARCHAR(100),
  updated_by VARCHAR(100)
);

CREATE INDEX idx_maint_equipment ON equipment_maintenance(equipment_id);

