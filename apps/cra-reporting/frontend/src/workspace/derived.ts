import {
  BASELINE_RECORDS,
  CASE_RECORDS,
  EVIDENCE_RECORDS,
  PRODUCT_RECORDS,
  REPORT_RECORDS,
} from "../data";
import type { CaseRecord, ProductRecord, ReportRecord } from "../types";
import type {
  ProductPortfolioRecord,
  PsirtAlertRecord,
  PsirtScanCoverageRecord,
  ReportingObligation,
} from "./types";
import {
  formatObligationDestination,
  getLifecycleReviewDue,
  getObligationBlocker,
  humanizeWorkflowState,
  parseDueTime,
  parseReadinessPercent,
} from "./utils";

export function buildProductPortfolio(products: ProductRecord[] = PRODUCT_RECORDS): ProductPortfolioRecord[] {
  return products.map((product) => {
    const linkedBaselines = BASELINE_RECORDS.filter((item) => product.linkedBaselineIds.includes(item.id));
    const linkedCases = CASE_RECORDS.filter((item) => product.linkedCaseIds.includes(item.id));
    const linkedEvidence = EVIDENCE_RECORDS.filter((item) => item.linkedProductId === product.id);
    const sbomBaseline = linkedBaselines.find((item) => item.type === "SBOM");
    const hbomBaseline = linkedBaselines.find((item) => item.type === "HBOM");
    const highestSeverity = linkedCases.some((item) => item.severity === "Critical")
      ? "Critical"
      : linkedCases.some((item) => item.severity === "High")
        ? "High"
        : linkedCases[0]?.severity ?? null;
    const evidenceScore = parseReadinessPercent(product.evidenceReadiness);
    const hasMappingIssue =
      linkedBaselines.some((item) => !item.mappingQuality.toLowerCase().includes("fully normalized")) ||
      linkedCases.some((item) => item.evidenceStatus.toLowerCase().includes("mapping"));
    const hasReportableCase = linkedCases.some((item) => item.craDecision.reportable);
    const openObligationCount = linkedCases.reduce((count, item) => {
      const legalOpen = item.legalClocks.filter((clock) => clock.state === "active" || clock.state === "pending").length;
      const noticeOpen = item.userNotification.state === "active" || item.userNotification.state === "pending" ? 1 : 0;
      return count + legalOpen + noticeOpen;
    }, 0);

    return {
      product,
      sbomStatus: sbomBaseline ? sbomBaseline.status : "Missing SBOM",
      hbomStatus: hbomBaseline ? hbomBaseline.status : "Missing HBOM",
      bomFreshness: !sbomBaseline || !hbomBaseline ? "Coverage incomplete" : hasMappingIssue ? "Normalization exceptions open" : `Updated ${linkedBaselines
          .map((item) => item.lastUpload)
          .sort((left, right) => right.localeCompare(left))[0]
          .slice(0, 10)}`,
      risk:
        highestSeverity === "Critical"
          ? "Critical exposure"
          : highestSeverity === "High"
            ? "High-risk review"
            : linkedCases.length
              ? "Watchlist case open"
              : "No open case",
      riskTone: highestSeverity === "Critical" ? "rose" : highestSeverity === "High" ? "amber" : linkedCases.length ? "navy" : "green",
      reportingState: hasReportableCase
        ? `Open CRA obligations (${openObligationCount})`
        : linkedCases.some((item) => item.reportability === "Assessment in progress")
          ? "CRA assessment in progress"
          : linkedCases.length
            ? "No CRA reporting required"
            : "No linked case",
      evidenceState:
        evidenceScore >= 85 && !hasMappingIssue
          ? "Audit-ready"
          : evidenceScore >= 75 || linkedEvidence.length
            ? "Needs evidence closure"
            : "Evidence gaps open",
      openCriticalCount: linkedCases.filter((item) => item.severity === "Critical").length,
      openHighCount: linkedCases.filter((item) => item.severity === "High").length,
      nextAction:
        linkedCases.find((item) => item.craDecision.reportable || item.reportability === "Assessment in progress")?.nextAction ??
        (!sbomBaseline || !hbomBaseline ? "Upload missing BOM coverage for this release." : product.notes),
      lifecycleReviewDue: getLifecycleReviewDue(product.supportStatus)
    };
  }).sort((left, right) => comparePortfolioRows(left, right));
}

export function comparePortfolioRows(left: ProductPortfolioRecord, right: ProductPortfolioRecord) {
  const leftRank = left.openCriticalCount ? 0 : left.openHighCount ? 1 : left.product.supportStatus.includes("Legacy") ? 2 : 3;
  const rightRank = right.openCriticalCount ? 0 : right.openHighCount ? 1 : right.product.supportStatus.includes("Legacy") ? 2 : 3;

  if (leftRank !== rightRank) {
    return leftRank - rightRank;
  }

  return left.product.model.localeCompare(right.product.model);
}

export function buildReportingObligations(caseRecords: CaseRecord[] = CASE_RECORDS): ReportingObligation[] {
  const obligations = caseRecords.flatMap((caseRecord) => {
    const affectedProducts = PRODUCT_RECORDS.filter((item) =>
      caseRecord.affectedProductIds.includes(item.id),
    );
    const affectedProductLabels = affectedProducts.length
      ? affectedProducts.map((item) => `${item.model} / ${item.release}`)
      : [caseRecord.family];
    const legalObligations = caseRecord.legalClocks.map((clock) => {
      const linkedReport = REPORT_RECORDS.find((item) => item.caseId === caseRecord.id && item.type === clock.label);
      const dueAt = linkedReport?.deadline ?? clock.dueAt;

      return {
        id: `${caseRecord.id}-${clock.id}`,
        caseId: caseRecord.id,
        caseLabel: caseRecord.vulnerability,
        linkedReportId: linkedReport?.id ?? null,
        type: clock.label as ReportingObligation["type"],
        owner: linkedReport?.owner ?? clock.owner,
        dueAt,
        destination: formatObligationDestination(linkedReport?.authorityScope ?? "CRA SRP -> designated CSIRT"),
        status: linkedReport?.status ?? humanizeWorkflowState(clock.state),
        readiness: linkedReport?.packageReadiness ?? humanizeWorkflowState(clock.state),
        blocker: getObligationBlocker(caseRecord, clock.label as ReportingObligation["type"], clock.state, linkedReport),
        affectedProductIds: caseRecord.affectedProductIds,
        affectedProductLabels,
        isOpen: clock.state === "active" || clock.state === "pending",
        dueTime: parseDueTime(dueAt)
      } satisfies ReportingObligation;
    });

    const linkedNoticeReport = REPORT_RECORDS.find((item) => item.caseId === caseRecord.id && item.type === "User Notification Draft");
    const notice = caseRecord.userNotification;

    const noticeObligation: ReportingObligation = {
      id: `${caseRecord.id}-user-notice`,
      caseId: caseRecord.id,
      caseLabel: caseRecord.vulnerability,
      linkedReportId: linkedNoticeReport?.id ?? null,
      type: "Affected User Notice",
      owner: linkedNoticeReport?.owner ?? notice.owner,
      dueAt: linkedNoticeReport?.deadline ?? notice.dueAt,
      destination: "Affected users via customer advisory / direct outreach",
      status: linkedNoticeReport?.status ?? humanizeWorkflowState(notice.state),
      readiness: linkedNoticeReport?.packageReadiness ?? humanizeWorkflowState(notice.state),
      blocker: getObligationBlocker(caseRecord, "Affected User Notice", notice.state, linkedNoticeReport),
      affectedProductIds: caseRecord.affectedProductIds,
      affectedProductLabels,
      isOpen: notice.state === "active" || notice.state === "pending",
      dueTime: parseDueTime(linkedNoticeReport?.deadline ?? notice.dueAt)
    };

    return [...legalObligations, noticeObligation];
  });

  return obligations.sort(compareObligations);
}

export function buildPsirtScanCoverage(): PsirtScanCoverageRecord[] {
  return BASELINE_RECORDS.map((baseline) => {
    const latestScan = [...baseline.scanLogs].sort((left, right) => right.at.localeCompare(left.at))[0] ?? null;
    const linkedProducts = PRODUCT_RECORDS.filter((item) => item.linkedBaselineIds.includes(baseline.id));
    const normalizedStatus = `${baseline.status} ${baseline.mappingQuality} ${baseline.exceptions.join(" ")}`.toLowerCase();
    const needsAttention =
      !baseline.status.toLowerCase().includes("active baseline") ||
      normalizedStatus.includes("under review") ||
      normalizedStatus.includes("awaiting") ||
      normalizedStatus.includes("manual") ||
      normalizedStatus.includes("exception") ||
      normalizedStatus.includes("pending");

    let attentionReason = "Daily scan coverage is healthy.";
    if (!baseline.status.toLowerCase().includes("active baseline")) {
      attentionReason = "This baseline is not yet in clean active rotation for the daily scan cycle.";
    } else if (normalizedStatus.includes("manual") || normalizedStatus.includes("exception")) {
      attentionReason = "Normalization or mapping work is still required before the scan result is clean.";
    } else if (normalizedStatus.includes("pending")) {
      attentionReason = "A supplier note or publication dependency is still open on this baseline.";
    } else if (!latestScan) {
      attentionReason = "No recent scan evidence is visible for this baseline.";
    }

    return {
      baseline,
      latestScan,
      linkedProducts,
      needsAttention,
      attentionReason
    } satisfies PsirtScanCoverageRecord;
  });
}

export function isScanDrivenCase(caseRecord: CaseRecord) {
  const source = String(caseRecord.discoverySource || "").toLowerCase();
  return source.includes("scan") || source.includes("sbom") || source.includes("hbom") || source.includes("correlation") || source.includes("archive review");
}

export function buildPsirtAlertQueue(): PsirtAlertRecord[] {
  const severityOrder: Record<CaseRecord["severity"], number> = {
    Critical: 0,
    High: 1,
    Medium: 2
  };

  return CASE_RECORDS.filter(isScanDrivenCase)
    .map((caseRecord) => {
      const baselines = BASELINE_RECORDS.filter((item) => caseRecord.affectedBaselineIds.includes(item.id));
      const products = PRODUCT_RECORDS.filter((item) => caseRecord.affectedProductIds.includes(item.id));
      const latestScan = baselines
        .flatMap((item) => item.scanLogs.map((log) => ({ baseline: item, log })))
        .sort((left, right) => right.log.at.localeCompare(left.log.at))[0];

      return {
        caseRecord,
        baselines,
        products,
        latestScanAt: latestScan?.log.at ?? "No scan evidence",
        latestScanStatus: latestScan ? `${latestScan.baseline.type}: ${latestScan.log.status}` : "Scan history missing"
      } satisfies PsirtAlertRecord;
    })
    .sort((left, right) => {
      const leftReportable = left.caseRecord.craDecision.reportable || left.caseRecord.reportability === "Assessment in progress" ? 0 : 1;
      const rightReportable = right.caseRecord.craDecision.reportable || right.caseRecord.reportability === "Assessment in progress" ? 0 : 1;

      if (leftReportable !== rightReportable) {
        return leftReportable - rightReportable;
      }

      const leftSeverity = severityOrder[left.caseRecord.severity];
      const rightSeverity = severityOrder[right.caseRecord.severity];
      if (leftSeverity !== rightSeverity) {
        return leftSeverity - rightSeverity;
      }

      const leftDue = parseDueTime(left.caseRecord.nextDue);
      const rightDue = parseDueTime(right.caseRecord.nextDue);
      if (leftDue !== null && rightDue !== null && leftDue !== rightDue) {
        return leftDue - rightDue;
      }

      if (leftDue !== null && rightDue === null) {
        return -1;
      }

      if (leftDue === null && rightDue !== null) {
        return 1;
      }

      return left.caseRecord.id.localeCompare(right.caseRecord.id);
    });
}

export function compareObligations(left: ReportingObligation, right: ReportingObligation) {
  if (left.isOpen !== right.isOpen) {
    return left.isOpen ? -1 : 1;
  }

  if (left.dueTime !== null && right.dueTime !== null && left.dueTime !== right.dueTime) {
    return left.dueTime - right.dueTime;
  }

  if (left.dueTime !== null && right.dueTime === null) {
    return -1;
  }

  if (left.dueTime === null && right.dueTime !== null) {
    return 1;
  }

  const typeOrder: Record<ReportingObligation["type"], number> = {
    "24h Early Warning": 0,
    "72h Notification": 1,
    "Affected User Notice": 2,
    "Final Report": 3
  };

  const severityOrder: Record<CaseRecord["severity"], number> = {
    Critical: 0,
    High: 1,
    Medium: 2
  };

  const leftCase = CASE_RECORDS.find((item) => item.id === left.caseId);
  const rightCase = CASE_RECORDS.find((item) => item.id === right.caseId);
  const leftSeverity = leftCase ? severityOrder[leftCase.severity] : 99;
  const rightSeverity = rightCase ? severityOrder[rightCase.severity] : 99;

  if (leftSeverity !== rightSeverity) {
    return leftSeverity - rightSeverity;
  }

  return typeOrder[left.type] - typeOrder[right.type] || left.caseId.localeCompare(right.caseId);
}
