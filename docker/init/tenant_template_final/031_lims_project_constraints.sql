-- ============================================================
-- 031 LIMS PROJECT CONSTRAINTS (TENANT A ALIGNED)
-- ============================================================

-- ============================================================
-- PROJECT
-- ============================================================
ALTER TABLE project
  ADD CONSTRAINT fk_project_manager
    FOREIGN KEY (project_manager_id) REFERENCES personal(id) ON DELETE SET NULL,
  ADD CONSTRAINT fk_project_coordinator
    FOREIGN KEY (project_coordinator_id) REFERENCES personal(id) ON DELETE SET NULL,
  ADD CONSTRAINT fk_project_status
    FOREIGN KEY (status_id) REFERENCES project_status(id) ON DELETE SET NULL,
  ADD CONSTRAINT fk_project_prf
    FOREIGN KEY (prf_id) REFERENCES project_request_form(id) ON DELETE SET NULL;

-- ============================================================
-- PRF
-- ============================================================
ALTER TABLE project_request_form
  ADD CONSTRAINT fk_prf_status
    FOREIGN KEY (status_id) REFERENCES prf_status(id) ON DELETE SET NULL,
  ADD CONSTRAINT fk_prf_sales
    FOREIGN KEY (sales_id) REFERENCES personal(id) ON DELETE SET NULL;

-- ============================================================
-- SUB-PROJECT
-- ============================================================
ALTER TABLE sub_project
  ADD CONSTRAINT fk_sub_project_project
    FOREIGN KEY (project_id) REFERENCES project(id) ON DELETE RESTRICT,
  ADD CONSTRAINT fk_sub_project_service_catalog
    FOREIGN KEY (service_catalog_id) REFERENCES service_and_country_catalog(id) ON DELETE SET NULL,
  ADD CONSTRAINT fk_sub_project_status
    FOREIGN KEY (status_id) REFERENCES sub_project_status(id) ON DELETE SET NULL;

-- ============================================================
-- SUB-PROJECT DOCUMENT REQUIREMENTS
-- ============================================================
ALTER TABLE sub_project_document_requirement
  ADD CONSTRAINT fk_sub_project_docreq_sub_project
    FOREIGN KEY (sub_project_id) REFERENCES sub_project(id) ON DELETE CASCADE,
  ADD CONSTRAINT fk_sub_project_docreq_template
    FOREIGN KEY (template_id) REFERENCES sub_project_document_template(id) ON DELETE SET NULL;

-- ============================================================
-- SAMPLE
-- ============================================================
ALTER TABLE sample
  ADD CONSTRAINT fk_sample_project
    FOREIGN KEY (project_id) REFERENCES project(id) ON UPDATE CASCADE ON DELETE SET NULL,
  ADD CONSTRAINT fk_sample_sub_project
    FOREIGN KEY (sub_project_id) REFERENCES sub_project(id) ON UPDATE CASCADE ON DELETE SET NULL;

-- ============================================================
-- SAMPLE EVENT
-- ============================================================
ALTER TABLE sample_event
  ADD CONSTRAINT fk_sample_event_sample
    FOREIGN KEY (sample_id) REFERENCES sample(id) ON DELETE CASCADE;
