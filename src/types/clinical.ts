export type InteractionSeverity = "Nghiêm trọng" | "Trung bình" | "Nhẹ";

export interface ClinicalContextInput {
  age?: string;
  egfr?: string;
  notes?: string;
}

export interface AnalyzedDrugItem {
  inputName: string;
  genericNameVi: string;
  genericNameEn: string;
  rxcui: string;
  pharmacologicalClass: string;
  primaryIndication: string;
  databaseMatched: boolean;
  fdaSetId: string | null;
  fdaInteractionsExcerpt: string | null;
  fdaBoxedWarningExcerpt: string | null;
}

export interface DrugInteractionItem {
  id: string;
  drugA: string;
  drugB: string;
  severity: InteractionSeverity;
  mechanismType: string;
  mechanismSummary: string;
  clinicalConsequence: string;
  managementRecommendation: string;
  monitoringParameters: string[];
  evidenceSource: string;
}

export interface InteractionAnalysisResult {
  analyzedAt: string;
  inputCount: number;
  normalizedDrugs: AnalyzedDrugItem[];
  interactions: DrugInteractionItem[];
  overallClinicalSummary: string;
  teachingPointForStudent: string;
  databasesUsed: string[];
  disclaimer: string;
}

export interface DrugSearchHit {
  name: string;
  rxcui: string | null;
  rxClass: string[];
  fdaMatched: boolean;
  fdaSetId: string | null;
  genericName: string;
  brandNames: string[];
  interactionsExcerpt: string | null;
  boxedWarningExcerpt: string | null;
  pharmacologyExcerpt: string | null;
}

export interface ClinicalCasePreset {
  id: string;
  title: string;
  specialty: string;
  medications: string;
  context: ClinicalContextInput;
  learningFocus: string;
}
