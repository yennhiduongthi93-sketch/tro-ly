export type InteractionSeverity = "Nghiêm trọng" | "Trung bình" | "Nhẹ";

export interface VerifiedDrugCitation {
  name: string;
  genericNameEn: string;
  rxcui: string | null;
  rxClass: string[];
  fdaMatched: boolean;
  fdaSetId: string | null;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
  verifiedDrugs?: VerifiedDrugCitation[];
  databasesUsed?: string[];
}

export interface ChatTurnResponse {
  sessionId: string;
  reply: string;
  modelUsed: string;
  verifiedDrugs: VerifiedDrugCitation[];
  databasesUsed: string[];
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
  context: {
    age?: string;
    egfr?: string;
    notes?: string;
  };
  learningFocus: string;
}
