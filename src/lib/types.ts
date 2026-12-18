export type SourceType = "Report" | "Log" | "Photo" | "Alert";

export type EvidenceStatus = "Verified" | "Contradicted" | "Unverified";

export interface EvidenceItem {
  id: string;
  title: string;
  sourceType: SourceType;
  sourceName: string;
  timestamp: string;
  content: string;
  imageUrl?: string;
  imageBase64?: string;
  s3Key?: string;
  credibilityScore: number;
  status: EvidenceStatus;
  extractedClaims: string[];
  entities: string[];
  aiSummary: string;
}

export interface TimelineEvent {
  id: string;
  time: string;
  location: string;
  summary: string;
  sourceId: string;
  sourceTitle: string;
  severity: "Critical" | "Warning" | "Info";
  isContradicted: boolean;
}

export interface ContradictionClaim {
  sourceId: string;
  sourceTitle: string;
  quote: string;
  time: string;
}

export interface Contradiction {
  id: string;
  title: string;
  severity: "High" | "Medium";
  claimA: ContradictionClaim;
  claimB: ContradictionClaim;
  explanation: string;
  confidence: number;
}

export interface AwsStatus {
  bedrock: boolean;
  gemini: boolean;
  s3: boolean;
  dynamodb: boolean;
  region: string;
  modelId: string;
}

export interface CaseState {
  caseId: string;
  caseName: string;
  mode: "aws-live" | "local-demo";
  evidence: EvidenceItem[];
  timeline: TimelineEvent[];
  contradictions: Contradiction[];
  awsStatus: AwsStatus;
  lastUpdated: string;
}
