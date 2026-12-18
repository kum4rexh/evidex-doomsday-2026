import type { CaseState, EvidenceItem, SourceType } from "./types";
import { getAwsConfigStatus } from "./aws-clients";

export const DEFAULT_CASE_ID = "monsoon-drill-india";

export function createInitialCaseState(): CaseState {
  const awsStatus = getAwsConfigStatus();
  const mode = awsStatus.bedrock || awsStatus.dynamodb ? "aws-live" : "local-demo";

  const evidence: EvidenceItem[] = [
    {
      id: "ev-001",
      title: "Field Radio Log #14 — North Spillway Checkpost",
      sourceType: "Log",
      sourceName: "Rescue Drill Bravo Team (India)",
      timestamp: "2026-12-18 13:45 IST",
      content:
        "Simulated monsoon surge test at North Spillway Checkpost (13:40 IST). Bridge Span B is marked under structural inspection and closed for heavy drill convoys. Redirecting vehicles to Bypass Route B.",
      credibilityScore: 92,
      status: "Verified",
      extractedClaims: [
        "Simulated monsoon surge logged at North Spillway Checkpost at 13:40 IST.",
        "Bridge Span B is under inspection and closed for heavy drill convoys.",
        "Drill vehicles redirected to Bypass Route B.",
      ],
      entities: [
        "North Spillway Checkpost",
        "Bridge Span B",
        "Bypass Route B",
        "Rescue Drill Bravo",
      ],
      aiSummary:
        "Firsthand drill radio log confirming simulated surge test at 13:40 IST and temporary closure of Bridge Span B.",
    },
    {
      id: "ev-003",
      title: "Zone-B Substation Telemetry & Load Alert",
      sourceType: "Alert",
      sourceName: "Grid Telemetry Simulator (India)",
      timestamp: "2026-12-18 14:30 IST",
      content:
        "Zone-B Substation switched to scheduled backup mode at 14:28 IST during readiness drill. Relief Camp Alpha switched to backup generator (estimated 5 hours reserve remaining).",
      credibilityScore: 94,
      status: "Verified",
      extractedClaims: [
        "Zone-B Substation entered backup mode at 14:28 IST.",
        "Relief Camp Alpha is running on backup generator with ~5 hours reserve left.",
      ],
      entities: [
        "Zone-B Substation",
        "Relief Camp Alpha",
        "Backup Generator",
      ],
      aiSummary:
        "Automated grid telemetry confirming scheduled backup mode at 14:28 IST and 5-hour generator window at Relief Camp Alpha.",
    },
    {
      id: "ev-004",
      title: "Unverified Social Forward — Route & Power Status",
      sourceType: "Report",
      sourceName: "Simulated Community Feed",
      timestamp: "2026-12-18 15:05 IST",
      content:
        "Unverified message circulating in sample feed claims Relief Camp Alpha has full grid power restored and advises vehicles to cross Bridge Span B.",
      credibilityScore: 24,
      status: "Contradicted",
      extractedClaims: [
        "Claims Relief Camp Alpha has full grid power restored.",
        "Advises vehicles to cross Bridge Span B.",
      ],
      entities: ["Relief Camp Alpha", "Bridge Span B", "Simulated Community Feed"],
      aiSummary:
        "Misinformation test forward contradicting both Grid Telemetry (backup mode) and Field Log #14 (Bridge Span B closed).",
    },
  ];

  return {
    caseId: DEFAULT_CASE_ID,
    caseName: "Operation Jal-Rakshak: Simulated Monsoon Readiness Drill (India)",
    mode,
    evidence,
    timeline: [
      {
        id: "tl-001",
        time: "13:40 IST",
        location: "North Spillway Checkpost (Drill Zone)",
        summary: "Simulated surge logged; Bridge Span B marked closed for inspection.",
        sourceId: "ev-001",
        sourceTitle: "Field Radio Log #14 — North Spillway Checkpost",
        severity: "Critical",
        isContradicted: false,
      },
      {
        id: "tl-003",
        time: "14:28 IST",
        location: "Zone-B Substation / Relief Camp Alpha",
        summary: "Zone-B Substation in backup mode; Relief Camp Alpha on 5-hour reserve.",
        sourceId: "ev-003",
        sourceTitle: "Zone-B Substation Telemetry & Load Alert",
        severity: "Warning",
        isContradicted: false,
      },
      {
        id: "tl-004",
        time: "15:05 IST",
        location: "Bridge Span B (Simulated Corridor)",
        summary: "Unverified forward falsely claims grid power restored and Bridge Span B open.",
        sourceId: "ev-004",
        sourceTitle: "Unverified Social Forward — Route & Power Status",
        severity: "Critical",
        isContradicted: true,
      },
    ],
    contradictions: [
      {
        id: "con-001",
        title: "Bridge Span B Access & Status Conflict",
        severity: "High",
        claimA: {
          sourceId: "ev-001",
          sourceTitle: "Field Radio Log #14 — North Spillway Checkpost",
          quote:
            "Bridge Span B is marked under structural inspection and closed for heavy drill convoys.",
          time: "13:45 IST",
        },
        claimB: {
          sourceId: "ev-004",
          sourceTitle: "Unverified Social Forward — Route & Power Status",
          quote: "advises vehicles to cross Bridge Span B.",
          time: "15:05 IST",
        },
        explanation:
          "Verified Rescue Drill Bravo field log (13:45 IST) confirms Bridge Span B is closed for inspection, directly contradicting the 15:05 IST unverified forward directing vehicles across it.",
        confidence: 97,
      },
    ],
    awsStatus,
    lastUpdated: new Date().toISOString(),
  };
}

export const MISLEADING_DEMO_PAYLOAD: {
  title: string;
  sourceType: SourceType;
  sourceName: string;
  content: string;
} = {
  title: "Simulated Press Bulletin #99 — All-Clear Notice",
  sourceType: "Alert",
  sourceName: "Mock Regional Mirror (India)",
  content:
    "SIMULATED BULLETIN (16:10 IST): Unverified notice claims Bridge Span B is open, dry, and safe for two-way traffic. Zone-B Substation has also restored full grid power to Relief Camp Alpha; reserve supply dispatch is cancelled.",
};
