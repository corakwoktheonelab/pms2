-- ###########################################################
-- EQUIPMENT RELATIONSHIPS
-- ###########################################################
ALTER TABLE equipment
  ADD CONSTRAINT fk_equipment_manager
  FOREIGN KEY (manager_personal_id)
  REFERENCES persons(id)
  ON UPDATE CASCADE
  ON DELETE SET NULL;

-- ============================================================
-- EQUIPMENT_CALIBRATION (history)
-- ============================================================
ALTER TABLE equipment_calibrations
  ADD CONSTRAINT fk_calibration_equipment
    FOREIGN KEY (equipment_id)
    REFERENCES equipment(id)
    ON UPDATE CASCADE
    ON DELETE SET NULL;

-- ============================================================
-- EQUIPMENT_MAINTENANCE
-- ============================================================
ALTER TABLE equipment_maintenances
  ADD CONSTRAINT fk_maintenance_equipment
    FOREIGN KEY (equipment_id)
    REFERENCES equipment(id)
    ON UPDATE CASCADE
    ON DELETE SET NULL;
