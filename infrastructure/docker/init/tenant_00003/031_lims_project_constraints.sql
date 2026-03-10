-- ============================================================
-- 031 LIMS PROJECT CONSTRAINTS (TENANT A ALIGNED)
-- ============================================================

-- ============================================================
-- PROJECT
-- ============================================================
ALTER TABLE projects
  ADD CONSTRAINT fk_project_manager
    FOREIGN KEY (project_manager_id) REFERENCES persons(id) ON DELETE SET NULL,
  ADD CONSTRAINT fk_project_coordinator
    FOREIGN KEY (project_coordinator_id) REFERENCES persons(id) ON DELETE SET NULL,
  ADD CONSTRAINT fk_project_status
    FOREIGN KEY (status_id) REFERENCES project_statuses(id) ON DELETE SET NULL,
  ADD CONSTRAINT fk_project_prf
    FOREIGN KEY (prf_id) REFERENCES project_request_forms(id) ON DELETE SET NULL;

-- ============================================================
-- PRF
-- ============================================================
ALTER TABLE project_request_forms
  ADD CONSTRAINT fk_prf_status
    FOREIGN KEY (status_id) REFERENCES prf_statuses(id) ON DELETE SET NULL,
  ADD CONSTRAINT fk_prf_sales
    FOREIGN KEY (sales_id) REFERENCES persons(id) ON DELETE SET NULL;

-- ============================================================
-- SUB-PROJECT
-- ============================================================
ALTER TABLE sub_projects
  ADD CONSTRAINT fk_sub_project_project
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE RESTRICT,
  ADD CONSTRAINT fk_sub_project_service_catalog
    FOREIGN KEY (service_catalog_id) REFERENCES service_and_country_catalogs(id) ON DELETE SET NULL,
  ADD CONSTRAINT fk_sub_project_status
    FOREIGN KEY (status_id) REFERENCES sub_project_statuses(id) ON DELETE SET NULL;

-- ============================================================
-- SUB-PROJECT DOCUMENT REQUIREMENTS
-- ============================================================
ALTER TABLE sub_project_document_requirements
  ADD CONSTRAINT fk_sub_project_docreq_sub_project
    FOREIGN KEY (sub_project_id) REFERENCES sub_projects(id) ON DELETE CASCADE,
  ADD CONSTRAINT fk_sub_project_docreq_template
    FOREIGN KEY (template_id) REFERENCES sub_project_document_templates(id) ON DELETE SET NULL;

-- ============================================================
-- SAMPLE
-- ============================================================
ALTER TABLE samples
  ADD CONSTRAINT fk_sample_project
    FOREIGN KEY (project_id) REFERENCES projects(id) ON UPDATE CASCADE ON DELETE SET NULL,
  ADD CONSTRAINT fk_sample_sub_project
    FOREIGN KEY (sub_project_id) REFERENCES sub_projects(id) ON UPDATE CASCADE ON DELETE SET NULL;

-- ============================================================
-- SAMPLE EVENT
-- ============================================================
ALTER TABLE sample_events
  ADD CONSTRAINT fk_sample_event_sample
    FOREIGN KEY (sample_id) REFERENCES samples(id) ON DELETE CASCADE;
