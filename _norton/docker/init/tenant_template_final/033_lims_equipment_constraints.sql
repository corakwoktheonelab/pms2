-- ###########################################################
-- EQUIPMENT RELATIONSHIPS
-- ###########################################################
ALTER TABLE equipment
  ADD CONSTRAINT fk_equipment_manager
  FOREIGN KEY (manager_personal_id)
  REFERENCES personal(id)
  ON UPDATE CASCADE
  ON DELETE SET NULL;





-- ============================================================
-- EQUIPMENT_CALIBRATION (history)
-- ============================================================
ALTER TABLE equipment_calibration
  ADD CONSTRAINT fk_calibration_equipment
    FOREIGN KEY (equipment_id)
    REFERENCES equipment(id)
    ON UPDATE CASCADE
    ON DELETE SET NULL;

 

-- ============================================================
-- EQUIPMENT_MAINTENANCE
-- ============================================================
ALTER TABLE equipment_maintenance
  ADD CONSTRAINT fk_maintenance_equipment
    FOREIGN KEY (equipment_id)
    REFERENCES equipment(id)
    ON UPDATE CASCADE
    ON DELETE SET NULL;

  