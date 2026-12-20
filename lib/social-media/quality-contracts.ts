export interface SocialRoutePerfBudget {
  route: string;
  lcpMs: number;
  cls: number;
  inpMs: number;
}

export interface SocialA11yAuditResult {
  route: string;
  criticalViolations: number;
  seriousViolations: number;
  timestamp: string;
}

export type SocialRouteQualityStatus = "pass" | "warn" | "fail";

export interface SocialVisualSnapshotCase {
  id: string;
  route: string;
  viewport: {
    width: number;
    height: number;
  };
  section: string;
}

export interface SocialParityException {
  id: string;
  route: string;
  section: string;
  reason: string;
  approvedBy: string;
  approvedAt: string;
}

export interface SocialRouteVisualStatus {
  route: string;
  viewport: string;
  status: SocialRouteQualityStatus;
  checkedAt: string;
  notes?: string;
}
