# CRA Reporting V0.84 User Manual

## Purpose

This manual explains the simplest working flow for CRA Article 14 reporting in the current CRA Reporting service.

The key idea is:

1. PSIRT opens and reviews the case.
2. The system generates the report package automatically.
3. PSIRT approves the selected report.
4. Compliance downloads and submits it.
5. Product Line Manager supports with product facts when needed.

## Roles

### PSIRT Manager

- Opens the security intake
- Decides whether the case is reportable
- Reviews the generated 24h / 72h / final package
- Approves the selected report and hands it to Compliance

### Product Line Manager

- Confirms affected product and release facts
- Updates remediation timing or fix availability
- Supports final-report accuracy and customer wording

### Compliance Manager

- Waits for PSIRT approval
- Downloads the approved Word / JSON package
- Submits it through CRA SRP
- Records SRP reference, receipt, and retention note

## The Simple End-to-End Flow

### Step 1: PSIRT opens the case

1. Sign in as `PSIRT Manager`.
2. Open `Open security intake`.
3. Choose the intake source:
   - Customer email report
   - Public incident or news report
   - Competent authority notice
   - Automated SBOM/HBOM alert, if available
4. Link the affected product or release.
5. In `Severity and routing`, choose:
   - `Actively exploited vulnerability`, or
   - `Severe incident`
6. Click `Create intake case`.

What happens next:

- The system automatically creates the tenant security case.
- The system automatically creates report packages for:
  - `24h Early Warning`
  - `72h Notification`
  - `Final Report`

You do not need to generate the first report package manually.

## Step 2: PSIRT reviews and approves the generated report

1. Stay in `Reporting Obligations`.
2. Select the case and the obligation you want to work on.
   Usually start with `72h Notification`.
3. Click `Review and approve report`.
4. Review:
   - Awareness basis
   - Trigger decision
   - Technical summary
   - Affected scope
   - Mitigation wording
5. In the final step, confirm the handoff note for Compliance.
6. Click `Approve and hand off`.

Expected result:

- Report state changes to `Ready for compliance filing`
- Compliance can now open the filing workflow

## Step 3: Product Line Manager adds product-side facts

Use this step when the report needs product information, especially for the final report.

1. Sign in as `Product Line Manager`.
2. Open the affected product from the reporting board or products view.
3. Update product-side facts, especially:
   - affected release confirmation
   - remediation timing
   - customer wording support
4. If a corrective measure is available, record `fixAvailableAt`.

Important:

- For an actively exploited vulnerability, the final-report legal clock starts when the corrective or mitigating measure is available.

## Step 4: Compliance downloads and submits the approved package

1. Sign in as `Compliance Manager`.
2. Open `Reporting Obligations`.
3. Select the approved report package.
4. Click `Download and submit`.
5. In the filing workflow:
   - confirm route and deadline
   - review the approved package
   - download `Word`
   - download `JSON`
6. Submit the package externally through CRA SRP.
7. Return to CRA Reporting.
8. Enter:
   - `SRP reference / ticket`
   - `Receipt ID`
   - retention note
9. Click `Record submission`.

Expected result:

- Report state changes to `Submitted`
- Submission log is retained
- Receipt tracking becomes visible to Compliance and Audit

## What Each State Means

### Needs PSIRT review

- The system already generated the report package
- PSIRT has not approved it yet
- Compliance should wait

### Ready for compliance filing

- PSIRT already reviewed and approved the package
- Compliance can now download and submit it

### Submitted

- Compliance has recorded the submission
- The package, receipt reference, and filing history are retained

## How Word / JSON Generation Works

The report package is generated automatically after PSIRT creates a reportable case.

- `Word (.docx)` is the human-readable management / submission copy
- `JSON` is the canonical machine-readable package

The usual working order is:

1. PSIRT creates case
2. System generates package
3. PSIRT approves package
4. Compliance downloads package

## Recommended Daily Operating Habit

### PSIRT

- Start from `Open security intake`
- Move reportable items to `Review and approve report`

### Product Line Manager

- Watch for product-side requests from reporting cases
- Keep fix timing and affected-release facts current

### Compliance

- Only act on packages marked `Ready for compliance filing`
- Submit, then record receipt immediately

## Common Confusions

### “Why can’t Compliance submit yet?”

Because PSIRT approval is missing. The package must first be reviewed and approved by PSIRT.

### “Why don’t I see a generate button?”

Because the system auto-generates the report package when PSIRT creates a reportable case.

### “Where does PSIRT approve?”

In `Reporting Obligations` -> select the package -> click `Review and approve report`.
