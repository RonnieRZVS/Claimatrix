export type ClientStatus = 'Wait List' | 'In the Process' | 'Completed' | 'Revisioning';

export interface Client {
  id: string;
  name: string;
  conditions: string;
  status: ClientStatus;
}

export interface Claimant {
  name: string;
  dob: string;
  phone: string;
  vaFileNumber: string;
  ssn: string;
  email: string;
  // FIX: Added optional claimType to support its usage in azureAiService.ts
  claimType?: string;
}

export interface ClaimCondition {
  id:string;
  name: string;
  diagnosticCode: string;
  claimType: string[];
  secondaryTo?: string;
}

export interface KeyPoints {
  inServiceOnset: string;
  layEvidence: string;
  diagnosisImpairment: string;
  nexus: string;
  corroboratingEvidence: string;
}

export interface ClaimDocument {
  id: string;
  name: string;
  pages: string;
  relevance: string;
}

export interface ClaimPackage {
  claimant: Claimant;
  conditions: ClaimCondition[];
  documents: ClaimDocument[];
  claimOverview: string;
  keyPoints: KeyPoints;
  inSummary: string;

  // Enforce SOP lock: when true, package was produced/validated under SOP V80.15T
  // and cannot be created/modified except via the AI SOP flow.
  sopLocked?: boolean;
}
