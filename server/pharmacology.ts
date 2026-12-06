import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";

const MODEL_NAME = "gemini-4-hydrogen";

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    throw new Error(
      "Chưa cấu hình GEMINI_API_KEY trên máy chủ. Vui lòng kiểm tra mục Secrets trong AI Studio."
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

export interface NormalizedInputDrug {
  inputName: string;
  genericNameEn: string;
  genericNameVi: string;
  fdaSearchTerm: string;
}

export interface DatabaseDrugRecord {
  inputName: string;
  genericNameEn: string;
  genericNameVi: string;
  rxcui: string | null;
  rxClass: string[];
  fdaSetId: string | null;
  fdaBrandNames: string[];
  fdaDrugInteractionsExcerpt: string | null;
  fdaBoxedWarningExcerpt: string | null;
  fdaContraindicationsExcerpt: string | null;
  fdaPharmacologyExcerpt: string | null;
  sources: string[];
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
  severity: "Nghiêm trọng" | "Trung bình" | "Nhẹ";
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

async function fetchWithTimeout(url: string, timeoutMs = 6000): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      signal: controller.signal,
      headers: {
        Accept: "application/json",
      },
    });
  } finally {
    clearTimeout(timer);
  }
}

function truncateText(text: string | undefined | null, maxLen = 1400): string | null {
  if (!text) return null;
  const cleaned = text.replace(/\s+/g, " ").trim();
  if (!cleaned) return null;
  if (cleaned.length <= maxLen) return cleaned;
  return `${cleaned.slice(0, maxLen).trim()}...`;
}

async function fetchRxNormInfo(drugName: string): Promise<{ rxcui: string | null; rxClass: string[] }> {
  try {
    const encoded = encodeURIComponent(drugName.trim());
    let rxcui: string | null = null;

    const exactRes = await fetchWithTimeout(
      `https://rxnav.nlm.nih.gov/REST/rxcui.json?name=${encoded}&search=2`
    );
    if (exactRes.ok) {
      const exactJson = (await exactRes.json()) as {
        idGroup?: { rxnormId?: string[] };
      };
      rxcui = exactJson.idGroup?.rxnormId?.[0] ?? null;
    }

    if (!rxcui) {
      const approxRes = await fetchWithTimeout(
        `https://rxnav.nlm.nih.gov/REST/approximateTerm.json?term=${encoded}&maxEntries=1`
      );
      if (approxRes.ok) {
        const approxJson = (await approxRes.json()) as {
          approximateGroup?: { candidate?: Array<{ rxcui?: string }> };
        };
        rxcui = approxJson.approximateGroup?.candidate?.[0]?.rxcui ?? null;
      }
    }

    const rxClass: string[] = [];
    if (rxcui) {
      const classRes = await fetchWithTimeout(
        `https://rxnav.nlm.nih.gov/REST/rxclass/class/byRxcui.json?rxcui=${encodeURIComponent(
          rxcui
        )}&relaSource=ATC`
      );
      if (classRes.ok) {
        const classJson = (await classRes.json()) as {
          rxclassDrugInfoList?: {
            rxclassDrugInfo?: Array<{
              rxclassMinConceptItem?: { className?: string };
            }>;
          };
        };
        const items = classJson.rxclassDrugInfoList?.rxclassDrugInfo ?? [];
        for (const item of items) {
          const name = item.rxclassMinConceptItem?.className;
          if (name && !rxClass.includes(name)) {
            rxClass.push(name);
          }
          if (rxClass.length >= 3) break;
        }
      }
    }

    return { rxcui, rxClass };
  } catch {
    return { rxcui: null, rxClass: [] };
  }
}

interface OpenFdaLabelResult {
  results?: Array<{
    set_id?: string;
    drug_interactions?: string[];
    boxed_warning?: string[];
    contraindications?: string[];
    clinical_pharmacology?: string[];
    openfda?: {
      generic_name?: string[];
      brand_name?: string[];
      substance_name?: string[];
      pharm_class_epc?: string[];
      rxcui?: string[];
    };
  }>;
}

async function fetchOpenFdaLabel(
  searchTerm: string,
  fallbackTerm?: string
): Promise<{
  setId: string | null;
  brandNames: string[];
  epcClasses: string[];
  rxcui: string | null;
  drugInteractions: string | null;
  boxedWarning: string | null;
  contraindications: string | null;
  clinicalPharmacology: string | null;
}> {
  const candidates = [searchTerm, fallbackTerm].filter(
    (v): v is string => Boolean(v && v.trim())
  );

  for (const term of candidates) {
    try {
      const clean = term.replace(/["\\]/g, "").trim();
      const query = encodeURIComponent(
        `(openfda.generic_name:"${clean}" OR openfda.substance_name:"${clean}" OR openfda.brand_name:"${clean}")`
      );
      const res = await fetchWithTimeout(
        `https://api.fda.gov/drug/label.json?search=${query}&limit=1`,
        6500
      );
      if (!res.ok) continue;

      const data = (await res.json()) as OpenFdaLabelResult;
      const item = data.results?.[0];
      if (!item) continue;

      return {
        setId: item.set_id ?? null,
        brandNames: item.openfda?.brand_name?.slice(0, 4) ?? [],
        epcClasses: item.openfda?.pharm_class_epc?.slice(0, 3) ?? [],
        rxcui: item.openfda?.rxcui?.[0] ?? null,
        drugInteractions: truncateText(item.drug_interactions?.[0], 1800),
        boxedWarning: truncateText(item.boxed_warning?.[0], 800),
        contraindications: truncateText(item.contraindications?.[0], 800),
        clinicalPharmacology: truncateText(item.clinical_pharmacology?.[0], 900),
      };
    } catch {
      // Continue to fallback candidate
    }
  }

  return {
    setId: null,
    brandNames: [],
    epcClasses: [],
    rxcui: null,
    drugInteractions: null,
    boxedWarning: null,
    contraindications: null,
    clinicalPharmacology: null,
  };
}

async function normalizeMedicationList(rawText: string): Promise<NormalizedInputDrug[]> {
  const ai = getGeminiClient();

  const response = await ai.models.generateContent({
    model: MODEL_NAME,
    contents: `Phân tách và chuẩn hóa danh sách thuốc sau thành từng hoạt chất đơn lẻ (nếu là thuốc phối hợp như Augmentin thì tách hoặc ghi rõ hoạt chất chính, chuyển tên biệt dược hoặc tên tiếng Việt sang tên gốc chuẩn quốc tế INN/USAN để tra cứu RxNorm và OpenFDA).

Danh sách thuốc đầu vào:
"""
${rawText}
"""`,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      systemInstruction:
        "Bạn là hệ thống chuẩn hóa danh mục thuốc lâm sàng. Hãy tách từng thuốc trong văn bản đầu vào, chuyển biệt dược/tên tiếng Việt về hoạt chất quốc tế (ví dụ: Paracetamol -> Acetaminophen cho fdaSearchTerm nhưng genericNameVi vẫn là Paracetamol; Plavix -> Clopidogrel; Lipitor -> Atorvastatin; Glucophage -> Metformin; Concor -> Bisoprolol; Augmentin -> Amoxicillin + Clavulanate).",
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            inputName: {
              type: Type.STRING,
              description: "Tên thuốc gốc người dùng đã nhập (giữ nguyên liều nếu có).",
            },
            genericNameEn: {
              type: Type.STRING,
              description: "Tên hoạt chất chuẩn quốc tế INN bằng tiếng Anh.",
            },
            genericNameVi: {
              type: Type.STRING,
              description: "Tên hoạt chất chuẩn theo Dược thư Việt Nam.",
            },
            fdaSearchTerm: {
              type: Type.STRING,
              description:
                "Tên hoạt chất chuẩn USAN để tra cứu chính xác trên OpenFDA/RxNorm (ví dụ Acetaminophen thay vì Paracetamol).",
            },
          },
          required: ["inputName", "genericNameEn", "genericNameVi", "fdaSearchTerm"],
        },
      },
    },
  });

  const parsed = JSON.parse((response.text ?? "[]").trim()) as NormalizedInputDrug[];
  return parsed.slice(0, 15);
}

async function queryDatabasesForDrugs(
  drugs: NormalizedInputDrug[]
): Promise<DatabaseDrugRecord[]> {
  return Promise.all(
    drugs.map(async (drug) => {
      const [rxInfo, fdaInfo] = await Promise.all([
        fetchRxNormInfo(drug.fdaSearchTerm),
        fetchOpenFdaLabel(drug.fdaSearchTerm, drug.genericNameEn),
      ]);

      const mergedClasses = Array.from(
        new Set([...rxInfo.rxClass, ...fdaInfo.epcClasses])
      ).slice(0, 4);

      const resolvedRxcui = rxInfo.rxcui ?? fdaInfo.rxcui;
      const sources: string[] = [];
      if (resolvedRxcui || rxInfo.rxClass.length > 0) {
        sources.push("NIH RxNorm / RxClass");
      }
      if (fdaInfo.setId || fdaInfo.drugInteractions) {
        sources.push("OpenFDA SPL");
      }

      return {
        inputName: drug.inputName,
        genericNameEn: drug.genericNameEn,
        genericNameVi: drug.genericNameVi,
        rxcui: resolvedRxcui,
        rxClass: mergedClasses,
        fdaSetId: fdaInfo.setId,
        fdaBrandNames: fdaInfo.brandNames,
        fdaDrugInteractionsExcerpt: fdaInfo.drugInteractions,
        fdaBoxedWarningExcerpt: fdaInfo.boxedWarning,
        fdaContraindicationsExcerpt: fdaInfo.contraindications,
        fdaPharmacologyExcerpt: fdaInfo.clinicalPharmacology,
        sources,
      };
    })
  );
}

export async function analyzeDrugInteractions(
  medicationInput: string,
  context?: ClinicalContextInput
): Promise<InteractionAnalysisResult> {
  const normalizedInputDrugs = await normalizeMedicationList(medicationInput);

  if (normalizedInputDrugs.length === 0) {
    throw new Error(
      "Không nhận diện được tên thuốc hợp lệ trong danh sách. Vui lòng nhập ít nhất 1–2 hoạt chất hoặc biệt dược."
    );
  }

  const dbRecords = await queryDatabasesForDrugs(normalizedInputDrugs);

  const evidencePayload = dbRecords.map((rec) => ({
    inputName: rec.inputName,
    genericNameEn: rec.genericNameEn,
    genericNameVi: rec.genericNameVi,
    rxcui: rec.rxcui,
    classes: rec.rxClass,
    fdaDrugInteractions: rec.fdaDrugInteractionsExcerpt,
    fdaBoxedWarning: rec.fdaBoxedWarningExcerpt,
    fdaContraindications: rec.fdaContraindicationsExcerpt,
    fdaPharmacology: rec.fdaPharmacologyExcerpt,
    verifiedSources: rec.sources,
  }));

  const contextLines: string[] = [];
  if (context?.age?.trim()) contextLines.push(`- Tuổi bệnh nhân: ${context.age.trim()}`);
  if (context?.egfr?.trim())
    contextLines.push(`- Chức năng thận (eGFR / CrCl): ${context.egfr.trim()}`);
  if (context?.notes?.trim())
    contextLines.push(`- Bối cảnh lâm sàng bổ sung: ${context.notes.trim()}`);

  const ai = getGeminiClient();

  const prompt = `Bạn là Dược sĩ Lâm sàng cao cấp đang hướng dẫn sinh viên Dược thực hành thẩm định đơn thuốc.
Hãy phân tích toàn bộ các tương tác thuốc tiềm ẩn (bao gồm tương tác dược động học, dược lực học, tương tác cộng gộp nhiều thuốc trên cùng cơ quan đích như xuất huyết, kéo dài QTc, tăng kali máu, độc tính thận) giữa các thuốc sau:

${contextLines.length > 0 ? `Thông tin bệnh nhân:\n${contextLines.join("\n")}\n\n` : ""}Dữ liệu chuẩn hóa và chuyên luận trích xuất từ NIH RxNorm & OpenFDA Drug Label API:
${JSON.stringify(evidencePayload, null, 2)}

Yêu cầu chuyên môn:
1. Kiểm tra chéo từng cặp thuốc trong danh sách (nếu chỉ có 1 thuốc thì trả mảng interactions rỗng và nêu rõ cần tối thiểu 2 thuốc để đối chiếu tương tác cặp, đồng thời vẫn tóm tắt lưu ý sử dụng thuốc đó).
2. Phân loại mức độ nghiêm trọng CHÍNH XÁC theo 3 cấp:
   - "Nghiêm trọng": Chống chỉ định hoặc tương tác nguy hiểm đe dọa tính mạng/tổn thương cơ quan nặng, cần tránh phối hợp hoặc thay thế thuốc ngay.
   - "Trung bình": Có ý nghĩa lâm sàng rõ rệt, cần theo dõi sát chỉ số cận lâm sàng, điều chỉnh liều hoặc giãn cách thời gian dùng.
   - "Nhẹ": Tương tác ít có ý nghĩa lâm sàng hoặc nguy cơ thấp, chủ yếu lưu ý theo dõi triệu chứng thông thường.
3. Giải thích cơ chế ngắn gọn, súc tích, chuẩn thuật ngữ Dược lý học (CYP450, P-gp, OATP1B1, cạnh tranh gắn protein huyết tương, ức chế COX-1 niêm mạc dạ dày, hiệp đồng ức chế kết tập tiểu cầu, kéo dài khoảng QT, tăng kali máu qua trục RAAS...).
4. Đề xuất hướng xử trí thực tế cho sinh viên Dược và các thông số cần theo dõi.
5. Luôn trích dẫn nguồn đối chiếu phù hợp (ví dụ: OpenFDA Drug Label, NIH RxNorm, Dược thư Quốc gia Việt Nam, Lexicomp / Stockley's Drug Interactions).
6. Viết toàn bộ nội dung kết quả bằng tiếng Việt chuyên ngành Dược rõ ràng, mạch lạc.`;

  const response = await ai.models.generateContent({
    model: MODEL_NAME,
    contents: prompt,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
      systemInstruction:
        "Bạn là AI Agent Dược sĩ Lâm sàng hỗ trợ đào tạo sinh viên Dược. Luôn đảm bảo chính xác về dược lý học, không bịa đặt dữ liệu RxCUI ngoài dữ liệu cung cấp, phân loại nghiêm ngặt mức độ nghiêm trọng (Nhẹ, Trung bình, Nghiêm trọng) và luôn đính kèm cảnh báo miễn trừ trách nhiệm y khoa.",
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          normalizedDrugs: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                inputName: { type: Type.STRING },
                genericNameVi: { type: Type.STRING },
                genericNameEn: { type: Type.STRING },
                pharmacologicalClass: {
                  type: Type.STRING,
                  description: "Nhóm dược lý chính bằng tiếng Việt.",
                },
                primaryIndication: {
                  type: Type.STRING,
                  description: "Chỉ định điều trị chính ngắn gọn.",
                },
              },
              required: [
                "inputName",
                "genericNameVi",
                "genericNameEn",
                "pharmacologicalClass",
                "primaryIndication",
              ],
            },
          },
          interactions: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                drugA: { type: Type.STRING },
                drugB: { type: Type.STRING },
                severity: {
                  type: Type.STRING,
                  description: 'Chỉ được phép là "Nghiêm trọng", "Trung bình", hoặc "Nhẹ".',
                },
                mechanismType: {
                  type: Type.STRING,
                  description: 'Ví dụ: "Dược động học (PK)", "Dược lực học (PD)", hoặc "PK & PD phối hợp".',
                },
                mechanismSummary: {
                  type: Type.STRING,
                  description: "Giải thích cơ chế dược lý ngắn gọn trong 1–3 câu.",
                },
                clinicalConsequence: {
                  type: Type.STRING,
                  description: "Hậu quả lâm sàng tiềm ẩn trên người bệnh.",
                },
                managementRecommendation: {
                  type: Type.STRING,
                  description: "Hướng xử trí lâm sàng đề xuất cho dược sĩ.",
                },
                monitoringParameters: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: "Các chỉ số hoặc dấu hiệu cần theo dõi.",
                },
                evidenceSource: {
                  type: Type.STRING,
                  description: "Nguồn cơ sở dữ liệu dược lý tham chiếu.",
                },
              },
              required: [
                "drugA",
                "drugB",
                "severity",
                "mechanismType",
                "mechanismSummary",
                "clinicalConsequence",
                "managementRecommendation",
                "monitoringParameters",
                "evidenceSource",
              ],
            },
          },
          overallClinicalSummary: {
            type: Type.STRING,
            description: "Nhận định tổng quan của dược sĩ lâm sàng về đơn thuốc.",
          },
          teachingPointForStudent: {
            type: Type.STRING,
            description: "Điểm nhấn kiến thức lâm sàng cốt lõi dành cho sinh viên Dược.",
          },
        },
        required: [
          "normalizedDrugs",
          "interactions",
          "overallClinicalSummary",
          "teachingPointForStudent",
        ],
      },
    },
  });

  const aiParsed = JSON.parse((response.text ?? "{}").trim()) as {
    normalizedDrugs?: Array<{
      inputName: string;
      genericNameVi: string;
      genericNameEn: string;
      pharmacologicalClass: string;
      primaryIndication: string;
    }>;
    interactions?: Array<Omit<DrugInteractionItem, "id">>;
    overallClinicalSummary?: string;
    teachingPointForStudent?: string;
  };

  const mergedDrugs: AnalyzedDrugItem[] = dbRecords.map((dbRec, idx) => {
    const aiDrug = aiParsed.normalizedDrugs?.[idx];
    return {
      inputName: dbRec.inputName,
      genericNameVi: aiDrug?.genericNameVi ?? dbRec.genericNameVi,
      genericNameEn: aiDrug?.genericNameEn ?? dbRec.genericNameEn,
      rxcui: dbRec.rxcui ?? "Chưa ánh xạ",
      pharmacologicalClass:
        aiDrug?.pharmacologicalClass ??
        (dbRec.rxClass.join(", ") || "Đang phân loại"),
      primaryIndication: aiDrug?.primaryIndication ?? "Theo chỉ định lâm sàng",
      databaseMatched: dbRec.sources.length > 0,
      fdaSetId: dbRec.fdaSetId,
      fdaInteractionsExcerpt: dbRec.fdaDrugInteractionsExcerpt,
      fdaBoxedWarningExcerpt: dbRec.fdaBoxedWarningExcerpt,
    };
  });

  const severityOrder: Record<string, number> = {
    "Nghiêm trọng": 0,
    "Trung bình": 1,
    "Nhẹ": 2,
  };

  const normalizedInteractions: DrugInteractionItem[] = (
    aiParsed.interactions ?? []
  )
    .map((item, idx) => {
      const normalizedSeverity: "Nghiêm trọng" | "Trung bình" | "Nhẹ" =
        item.severity === "Nghiêm trọng" ||
        item.severity === "Trung bình" ||
        item.severity === "Nhẹ"
          ? item.severity
          : "Trung bình";

      return {
        ...item,
        severity: normalizedSeverity,
        id: `ddi-${idx + 1}`,
      };
    })
    .sort((a, b) => severityOrder[a.severity] - severityOrder[b.severity]);

  const usedDbSet = new Set<string>([
    "NIH RxNorm / RxClass (NLM)",
    "OpenFDA Drug Labeling (SPL)",
    "Dược thư Quốc gia & Tài liệu Dược lâm sàng",
  ]);

  return {
    analyzedAt: new Date().toISOString(),
    inputCount: mergedDrugs.length,
    normalizedDrugs: mergedDrugs,
    interactions: normalizedInteractions,
    overallClinicalSummary:
      aiParsed.overallClinicalSummary ??
      "Đã hoàn tất đối chiếu tương tác thuốc trên danh mục hoạt chất đã nhập.",
    teachingPointForStudent:
      aiParsed.teachingPointForStudent ??
      "Luôn đối chiếu đồng thời cơ chế dược động học (CYP450, P-gp) và dược lực học hiệp đồng khi đánh giá đơn thuốc đa trị liệu.",
    databasesUsed: Array.from(usedDbSet),
    disclaimer:
      "Cảnh báo miễn trừ trách nhiệm y khoa: Kết quả phân tích chỉ phục vụ mục đích học tập, nghiên cứu và tham khảo chuyên môn dành cho sinh viên Dược; không thay thế cho chẩn đoán y khoa, quyết định kê đơn của bác sĩ hoặc đánh giá lâm sàng trực tiếp của dược sĩ có chứng chỉ hành nghề. Mọi thay đổi phác đồ điều trị của người bệnh cần được bác sĩ điều trị xem xét và phê duyệt.",
  };
}

export async function lookupSingleDrugInDatabases(query: string): Promise<DrugSearchHit> {
  const trimmed = query.trim();
  if (!trimmed) {
    throw new Error("Vui lòng nhập tên hoạt chất hoặc biệt dược để tra cứu.");
  }

  let searchEn = trimmed;
  try {
    const ai = getGeminiClient();
    const res = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: `Chuyển tên thuốc "${trimmed}" thành 1 tên hoạt chất chuẩn USAN/INN tiếng Anh duy nhất để tra cứu OpenFDA/RxNorm (ví dụ: Paracetamol -> Acetaminophen, Panadol -> Acetaminophen, Plavix -> Clopidogrel). Chỉ trả về đúng 1 tên hoạt chất tiếng Anh, không giải thích.`,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    });
    const candidate = (res.text ?? "").trim().replace(/["'.\n]/g, "");
    if (candidate && candidate.length < 60) {
      searchEn = candidate;
    }
  } catch {
    // Fallback to raw query if normalization fails
  }

  const [rxInfo, fdaInfo] = await Promise.all([
    fetchRxNormInfo(searchEn),
    fetchOpenFdaLabel(searchEn, trimmed),
  ]);

  const classes = Array.from(new Set([...rxInfo.rxClass, ...fdaInfo.epcClasses])).slice(0, 4);

  return {
    name: trimmed,
    genericName: searchEn,
    rxcui: rxInfo.rxcui ?? fdaInfo.rxcui,
    rxClass: classes,
    fdaMatched: Boolean(fdaInfo.setId || fdaInfo.drugInteractions),
    fdaSetId: fdaInfo.setId,
    brandNames: fdaInfo.brandNames,
    interactionsExcerpt: fdaInfo.drugInteractions,
    boxedWarningExcerpt: fdaInfo.boxedWarning,
    pharmacologyExcerpt: fdaInfo.clinicalPharmacology,
  };
}
