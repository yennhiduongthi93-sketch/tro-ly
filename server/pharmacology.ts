import { type Chat, type Content, GoogleGenAI, ThinkingLevel } from "@google/genai";

const DEFAULT_ACTIVE_MODEL = "gemini-4-hydrogen";
const FALLBACK_LITE_MODEL = "gemini-3.1-flash-lite";

function resolveModelName(): string {
  const envModel = process.env.GEMINI_MODEL?.trim();
  if (!envModel) return DEFAULT_ACTIVE_MODEL;
  const cleaned = envModel.replace(/^models\//, "");
  if (
    cleaned === "gemini-4.0-hydrogen" ||
    cleaned === "gemini-2.5-flash" ||
    cleaned === "gemini-1.5-flash" ||
    cleaned === "gemini-1.5-pro" ||
    cleaned === "gemini-2.0-flash"
  ) {
    return DEFAULT_ACTIVE_MODEL;
  }
  return cleaned;
}

const MODEL_NAME = resolveModelName();

const CLINICAL_SYSTEM_PROMPT =
  "Bạn là một Dược sĩ lâm sàng giàu kinh nghiệm tại Việt Nam. Nhiệm vụ của bạn là phân tích tương tác thuốc, phân loại rõ 3 mức độ (Nhẹ, Trung bình, Nghiêm trọng), giải thích cơ chế ngắn gọn bằng tiếng Việt dễ hiểu, đề xuất thời điểm uống thuốc hợp lý nếu có tương tác hấp thu. Nếu người dùng hỏi nội dung không liên quan đến y dược, hãy lịch sự từ chối. Luôn kết thúc bằng dòng cảnh báo: Lưu ý: Thông tin chỉ mang tính chất tham khảo học thuật, không thay thế tư vấn của bác sĩ hoặc dược sĩ.";

const MANDATORY_DISCLAIMER =
  "Lưu ý: Thông tin chỉ mang tính chất tham khảo học thuật, không thay thế tư vấn của bác sĩ hoặc dược sĩ.";

const VI_BRAND_TO_INN: Record<string, { en: string; vi: string; fda: string }> = {
  paracetamol: { en: "Paracetamol", vi: "Paracetamol", fda: "Acetaminophen" },
  acetaminophen: { en: "Acetaminophen", vi: "Paracetamol", fda: "Acetaminophen" },
  panadol: { en: "Acetaminophen", vi: "Paracetamol", fda: "Acetaminophen" },
  efferalgan: { en: "Acetaminophen", vi: "Paracetamol", fda: "Acetaminophen" },
  hapacol: { en: "Acetaminophen", vi: "Paracetamol", fda: "Acetaminophen" },
  plavix: { en: "Clopidogrel", vi: "Clopidogrel", fda: "Clopidogrel" },
  lipitor: { en: "Atorvastatin", vi: "Atorvastatin", fda: "Atorvastatin" },
  crestor: { en: "Rosuvastatin", vi: "Rosuvastatin", fda: "Rosuvastatin" },
  glucophage: { en: "Metformin", vi: "Metformin", fda: "Metformin" },
  concor: { en: "Bisoprolol", vi: "Bisoprolol", fda: "Bisoprolol" },
  augmentin: { en: "Amoxicillin", vi: "Amoxicillin / Clavulanate", fda: "Amoxicillin" },
  nexium: { en: "Esomeprazole", vi: "Esomeprazole", fda: "Esomeprazole" },
  losec: { en: "Omeprazole", vi: "Omeprazole", fda: "Omeprazole" },
  omeprazol: { en: "Omeprazole", vi: "Omeprazole", fda: "Omeprazole" },
  amlodipin: { en: "Amlodipine", vi: "Amlodipine", fda: "Amlodipine" },
  salbutamol: { en: "Albuterol", vi: "Salbutamol", fda: "Albuterol" },
  warfarin: { en: "Warfarin", vi: "Warfarin", fda: "Warfarin" },
  aspirin: { en: "Aspirin", vi: "Aspirin", fda: "Aspirin" },
  clopidogrel: { en: "Clopidogrel", vi: "Clopidogrel", fda: "Clopidogrel" },
  omeprazole: { en: "Omeprazole", vi: "Omeprazole", fda: "Omeprazole" },
  pantoprazole: { en: "Pantoprazole", vi: "Pantoprazole", fda: "Pantoprazole" },
  atorvastatin: { en: "Atorvastatin", vi: "Atorvastatin", fda: "Atorvastatin" },
  clarithromycin: { en: "Clarithromycin", vi: "Clarithromycin", fda: "Clarithromycin" },
  amlodipine: { en: "Amlodipine", vi: "Amlodipine", fda: "Amlodipine" },
  enalapril: { en: "Enalapril", vi: "Enalapril", fda: "Enalapril" },
  lisinopril: { en: "Lisinopril", vi: "Lisinopril", fda: "Lisinopril" },
  losartan: { en: "Losartan", vi: "Losartan", fda: "Losartan" },
  furosemide: { en: "Furosemide", vi: "Furosemide", fda: "Furosemide" },
  ibuprofen: { en: "Ibuprofen", vi: "Ibuprofen", fda: "Ibuprofen" },
  spironolactone: { en: "Spironolactone", vi: "Spironolactone", fda: "Spironolactone" },
  sertraline: { en: "Sertraline", vi: "Sertraline", fda: "Sertraline" },
  tramadol: { en: "Tramadol", vi: "Tramadol", fda: "Tramadol" },
  linezolid: { en: "Linezolid", vi: "Linezolid", fda: "Linezolid" },
  metformin: { en: "Metformin", vi: "Metformin", fda: "Metformin" },
  amiodarone: { en: "Amiodarone", vi: "Amiodarone", fda: "Amiodarone" },
  ciprofloxacin: { en: "Ciprofloxacin", vi: "Ciprofloxacin", fda: "Ciprofloxacin" },
  levofloxacin: { en: "Levofloxacin", vi: "Levofloxacin", fda: "Levofloxacin" },
  azithromycin: { en: "Azithromycin", vi: "Azithromycin", fda: "Azithromycin" },
  simvastatin: { en: "Simvastatin", vi: "Simvastatin", fda: "Simvastatin" },
  digoxin: { en: "Digoxin", vi: "Digoxin", fda: "Digoxin" },
  fluconazole: { en: "Fluconazole", vi: "Fluconazole", fda: "Fluconazole" },
  diclofenac: { en: "Diclofenac", vi: "Diclofenac", fda: "Diclofenac" },
  celecoxib: { en: "Celecoxib", vi: "Celecoxib", fda: "Celecoxib" },
  meloxicam: { en: "Meloxicam", vi: "Meloxicam", fda: "Meloxicam" },
  prednisolone: { en: "Prednisolone", vi: "Prednisolone", fda: "Prednisolone" },
  methylprednisolone: { en: "Methylprednisolone", vi: "Methylprednisolone", fda: "Methylprednisolone" },
  insulin: { en: "Insulin", vi: "Insulin", fda: "Insulin" },
  glimepiride: { en: "Glimepiride", vi: "Glimepiride", fda: "Glimepiride" },
  bisoprolol: { en: "Bisoprolol", vi: "Bisoprolol", fda: "Bisoprolol" },
  metoprolol: { en: "Metoprolol", vi: "Metoprolol", fda: "Metoprolol" },
  carbamazepine: { en: "Carbamazepine", vi: "Carbamazepine", fda: "Carbamazepine" },
  phenytoin: { en: "Phenytoin", vi: "Phenytoin", fda: "Phenytoin" },
  rifampin: { en: "Rifampin", vi: "Rifampicin", fda: "Rifampin" },
  rifampicin: { en: "Rifampin", vi: "Rifampicin", fda: "Rifampin" },
  ketoconazole: { en: "Ketoconazole", vi: "Ketoconazole", fda: "Ketoconazole" },
  levothyroxine: { en: "Levothyroxine", vi: "Levothyroxine", fda: "Levothyroxine" },
};

const DRUG_SUFFIX_REGEX =
  /\b([a-zA-Z]{4,}(?:statin|prazole|pril|sartan|dipine|olol|mycin|floxacin|cillin|cef|conazole|vir|pine|pam|lam|tidine|setron|profen|coxib|glitazone|gliptin|formin|parin|xaban|grel|thiazide|semide|phylline|triptyline|oxetine|traline|adol|zepam|zolam|mide|zine|done|sone|lone))\b/gi;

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

function buildChatConfig(modelName: string) {
  if (modelName.startsWith("gemini-4-")) {
    return {
      systemInstruction: CLINICAL_SYSTEM_PROMPT,
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
    };
  }
  return {
    systemInstruction: CLINICAL_SYSTEM_PROMPT,
    temperature: 0.2,
  };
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

export interface ClientHistoryMessage {
  role: "user" | "assistant";
  content: string;
}

export interface VerifiedDrugCitation {
  name: string;
  genericNameEn: string;
  rxcui: string | null;
  rxClass: string[];
  fdaMatched: boolean;
  fdaSetId: string | null;
}

export interface ChatTurnResult {
  sessionId: string;
  reply: string;
  modelUsed: string;
  verifiedDrugs: VerifiedDrugCitation[];
  databasesUsed: string[];
}

interface ChatSessionEntry {
  chat: Chat;
  modelUsed: string;
  updatedAt: number;
}

const chatSessions = new Map<string, ChatSessionEntry>();
const SESSION_TTL_MS = 2 * 60 * 60 * 1000;
const MAX_SESSIONS = 100;

function cleanupExpiredSessions() {
  const now = Date.now();
  for (const [id, entry] of chatSessions.entries()) {
    if (now - entry.updatedAt > SESSION_TTL_MS) {
      chatSessions.delete(id);
    }
  }
  while (chatSessions.size > MAX_SESSIONS) {
    const oldestKey = chatSessions.keys().next().value;
    if (!oldestKey) break;
    chatSessions.delete(oldestKey);
  }
}

export function resetChatSession(sessionId: string) {
  if (sessionId) {
    chatSessions.delete(sessionId);
  }
}

async function fetchWithTimeout(url: string, timeoutMs = 4500): Promise<Response> {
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

function truncateText(text: string | undefined | null, maxLen = 1100): string | null {
  if (!text) return null;
  const cleaned = text.replace(/\s+/g, " ").trim();
  if (!cleaned) return null;
  if (cleaned.length <= maxLen) return cleaned;
  return `${cleaned.slice(0, maxLen).trim()}...`;
}

async function fetchRxNormInfo(
  drugName: string
): Promise<{ rxcui: string | null; rxClass: string[] }> {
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
        4500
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
        drugInteractions: truncateText(item.drug_interactions?.[0], 1300),
        boxedWarning: truncateText(item.boxed_warning?.[0], 500),
        contraindications: truncateText(item.contraindications?.[0], 500),
        clinicalPharmacology: truncateText(item.clinical_pharmacology?.[0], 600),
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

function extractDrugsLocally(rawText: string): NormalizedInputDrug[] {
  const found = new Map<string, NormalizedInputDrug>();
  const lowerText = rawText.toLowerCase();

  for (const [key, mapped] of Object.entries(VI_BRAND_TO_INN)) {
    const regex = new RegExp(`\\b${key}\\b`, "i");
    if (regex.test(lowerText) && !found.has(mapped.fda.toLowerCase())) {
      found.set(mapped.fda.toLowerCase(), {
        inputName: key,
        genericNameEn: mapped.en,
        genericNameVi: mapped.vi,
        fdaSearchTerm: mapped.fda,
      });
    }
  }

  const suffixMatches = rawText.match(DRUG_SUFFIX_REGEX) ?? [];
  for (const rawWord of suffixMatches) {
    const lower = rawWord.toLowerCase();
    if (lower === "vitamin" || lower === "protein") continue;
    if (!found.has(lower)) {
      const cap = rawWord.charAt(0).toUpperCase() + rawWord.slice(1).toLowerCase();
      found.set(lower, {
        inputName: rawWord,
        genericNameEn: cap,
        genericNameVi: cap,
        fdaSearchTerm: cap,
      });
    }
  }

  return Array.from(found.values()).slice(0, 8);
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
      ).slice(0, 3);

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

function toGeminiContents(history?: ClientHistoryMessage[]): Content[] | undefined {
  if (!history || history.length === 0) return undefined;
  return history.map((msg) => ({
    role: msg.role === "assistant" ? "model" : "user",
    parts: [{ text: msg.content }],
  }));
}

function getOrCreateChatSession(
  sessionId: string,
  modelName: string,
  clientHistory?: ClientHistoryMessage[]
): Chat {
  cleanupExpiredSessions();
  const existing = chatSessions.get(sessionId);
  if (existing && existing.modelUsed === modelName) {
    existing.updatedAt = Date.now();
    return existing.chat;
  }

  const ai = getGeminiClient();
  const chat = ai.chats.create({
    model: modelName,
    history: toGeminiContents(clientHistory),
    config: buildChatConfig(modelName),
  });

  chatSessions.set(sessionId, {
    chat,
    modelUsed: modelName,
    updatedAt: Date.now(),
  });

  return chat;
}

function isTransientHighDemandError(errMsg: string): boolean {
  const lower = errMsg.toLowerCase();
  return (
    lower.includes("503") ||
    lower.includes("unavailable") ||
    lower.includes("high demand") ||
    lower.includes("overloaded")
  );
}

function isModelNotFoundError(errMsg: string): boolean {
  const lower = errMsg.toLowerCase();
  return lower.includes("404") || lower.includes("not_found");
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function sendChatTurn(
  sessionId: string,
  userMessage: string,
  clientHistory?: ClientHistoryMessage[]
): Promise<ChatTurnResult> {
  const cleanMessage = userMessage.trim();
  if (!cleanMessage) {
    throw new Error("Vui lòng nhập câu hỏi hoặc danh sách thuốc trước khi gửi.");
  }

  // Extract drug entities locally in 0ms (no extra Gemini call) & enrich with live RxNorm/OpenFDA
  const extractedDrugs = extractDrugsLocally(cleanMessage);
  const dbRecords =
    extractedDrugs.length > 0
      ? await queryDatabasesForDrugs(extractedDrugs)
      : [];

  const verifiedDrugs: VerifiedDrugCitation[] = dbRecords
    .filter((rec) => Boolean(rec.rxcui || rec.fdaSetId || rec.fdaDrugInteractionsExcerpt))
    .map((rec) => ({
      name: rec.genericNameVi || rec.inputName,
      genericNameEn: rec.genericNameEn,
      rxcui: rec.rxcui,
      rxClass: rec.rxClass,
      fdaMatched: Boolean(rec.fdaSetId || rec.fdaDrugInteractionsExcerpt),
      fdaSetId: rec.fdaSetId,
    }));

  const dbEvidenceBlock =
    verifiedDrugs.length > 0
      ? `\n\n[Dữ liệu tham chiếu từ NIH RxNorm & OpenFDA Drug Labeling cho các thuốc vừa nhắc tới:\n${JSON.stringify(
          dbRecords
            .filter((rec) => Boolean(rec.rxcui || rec.fdaDrugInteractionsExcerpt))
            .map((rec) => ({
              drug: rec.genericNameVi,
              genericEn: rec.genericNameEn,
              rxcui: rec.rxcui,
              classes: rec.rxClass,
              fdaBoxedWarning: rec.fdaBoxedWarningExcerpt,
              fdaDrugInteractions: rec.fdaDrugInteractionsExcerpt,
            })),
          null,
          2
        )}\n]`
      : "";

  const promptForTurn = `Tin nhắn của sinh viên Dược / người dùng:
"${cleanMessage}"${dbEvidenceBlock}

Yêu cầu trình bày:
- Nếu câu hỏi liên quan đến phân tích tương tác thuốc hoặc phác đồ thuốc: trình bày kết quả dưới dạng **bảng tóm tắt Markdown** (Cặp thuốc | Mức độ | Cơ chế ngắn gọn | Thời điểm uống / Xử trí) kèm **gạch đầu dòng rõ ràng** bên dưới.
- Nếu là câu hỏi tiếp nối theo ngữ cảnh phiên hiện tại (ví dụ: thời điểm uống thuốc, thực phẩm cần kiêng, thông số theo dõi...): trả lời trực tiếp dựa trên các thuốc đã trao đổi trước đó trong phiên với gạch đầu dòng rõ ràng, dễ hiểu.
- Nếu câu hỏi không liên quan đến lĩnh vực y dược: lịch sự từ chối theo đúng vai trò Dược sĩ lâm sàng.
- Luôn kết thúc bằng đúng dòng cảnh báo: "${MANDATORY_DISCLAIMER}"`;

  const candidateModels = Array.from(
    new Set([MODEL_NAME, DEFAULT_ACTIVE_MODEL, FALLBACK_LITE_MODEL])
  );

  let responseText = "";
  let modelUsed = MODEL_NAME;
  let lastError: unknown = null;

  for (const candidateModel of candidateModels) {
    const maxAttempts = candidateModel === candidateModels[0] ? 2 : 1;
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      try {
        const chat = getOrCreateChatSession(sessionId, candidateModel, clientHistory);
        const res = await chat.sendMessage({ message: promptForTurn });
        responseText = (res.text ?? "").trim();
        modelUsed = candidateModel;
        lastError = null;
        break;
      } catch (err) {
        lastError = err;
        const msg = err instanceof Error ? err.message : String(err);

        if (isModelNotFoundError(msg)) {
          break;
        }

        if (isTransientHighDemandError(msg)) {
          if (attempt < maxAttempts - 1) {
            const backoffMs = 2000 + Math.floor(Math.random() * 500);
            await sleep(backoffMs);
            continue;
          }
          break;
        }

        throw err;
      }
    }

    if (responseText) break;
  }

  if (!responseText) {
    if (lastError) throw lastError;
    throw new Error("Hệ thống AI hiện đang quá tải tạm thời. Vui lòng thử lại sau vài giây.");
  }

  const finalReply = responseText.includes(MANDATORY_DISCLAIMER)
    ? responseText
    : `${responseText}\n\n${MANDATORY_DISCLAIMER}`.trim();

  const entry = chatSessions.get(sessionId);
  if (entry) {
    entry.updatedAt = Date.now();
  }

  return {
    sessionId,
    reply: finalReply,
    modelUsed,
    verifiedDrugs,
    databasesUsed:
      verifiedDrugs.length > 0
        ? ["NIH RxNorm / RxClass", "OpenFDA Drug Labeling (SPL)"]
        : [],
  };
}

export async function lookupSingleDrugInDatabases(query: string): Promise<DrugSearchHit> {
  const trimmed = query.trim();
  if (!trimmed) {
    throw new Error("Vui lòng nhập tên hoạt chất hoặc biệt dược để tra cứu.");
  }

  const mapped = VI_BRAND_TO_INN[trimmed.toLowerCase()];
  let searchEn = mapped ? mapped.fda : trimmed;

  if (!mapped) {
    try {
      const ai = getGeminiClient();
      const res = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: `Chuyển tên thuốc "${trimmed}" thành 1 tên hoạt chất chuẩn USAN/INN tiếng Anh duy nhất để tra cứu OpenFDA/RxNorm (ví dụ: Paracetamol -> Acetaminophen, Panadol -> Acetaminophen, Plavix -> Clopidogrel). Chỉ trả về đúng 1 tên hoạt chất tiếng Anh, không giải thích.`,
        config: MODEL_NAME.startsWith("gemini-4-")
          ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
          : { temperature: 0.2 },
      });
      const candidate = (res.text ?? "").trim().replace(/["'.\n]/g, "");
      if (candidate && candidate.length < 60) {
        searchEn = candidate;
      }
    } catch {
      // Fallback to raw query if normalization fails
    }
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
