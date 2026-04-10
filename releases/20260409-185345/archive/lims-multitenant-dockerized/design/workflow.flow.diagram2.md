flowchart LR
  subgraph DEFN[Definition Layer]
    WDEF["workflow_def"]
    WSTEP["workflow_step_def"]
  end

  subgraph INST[Instance Layer]
    WINST["workflow_instance"]
    WSTEPINST["workflow_step_instance"]
    WTASK["workflow_task"]
  end

  subgraph LOGS[Audit / History]
    WACTION["workflow_action_log"]
  end

  BO["business_object"]

  BO -->|start workflow| WINST
  WDEF -->|create instance| WINST
  WDEF -->|defines steps| WSTEP
  WSTEP -->|generate step instances| WSTEPINST
  WINST -->|contains steps| WSTEPINST

  WSTEPINST -->|create tasks| WTASK
  WTASK -->|user performs action| WACTION
  WSTEPINST -->|step status change| WACTION
  WINST -->|instance status change| WACTION

  WACTION -->|update step| WSTEPINST
  WSTEPINST -->|update instance| WINST
