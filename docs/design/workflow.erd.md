erDiagram
  WORKFLOW_DEF ||--o{ WORKFLOW_STEP_DEF : "has steps"
  WORKFLOW_DEF ||--o{ WORKFLOW_INSTANCE : "is instantiated as"

  WORKFLOW_INSTANCE ||--o{ WORKFLOW_STEP_INSTANCE : "has step instances"
  WORKFLOW_STEP_DEF ||--o{ WORKFLOW_STEP_INSTANCE : "type of step"

  WORKFLOW_STEP_INSTANCE ||--o{ WORKFLOW_TASK : "has tasks"
  WORKFLOW_INSTANCE ||--o{ WORKFLOW_TASK : "visible in"

  WORKFLOW_INSTANCE ||--o{ WORKFLOW_ACTION_LOG : "logged in"
  WORKFLOW_STEP_INSTANCE ||--o{ WORKFLOW_ACTION_LOG : "step logged in"
  WORKFLOW_TASK ||--o{ WORKFLOW_ACTION_LOG : "task logged in"

  BUSINESS_OBJECT ||--o{ WORKFLOW_INSTANCE : "has workflow"

  WORKFLOW_DEF {
    varchar id
    text workflow_name
    text description
    timestamptz created_at
    varchar created_by
  }

  WORKFLOW_STEP_DEF {
    varchar id
    varchar workflow_def_id
    text step_name
    enum approval_mode
    int step_order
  }

  WORKFLOW_INSTANCE {
    varchar id
    varchar workflow_def_id
    varchar business_object_id
    text instance_code
    text instance_name
    varchar initiator_account_id
    varchar current_step_id
    enum status
    timestamptz started_at
    timestamptz completed_at
    jsonb metadata
  }

  WORKFLOW_STEP_INSTANCE {
    varchar id
    varchar workflow_instance_id
    varchar workflow_step_def_id
    enum status
    timestamptz started_at
    timestamptz completed_at
    jsonb metadata
  }

  WORKFLOW_TASK {
    varchar id
    varchar workflow_step_instance_id
    varchar workflow_task_def_id
    text task_name
    varchar assignee_account_id
    varchar assignee_personal_id
    enum status
    timestamptz started_at
    timestamptz completed_at
    text decision
    timestamptz decision_at
    text comments
    jsonb metadata
  }

  WORKFLOW_ACTION_LOG {
    varchar id
    varchar workflow_instance_id
    varchar workflow_step_instance_id
    varchar workflow_task_id
    text action_type
    varchar action_by
    timestamptz action_at
    text old_status
    text new_status
    text remarks
    jsonb metadata
  }

  BUSINESS_OBJECT {
    varchar id
    text object_type
    varchar object_id
  }