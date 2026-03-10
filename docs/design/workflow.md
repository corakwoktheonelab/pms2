%% =====================================================================
%% PMS2.0 / LIMS2.0 WORKFLOW ENGINE DIAGRAM
%% Definition Layer → Instance Layer → Task Layer → Action Log
%% =====================================================================

flowchart TD

%% ================================
%% WORKFLOW DEFINITION LAYER
%% ================================

subgraph DEF["Workflow Definition Layer"]
    WDEF["workflow_def
    ---
    id
    workflow_name
    description
    audit fields"]
    
    STEPDEF["workflow_step_def
    ---
    id
    workflow_def_id
    step_name
    approval_mode
    step_order
    audit fields"]
end

WDEF --> STEPDEF


%% ================================
%% WORKFLOW INSTANCE LAYER
%% ================================

subgraph INSTANCE["Workflow Instance Layer"]
    WINST["workflow_instance
    ---
    id
    workflow_def_id
    business_object_id
    instance_code
    instance_name
    initiator_account_id
    current_step_id
    status (running/pending/completed)
    started_at / completed_at
    metadata
    audit fields"]
    
    WSTEPINST["workflow_step_instance
    ---
    id
    workflow_instance_id
    workflow_step_def_id
    status
    started_at / completed_at
    metadata
    audit fields"]
end

STEPDEF -->|"creates instances →"| WINST
WINST --> WSTEPINST
STEPDEF -->|"defines step"| WSTEPINST


%% ================================
%% TASK LAYER
%% ================================

subgraph TASKLAYER["Workflow Task Layer"]
    WTASK["workflow_task
    ---
    id
    workflow_step_instance_id
    workflow_task_def_id (optional)
    task_name
    assignee_account_id
    status (pending/approved/rejected)
    started_at / completed_at
    decision + decision_at
    comments
    metadata
    audit fields"]
end

WSTEPINST -->|"each step has many tasks"| WTASK


%% ================================
%% ACTION LOG LAYER
%% ================================

subgraph LOGS["Workflow Action / Audit Layer"]
    WACTION["workflow_action_log
    ---
    id
    workflow_instance_id
    workflow_step_instance_id
    workflow_task_id
    action_type (approve/reject/comment/transition)
    action_by
    action_at
    old_status
    new_status
    remarks
    metadata
    audit fields"]
end

WINST --> WACTION
WSTEPINST --> WACTION
WTASK --> WACTION

%% ================================
%% BUSINESS OBJECT CONTEXT
%% ================================

subgraph BO["Business Object (Project / SubProject / Sample / Test / PRF)"]
    BOBJ["business_object
    ---
    id
    object_type
    object_ref_id
    etc."]
end

BOBJ --> WINST
