# CRA Article 14 Reporting Screen Specification

## Purpose

This document defines the high-fidelity UX structure for the redesigned CRA Article 14 reporting flow.

It focuses on:

- simple operator experience
- clear legal-path consequences
- compact 4-card entry layout
- one case-centered working model
- lane-bound `Word` and `JSON` downloads for every formal output

## UX Principles

- `one case, one truth`
- `choose path once, then let the system drive the lane order`
- `show consequence immediately after path selection`
- `keep 4-card home simple`
- `make every current action obvious`
- `completed items stay visible but read-only`
- `future steps stay locked`
- `user notice remains parallel, not mixed into the statutory lane sequence`

## Color System

- `Orange` = Actively Exploited Vulnerability
- `Red` = Severe Incident
- `Grey` = Assessment only
- `Teal` = Affected-user notice
- `Slate` = Completed / read-only
- `Amber` = Warning / blocker
- `Green` = Clear / zero count / submitted

## Global Navigation

Primary views remain:

- `Today`
- `Products`
- `Reporting Obligations`
- `BOM Operations`
- `Audit Readiness`
- `Lifecycle`

This redesign changes the internal flow of `Today` and `Reporting Obligations`, but keeps the overall workspace shell stable.

## Home Screen: Select A Task

### Layout

The top operating screen should stay as a clean 4-card grid.

```text
+------------------------+------------------------+
| Case Intake            | Follow Up Current Cases|
| badge                  | badge                  |
+------------------------+------------------------+
| Review SBOM/HBOM Scan  | Change Scan Settings   |
| badge                  | badge                  |
+------------------------+------------------------+
```

### Card Rules

#### Case Intake

- opens the intake wizard
- copy explains valid intake sources
- badge = number of unqualified intakes

#### Follow Up Current Cases

- opens the case queue
- badge = all open cases with actionable lane or notice work

#### Review SBOM / HBOM Scan History

- opens scan history and alert correlation view
- badge = untriaged scan alerts

#### Change Scan Settings

- opens scanner / mapping configuration
- badge = stale mapping or monitor blockers

### Badge Rules

- `0` = green circle
- `>0` = red circle
- if a card is purely informational, allow `0`
- do not use multiple badges on one card

## Home-To-Case UX Flow

```mermaid
flowchart TD
    A[Select a task]
    --> B[Case Intake]
    --> C[Intake wizard]
    --> D[Path decision]
    --> E[Open case card]

    A --> F[Follow Up Current Cases]
    --> G[Case queue]
    --> E
```

## Intake Wizard Screen Spec

### Wizard Frame

The wizard should use one stable structure:

- left = steps
- center = current step form
- right = consequence / snapshot / help
- bottom = `Back` and `Next` or `Create case`

### Step 1: Intake Source

Visible fields:

- source type
- received at
- reference ID
- reporter / source
- summary

Right panel:

- short explanation of valid intake sources
- note that source type does not decide the legal path yet

### Step 2: Affected Scope

Visible fields:

- product family
- product / model
- release version
- linked SBOM
- linked HBOM
- region
- customer segment

Right panel:

- current scope snapshot
- unresolved scope warning if still unknown

### Step 3: Awareness And Evidence

Visible fields:

- awareness timestamp
- awareness basis
- evidence confidence
- malicious exploitation evidence summary
- incident impact summary

Right panel:

- legal note
- examples of what can support awareness

### Step 4: Path Decision

This is the most important screen.

Layout:

```text
[Orange Card]
Actively Exploited Vulnerability

[Red Card]
Severe Incident

[Grey Card]
Assessment only
```

Each card must show:

- short definition
- what the system will open next
- final-report deadline rule

Right panel title:

- `What happens next`

If `Orange` selected:

- open `24h Early Warning`
- open `72h Vulnerability Notification`
- keep final report locked until fix / mitigation is available
- final report due `14 days` after fix / mitigation is available

If `Red` selected:

- open `24h Early Warning`
- open `72h Incident Notification`
- open final report after 72h submission
- final report due `1 month` after 72h incident notification

If `Grey` selected:

- keep case in internal assessment
- no Article 14 package yet
- set review owner and next review due

Top-right action:

- `Help: Which CRA path applies?`

### Step 5: Ownership And Create

Visible fields:

- PSIRT owner
- Product Line Manager owner
- Compliance owner
- next review due for assessment cases

Right panel:

- selected path
- first lane that will open
- next deadline

Bottom button:

- `Create case`

## Help Session Specification

The help session should open as a slide-over panel, not a separate page.

Title:

- `Which CRA path applies?`

Panel body:

- `Orange card`
  - reliable evidence of malicious exploitation
  - statutory outputs: 24h, 72h, final
  - final report due 14 days after corrective / mitigating measure is available
- `Red card`
  - severe impact on product security
  - statutory outputs: 24h, 72h, final
  - final report due 1 month after 72h incident notification
- `Grey card`
  - credible intake but not legally qualified yet
  - internal assessment only

Footer note:

- a `CVE`, `scan hit`, `public report`, or `email report` is an intake source, not automatically a mandatory CRA report

## Case Queue Screen Spec

### Purpose

The queue shows `cases`, not separate report rows.

### Structure

- top = filters
- middle = compact case table
- click row = open case card

### Filters

- `All`
- `AEV`
- `Severe Incident`
- `Assessment`
- `Due <24h`
- `Blocked`
- `User Notice Open`

### Columns

- `Case ID`
- `Title`
- `Path`
- `Product / Release`
- `Current Step`
- `Next Deadline`
- `Owner`
- `Status`
- `Open`

### Row Styling

- orange path chip for AEV
- red path chip for severe incident
- grey chip for assessment
- teal sub-chip if user notice is open

### Row Interaction

- row click opens the case card directly
- no secondary obligation list
- no hidden action panel

## Case Card Screen Spec

### Overall Layout

```text
Row 1: case identity + path + owner + status + deadline + help
Row 2: progress rail + score card summary
Row 3: left guidance | center step form | right package panel
Row 4: Save draft | Approve / Submit
```

### Row 1: Identity Strip

Must show:

- `Case ID`
- `Case title`
- `Path badge`
- `Owner`
- `Current step`
- `Next deadline`
- `Help`

### Row 2: Progress Rail

#### AEV rail

- `24h Early Warning`
- `72h Vulnerability Notification`
- `Final Report`
- `User Notice`

#### Severe Incident rail

- `24h Early Warning`
- `72h Incident Notification`
- `Final Report`
- `User Notice`

### Rail State Rules

- `Completed` = slate, clickable, read-only
- `Current` = highlighted, editable
- `Future` = locked, not clickable
- `User Notice` = parallel lane, opens when needed

### Row 2: Case Score Card

Must show:

- `Path`
- `Current legal state`
- `Current editable step`
- `Next deadline`
- `Current owner`
- `Open blockers`
- `Available packages`
- `Submission state`

## Case Card: Left Guidance Panel

This panel should be concise and collapsible.

Contents:

- why this step exists
- required fields checklist
- legal hint
- what happens after approval / submission

If collapsed:

- the center form must widen

## Case Card: Center Form Panel

Each step uses the same internal structure:

- `Required now`
- `Supporting detail`
- `Generated output preview`

### Validation Behavior

- required fields blocked in place
- missing required fields show red border
- top validation summary must list exactly what is missing
- `Next` or `Approve / Submit` must remain disabled or blocked until required fields are complete

## Case Card: Right Package Panel

This panel is lane-bound.

It should show only the package for the currently selected lane.

Contents:

- `Package title`
- `Template version`
- `Last generated time`
- `Generated by`
- `Approval state`
- `Submission state`
- `Download Word`
- `Download JSON`
- `Receipt state` if filing exists

Rules:

- if required fields are missing, both downloads stay disabled
- if package is ready, both downloads appear together
- if step is completed, panel stays visible in read-only mode

## Lane-Specific Screen Behavior

### 24h Early Warning

Focus:

- speed
- awareness timestamp
- minimal known facts

Buttons:

- `Save draft`
- `Approve / Submit 24h`

### 72h Notification

Focus:

- structured initial assessment
- measures taken
- measures users can take

Buttons:

- `Save draft`
- `Approve / Submit 72h`

### Final Report

Focus:

- complete narrative
- corrective measures
- filing handoff

Buttons:

- `Save draft`
- `Approve and hand off`

### Affected-user Notice

Focus:

- customer-safe wording
- what users should do now
- how to reach support

Buttons:

- `Save draft`
- `Approve / Publish`

## Compliance Filing Screen Spec

This screen should only open when a package is already approved by PSIRT.

Layout:

- left = package identity and filing route
- center = filing details
- right = receipt recording

Visible fields:

- package ID
- package type
- submission mode
- submission reference
- submitted at
- receipt ID
- receipt URL
- receipt note

Downloads:

- `Download Word`
- `Download JSON`

Bottom button:

- `Record submission and receipt`

## Template / Package UX Diagram

```mermaid
flowchart TD
    A[Current lane form]
    --> B{Required fields complete?}

    B -- No --> C[Show missing fields list]
    C --> A

    B -- Yes --> D[Generate canonical package]
    D --> E[Create Word export]
    D --> F[Create JSON export]

    E --> G[Show Download Word]
    F --> H[Show Download JSON]

    D --> I[Approve package]
    I --> J[Read-only approved snapshot]
    J --> K[Compliance filing]
    K --> L[Receipt recorded]
```

## Score Card UX Diagram

```mermaid
flowchart LR
    A[Case identity]
    --> Z[Case score card]

    B[Path type]
    --> Z

    C[Current lane state]
    --> Z

    D[Next deadline]
    --> Z

    E[Owner]
    --> Z

    F[Open blockers]
    --> Z

    G[Available packages]
    --> Z

    H[Submission status]
    --> Z
```

## Mobile / Narrow Width Rules

- Row 1 stacks vertically
- progress rail becomes scrollable horizontally
- score card stays above the form
- right package panel moves below the center form
- action bar sticks to the bottom

## Empty / Error States

### Empty queue

- show short message
- show `Open intake wizard`

### No package yet

- show exactly which required fields are still missing
- do not show blank download controls

### Locked future lane

- show why it is locked
- show which earlier lane must finish first

### Assessment case

- show no Article 14 package yet
- show next review due and evidence still needed

## Implementation Notes For Next Phase

This screen spec assumes:

- backend returns one case-centered payload
- lane state is already computed server-side
- package availability is lane-bound
- owner selectors resolve against tenant CRA members only
- filing and receipt tracking are package-specific, not generic case notes
