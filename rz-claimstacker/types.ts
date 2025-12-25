
export interface MinimalContext {
  claimedConditions: string[];
  claimType: "Primary" | "Secondary" | "Supplemental" | "Increase" | "Higher-Level Review" | "Primary/Direct Service";
  patientInfo: string;
}

export interface BoundingBox {
  x: number; 
  y: number;
  width: number;
  height: number;
}

export type ConfidenceLevel = 'High' | 'Medium' | 'Low';

export type FlagType = 'nexus' | 'onset' | 'severity' | 'corroboration' | 'medication' | 'diagnosis' | 'chronology' | 'contradiction' | 'other';

export interface EvidenceFlag {
  id: string;
  condition: string;
  type: FlagType;
  snippet: string;
  page: number;
  boundingBox?: BoundingBox;
  confidence: number;
  reasons: string[];
  docId: string;
  timestamp: string;
  recommendedAction: string;
}

export interface MatrixCell {
  docId: string;
  condition: string;
  strength: 'Strong' | 'Moderate' | 'Weak' | 'None';
  reason?: string;
}

export interface AnalysisResult {
  context: MinimalContext;
  documents: { id: string; filename: string; pages: number }[];
  flags: EvidenceFlag[];
  summary: {
    condition: string;
    text: string;
    nexusScore: number;
    readinessScore: number;
    gaps: string[];
  }[];
  timeline: {
    date: string;
    formattedDate: string;
    type: string;
    description: string;
    condition: string;
  }[];
  matrix: MatrixCell[];
  masterSummary?: string;
}

export interface UploadedFile {
  file: File;
  id: string;
  base64: string;
  mimeType: string;
}
