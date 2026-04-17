import { CaseType, ReportArtifactType } from '@os/prisma-tools/tenant';

export const ARTICLE14_PATH_TYPES = ['AEV', 'SEVERE_INCIDENT', 'NONE'] as const;
export const ARTICLE14_QUALIFICATION_STATES = [
  'ASSESSMENT',
  'REPORTABLE',
] as const;
export const ARTICLE14_LANE_TYPES = [
  'EARLY_WARNING_24H',
  'NOTIFICATION_72H',
  'FINAL_REPORT',
  'USER_NOTICE',
] as const;
export const ARTICLE14_STATUS_FILTERS = [
  'ALL',
  'DUE_24H',
  'BLOCKED',
  'USER_NOTICE_OPEN',
  'ASSESSMENT',
] as const;

export type Article14PathType = (typeof ARTICLE14_PATH_TYPES)[number];
export type Article14QualificationState =
  (typeof ARTICLE14_QUALIFICATION_STATES)[number];
export type Article14LaneType = (typeof ARTICLE14_LANE_TYPES)[number];
export type Article14StatusFilter = (typeof ARTICLE14_STATUS_FILTERS)[number];

export function deriveQualificationState(
  caseType: CaseType,
): Article14QualificationState {
  return caseType === CaseType.OTHER_VULNERABILITY
    ? 'ASSESSMENT'
    : 'REPORTABLE';
}

export function mapCaseTypeToPathType(caseType: CaseType): Article14PathType {
  switch (caseType) {
    case CaseType.ACTIVELY_EXPLOITED_VULNERABILITY:
      return 'AEV';
    case CaseType.SEVERE_INCIDENT:
      return 'SEVERE_INCIDENT';
    case CaseType.OTHER_VULNERABILITY:
    default:
      return 'NONE';
  }
}

export function mapPathTypeToCaseType(pathType: Article14PathType): CaseType {
  switch (pathType) {
    case 'AEV':
      return CaseType.ACTIVELY_EXPLOITED_VULNERABILITY;
    case 'SEVERE_INCIDENT':
      return CaseType.SEVERE_INCIDENT;
    case 'NONE':
    default:
      return CaseType.OTHER_VULNERABILITY;
  }
}

export function mapReportArtifactTypeToLaneType(
  reportType: ReportArtifactType,
): Article14LaneType {
  switch (reportType) {
    case ReportArtifactType.EARLY_WARNING_24H:
      return 'EARLY_WARNING_24H';
    case ReportArtifactType.NOTIFICATION_72H:
      return 'NOTIFICATION_72H';
    case ReportArtifactType.FINAL_REPORT:
      return 'FINAL_REPORT';
    case ReportArtifactType.USER_NOTIFICATION_DRAFT:
    default:
      return 'USER_NOTICE';
  }
}

export function mapLaneTypeToReportArtifactType(
  laneType: Article14LaneType,
): ReportArtifactType {
  switch (laneType) {
    case 'EARLY_WARNING_24H':
      return ReportArtifactType.EARLY_WARNING_24H;
    case 'NOTIFICATION_72H':
      return ReportArtifactType.NOTIFICATION_72H;
    case 'FINAL_REPORT':
      return ReportArtifactType.FINAL_REPORT;
    case 'USER_NOTICE':
    default:
      return ReportArtifactType.USER_NOTIFICATION_DRAFT;
  }
}

export function getLaneSequenceOrder(laneType: Article14LaneType) {
  switch (laneType) {
    case 'EARLY_WARNING_24H':
      return 10;
    case 'NOTIFICATION_72H':
      return 20;
    case 'FINAL_REPORT':
      return 30;
    case 'USER_NOTICE':
    default:
      return 40;
  }
}

export function getLaneLabel(
  laneType: Article14LaneType,
  pathType: Article14PathType,
) {
  switch (laneType) {
    case 'EARLY_WARNING_24H':
      return '24h Early Warning';
    case 'NOTIFICATION_72H':
      return pathType === 'SEVERE_INCIDENT'
        ? '72h Incident Notification'
        : '72h Vulnerability Notification';
    case 'FINAL_REPORT':
      return 'Final Report';
    case 'USER_NOTICE':
    default:
      return 'Affected-user Notice';
  }
}

export function buildNextDeadlineRule(pathType: Article14PathType) {
  switch (pathType) {
    case 'AEV':
      return '24h -> 72h -> final report due 14 days after corrective or mitigating measure availability';
    case 'SEVERE_INCIDENT':
      return '24h -> 72h -> final report due 1 month after 72h incident notification submission';
    case 'NONE':
    default:
      return 'Assessment review only until PSIRT confirms a CRA Article 14 path';
  }
}

export function buildCaseTitle(
  vulnerabilityId: string | null | undefined,
  caseKey: string,
  sourceSummary: string | null | undefined,
) {
  const title = String(sourceSummary || '').trim();
  if (title) {
    return title.slice(0, 140);
  }
  return String(vulnerabilityId || '').trim() || caseKey;
}
