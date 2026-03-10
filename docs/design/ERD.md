erDiagram

    %% =============================
    %% PROJECT REQUEST FORM (PRF)
    %% =============================
    project_request_form {
        VARCHAR id PK
        TEXT prf_code
        TEXT client_company_name
        TEXT client_company_address
        TEXT client_contact_name
        TEXT client_contact_email
        TEXT client_contact_phone
        TEXT manufacturer_name
        TEXT factory_name
        TEXT product_name
        TEXT model_name
        TEXT project_type
        VARCHAR sales_id FK
        BOOLEAN template
        BOOLEAN is_gma
        JSONB client_info
        JSONB applicant_info
        JSONB manufacturer_info
        JSONB factory_info
        JSONB product_info
        JSONB environment_info
        JSONB power_info
        JSONB io_features
        JSONB wireless_features
        JSONB safety_features
        JSONB antenna_features
        JSONB band_features
        JSONB chipset_info
        JSONB test_accessories
        JSONB service_items
        VARCHAR status_id FK
        BOOLEAN is_converted_to_project
        VARCHAR project_id
        TEXT remarks
        BOOLEAN is_deleted
        TIMESTAMPTZ created_at
        TIMESTAMPTZ updated_at
        VARCHAR created_by FK
        VARCHAR updated_by FK
        TIMESTAMPTZ deleted_at
        VARCHAR deleted_by FK
    }

    prf_status {
        VARCHAR id PK
        TEXT status_code
        TEXT status_name
        TEXT description
        BOOLEAN is_active
        BOOLEAN is_default
        INTEGER sort_order
    }

    %% =============================
    %% PROJECT
    %% =============================
    project {
        VARCHAR id PK
        TEXT project_code
        TEXT project_title
        TEXT client_name
        VARCHAR status_id FK
        DATE start_date
        DATE end_date
        DATE target_completion_date
        TEXT remarks
        VARCHAR project_manager_id FK
        VARCHAR project_coordinator_id FK
        BOOLEAN status_report_mail
        TIMESTAMPTZ status_report_mail_date
        VARCHAR prf_id FK
        JSONB product_info
        JSONB wireless_features
        JSONB antenna_features
        JSONB band_features
        JSONB safety_features
        BOOLEAN is_deleted
        TIMESTAMPTZ created_at
        TIMESTAMPTZ updated_at
        VARCHAR created_by FK
        VARCHAR updated_by FK
        TIMESTAMPTZ deleted_at
        VARCHAR deleted_by FK
    }

    project_status {
        VARCHAR id PK
        TEXT status_code
        TEXT status_name
        TEXT description
        BOOLEAN is_active
        BOOLEAN is_default
        INTEGER sort_order
    }

    %% =============================
    %% SUB-PROJECT
    %% =============================
    sub_project {
        VARCHAR id PK
        TEXT sub_project_code
        VARCHAR project_id FK
        TEXT country
        TEXT region
        TEXT service_code
        TEXT service_item_code
        TEXT item_name
        JSONB product_info
        JSONB applicant_info
        JSONB country_info
        JSONB service_info
        JSONB checklist
        JSONB test_progress
        JSONB submission
        JSONB follow_up
        JSONB notice_to_supplier
        JSONB internal_alert
        JSONB supplier_note
        JSONB kpi
        VARCHAR status_id FK
        BOOLEAN is_deleted
        TIMESTAMPTZ created_at
        TIMESTAMPTZ updated_at
        VARCHAR created_by FK
        VARCHAR updated_by FK
        TIMESTAMPTZ deleted_at
        VARCHAR deleted_by FK
    }

    sub_project_status {
        VARCHAR id PK
        TEXT status_code
        TEXT status_name
        TEXT description
        BOOLEAN is_active
        BOOLEAN is_default
        INTEGER sort_order
    }

    %% =============================
    %% DOCUMENT REQUIREMENTS
    %% =============================
    sub_project_document_requirement {
        VARCHAR id PK
        TEXT service_code
        TEXT group_name
        TEXT document_category
        TEXT document_type
        TEXT name
        TEXT cert_name
        TEXT country
        TEXT project_type
        TEXT document_feature
        BOOLEAN is_deleted
        TIMESTAMPTZ created_at
        TIMESTAMPTZ updated_at
        VARCHAR created_by FK
        VARCHAR updated_by FK
        TIMESTAMPTZ deleted_at
        VARCHAR deleted_by FK
    }

    %% =============================
    %% SAMPLE
    %% =============================
    sample {
        VARCHAR id PK
        TEXT sample_code
        TEXT sample_type
        TEXT sample_status
        TEXT model_number
        TEXT sample_description
        TEXT country
        TEXT photo_key
        VARCHAR project_id FK
        VARCHAR sub_project_id FK
        BOOLEAN is_deleted
        TIMESTAMPTZ created_at
        TIMESTAMPTZ updated_at
        VARCHAR created_by FK
        VARCHAR updated_by FK
        TIMESTAMPTZ deleted_at
        VARCHAR deleted_by FK
    }

    sample_event {
        VARCHAR id PK
        VARCHAR sample_id FK
        TEXT event_type
        JSONB event_detail
        TIMESTAMPTZ event_time
        VARCHAR performed_by
        TIMESTAMPTZ created_at
        VARCHAR created_by FK
    }

    %% =============================
    %% RELATIONSHIPS
    %% =============================

    %% PRF relations
    prf_status ||--o{ project_request_form : "status"
    personal ||--o{ project_request_form : "sales"
    auth_account ||--o{ project_request_form : "created_by / updated_by / deleted_by"

    %% Project relations
    prf_status ||--o{ project : "derived from PRF"
    project_status ||--o{ project : "status"
    project_request_form ||--o{ project : "PRF → Project"
    personal ||--o{ project : "manager / coordinator"

    %% Sub-project relations
    project ||--o{ sub_project : "1 Project → N Sub-Projects"
    sub_project_status ||--o{ sub_project : "status"
    auth_account ||--o{ sub_project : "created_by / updated_by / deleted_by"

    %% Document requirement
    auth_account ||--o{ sub_project_document_requirement : "audit"

    %% Samples
    project ||--o{ sample : "1 Project → many samples"
    sub_project ||--o{ sample : "1 Sub-Project → many samples"
    sample ||--o{ sample_event : "1 Sample → Events (CASCADE)"

    auth_account ||--o{ sample : "audit"
    auth_account ||--o{ sample_event : "audit"
