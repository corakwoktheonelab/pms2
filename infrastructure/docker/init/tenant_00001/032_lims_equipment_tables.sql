-- ###########################################################
-- EQUIPMENT
-- ###########################################################
DROP TABLE IF EXISTS equipment;

CREATE TABLE equipment (
  id VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('equipment'),
  equipment_code TEXT NOT NULL,
  equipment_name TEXT NOT NULL,
  equipment_type TEXT,
  serial_number TEXT,
  location TEXT,
  equipment_status equipment_status_enum DEFAULT 'active',
  manager_personal_id VARCHAR(100),
  calibration_required BOOLEAN DEFAULT FALSE,
  calibration_interval_days INTEGER,

  isDeleted BOOLEAN DEFAULT FALSE,
  deleted_at TIMESTAMPTZ,
  deleted_by VARCHAR(100),

  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by VARCHAR(100),
  updated_by VARCHAR(100)
);

CREATE INDEX idx_equipment_code ON equipment(equipment_code);

-- ###########################################################
-- EQUIPMENT CALIBRATION LOG
-- ###########################################################
DROP TABLE IF EXISTS equipment_calibrations;

CREATE TABLE equipment_calibrations (
  id VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('equipment_calibrations'),
  equipment_id VARCHAR(100) NOT NULL,
  calibration_date DATE NOT NULL,
  next_calibration_date DATE,
  calibration_doc_id VARCHAR(100),
  result TEXT,

  isDeleted BOOLEAN DEFAULT FALSE,
  deleted_at TIMESTAMPTZ,
  deleted_by VARCHAR(100),

  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by VARCHAR(100),
  updated_by VARCHAR(100)
);

CREATE INDEX idx_calibration_equipment ON equipment_calibrations(equipment_id);

-- ###########################################################
-- EQUIPMENT MAINTENANCE
-- ###########################################################
DROP TABLE IF EXISTS equipment_maintenances;

CREATE TABLE equipment_maintenances (
  id VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('equipment_maintenances'),
  equipment_id VARCHAR(100) NOT NULL,
  maintenance_date DATE NOT NULL,
  maintenance_type TEXT,
  remark TEXT,

  isDeleted BOOLEAN DEFAULT FALSE,
  deleted_at TIMESTAMPTZ,
  deleted_by VARCHAR(100),

  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by VARCHAR(100),
  updated_by VARCHAR(100)
);

CREATE INDEX idx_maint_equipment ON equipment_maintenances(equipment_id);
