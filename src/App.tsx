import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import {
  AlertOctagon,
  AlertTriangle,
  ExternalLink,
  Info,
  Loader2,
  RefreshCw,
  Send,
  ShieldAlert,
  Stethoscope,
} from "lucide-react";
import { TopBar, type ActiveView } from "./components/TopBar";
import { DatabaseLookupView } from "./components/DatabaseLookupView";
import { SeverityGuideView } from "./components/SeverityGuideView";
import { MarkdownReport } from "./components/MarkdownReport";
import {
  CLINICAL_CASE_PRESETS,
  MEDICAL_DISCLAIMER_TEXT,
} from "./data/clinicalPresets";
import type {
  ChatMessage,
  ChatTurnResponse,
  ClinicalCasePreset,
} from "./types/clinical";

const QUICK_PROMPTS = [
  "Kiểm tra tương tác Warfarin + Aspirin",
  "Nên uống các thuốc này cách nhau bao lâu?",
  "Có thực phẩm nào cần kiêng không?",
];

function createSessionId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `sess-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function formatTime(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString("vi-VN", {
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

export default function App() {
  const [activeView, setActiveView] = useState<ActiveView>("chat");
  const [sessionId, setSessionId] = useState<string>(() => createSessionId());
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [failedPrompt, setFailedPrompt] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  async function sendMessage(rawText?: string, isRetry = false) {
    const content = (rawText ?? inputText).trim();
    if (!content || loading) return;

    const historyForServer = (isRetry ? messages.slice(0, -1) : messages).map((m) => ({
      role: m.role,
      content: m.content,
    }));

    setActiveView("chat");
    if (!isRetry) {
      const userMsg: ChatMessage = {
        id: `user-${Date.now()}`,
        role: "user",
        content,
        timestamp: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, userMsg]);
      if (!rawText) {
        setInputText("");
      }
    }
    setLoading(true);
    setError(null);
    setFailedPrompt(null);

    try {
      const response = await fetch("/api/chat/message", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId,
          message: content,
          history: historyForServer,
        }),
      });

      const data = (await response.json()) as ChatTurnResponse & {
        error?: string;
      };

      if (!response.ok) {
        throw new Error(
          data.error || "Không thể nhận phản hồi từ Dược sĩ AI. Vui lòng thử lại."
        );
      }

      const aiMsg: ChatMessage = {
        id: `ai-${Date.now()}`,
        role: "assistant",
        content: data.reply,
        timestamp: new Date().toISOString(),
        verifiedDrugs: data.verifiedDrugs,
        databasesUsed: data.databasesUsed,
      };

      setMessages((prev) => [...prev, aiMsg]);
    } catch (err) {
      setFailedPrompt(content);
      setError(
        err instanceof Error
          ? err.message
          : "Lỗi kết nối máy chủ hội thoại Dược sĩ AI."
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleNewConversation() {
    const oldSessionId = sessionId;
    const nextSessionId = createSessionId();

    setSessionId(nextSessionId);
    setMessages([]);
    setInputText("");
    setError(null);
    setLoading(false);
    setActiveView("chat");

    try {
      await fetch("/api/chat/reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId: oldSessionId }),
      });
    } catch {
      // Best-effort server cleanup
    }
  }

  function handleFormSubmit(e: FormEvent) {
    e.preventDefault();
    void sendMessage();
  }

  function handleKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void sendMessage();
    }
  }

  function handlePresetClick(preset: ClinicalCasePreset) {
    const formattedDrugs = preset.medications.replace(/\n+/g, ", ");
    const contextInfo = [preset.context.age, preset.context.egfr, preset.context.notes]
      .filter(Boolean)
      .join(" · ");
    const prompt = contextInfo
      ? `Phân tích tương tác thuốc cho bệnh nhân (${contextInfo}) đang dùng: ${formattedDrugs}`
      : `Phân tích tương tác thuốc cho đơn thuốc: ${formattedDrugs}`;

    void sendMessage(prompt);
  }

  function handleAddFromDatabase(drugName: string) {
    setInputText((prev) => {
      const base = prev.trim();
      return base ? `${base}, ${drugName}` : `Kiểm tra tương tác thuốc của ${drugName} với `;
    });
    setActiveView("chat");
    setTimeout(() => textareaRef.current?.focus(), 50);
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Student identification header at the very top of the page */}
      <div className="border-b border-slate-200 bg-slate-100/80">
        <div className="mx-auto flex max-w-[1400px] flex-wrap items-center gap-x-6 gap-y-1 px-4 py-2 text-xs text-slate-700 sm:px-6 lg:px-8">
          <span>
            Họ và tên:{" "}
            <strong className="font-semibold text-slate-900">
              Dương Thị Yến Nhi
            </strong>
          </span>
          <span className="font-mono tabular-nums">
            MSV: <strong className="font-semibold text-slate-900">26250007</strong>
          </span>
        </div>
      </div>

      <TopBar
        activeView={activeView}
        onSelectView={setActiveView}
        onNewConversation={() => void handleNewConversation()}
      />

      <main className="flex-1 mx-auto w-full max-w-[1400px] px-4 py-5 sm:px-6 lg:px-8">
        {activeView === "database" && (
          <DatabaseLookupView onAddDrugToList={handleAddFromDatabase} />
        )}

        {activeView === "severity-guide" && (
          <SeverityGuideView onGoToAnalyzer={() => setActiveView("chat")} />
        )}

        {activeView === "chat" && (
          <div className="flex flex-col lg:flex-row lg:items-stretch gap-6">
            {/* Left Clinical Reference Rail (Desktop) */}
            <aside className="hidden lg:flex lg:flex-col lg:w-[310px] shrink-0 border border-slate-200 bg-white rounded-xl divide-y divide-slate-200">
              <div className="p-5 space-y-1.5">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-[#0F4C81]">
                  <Stethoscope className="h-4 w-4" aria-hidden="true" />
                  <span>Dược sĩ Lâm sàng AI</span>
                </div>
                <h1 className="font-display text-lg font-bold tracking-tight text-slate-900">
                  Hội thoại Tương tác Thuốc
                </h1>
                <p className="text-xs leading-relaxed text-slate-600">
                  Trợ lý ghi nhớ ngữ cảnh trong suốt phiên trò chuyện để bạn hỏi tiếp về
                  thời điểm uống thuốc, thực phẩm cần kiêng hoặc hướng xử trí.
                </p>
              </div>

              <div className="p-5 space-y-3 flex-1 overflow-y-auto">
                <div>
                  <h2 className="font-display text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Ca lâm sàng khởi đầu nhanh
                  </h2>
                </div>

                <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg overflow-hidden">
                  {CLINICAL_CASE_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      disabled={loading}
                      onClick={() => handlePresetClick(preset)}
                      className="w-full text-left px-3.5 py-2.5 bg-white hover:bg-slate-50 disabled:opacity-50 transition-colors cursor-pointer block"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-slate-900">
                          {preset.title}
                        </span>
                        <span className="text-[11px] text-slate-500 shrink-0">
                          {preset.specialty}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-600 line-clamp-2">
                        {preset.learningFocus}
                      </p>
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-5 space-y-2.5 text-xs">
                <p className="font-semibold text-slate-700">Phân tầng mức độ</p>
                <div className="space-y-1.5 text-slate-600">
                  <div className="flex items-center gap-2">
                    <AlertOctagon className="h-3.5 w-3.5 text-rose-700 shrink-0" aria-hidden="true" />
                    <span>
                      <strong className="text-rose-700">Nghiêm trọng:</strong> Tránh phối hợp
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="h-3.5 w-3.5 text-amber-700 shrink-0" aria-hidden="true" />
                    <span>
                      <strong className="text-amber-700">Trung bình:</strong> Theo dõi / Chỉnh liều
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Info className="h-3.5 w-3.5 text-teal-700 shrink-0" aria-hidden="true" />
                    <span>
                      <strong className="text-teal-700">Nhẹ:</strong> Lưu ý triệu chứng
                    </span>
                  </div>
                </div>
              </div>
            </aside>

            {/* Main Multi-turn Chat Container */}
            <section
              aria-label="Khung hội thoại Dược sĩ AI"
              className="flex-1 min-w-0 flex flex-col border border-slate-200 bg-white rounded-xl overflow-hidden min-h-[580px] lg:h-[calc(100vh-148px)]"
            >
              {/* Chat Header */}
              <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-4 bg-white">
                <div className="min-w-0">
                  <h2 className="font-display text-sm sm:text-base font-bold text-slate-900 truncate">
                    Tư vấn &amp; Phân tích Tương tác Thuốc Đa lượt
                  </h2>
                  <p className="text-xs text-slate-500 truncate">
                    Tích hợp dữ liệu NIH RxNorm &amp; OpenFDA · Lưu ngữ cảnh phiên hiện tại
                  </p>
                </div>
                <span className="font-mono text-xs tabular-nums text-slate-500 whitespace-nowrap shrink-0">
                  {messages.length} tin nhắn
                </span>
              </div>

              {/* Scrollable Message Bubbles Area */}
              <div className="flex-1 overflow-y-auto px-4 py-5 sm:px-6 space-y-5 bg-slate-50/50">
                {messages.length === 0 && !loading && (
                  <div className="max-w-2xl mx-auto my-4 border border-slate-200 bg-white rounded-xl p-6 space-y-5">
                    <div>
                      <h3 className="font-display text-base font-bold text-slate-900">
                        Xin chào! Tôi là Trợ lý Dược sĩ Lâm sàng AI
                      </h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                        Hãy nhập danh sách thuốc bệnh nhân đang dùng hoặc đặt câu hỏi dược
                        lâm sàng bên dưới. Bạn có thể tiếp tục hỏi sâu hơn về thời điểm
                        uống thuốc, thực phẩm cần tránh hoặc chỉ số theo dõi ngay trong cùng
                        phiên trò chuyện.
                      </p>
                    </div>

                    <div className="pt-4 border-t border-slate-100 space-y-2.5">
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                        Hoặc bắt đầu bằng một ca lâm sàng mẫu
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {CLINICAL_CASE_PRESETS.map((preset) => (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() => handlePresetClick(preset)}
                            className="text-left p-3 rounded-lg border border-slate-200 hover:border-[#0F4C81] hover:bg-slate-50 transition-colors cursor-pointer"
                          >
                            <div className="text-xs font-semibold text-slate-900">
                              {preset.title}
                            </div>
                            <div className="mt-0.5 text-[11px] text-slate-500">
                              {preset.specialty} · {preset.medications.replace(/\n+/g, ", ")}
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="border border-amber-200 bg-amber-50/60 rounded-lg p-3.5 flex items-start gap-2.5 text-xs text-slate-700">
                      <ShieldAlert
                        className="h-4 w-4 text-amber-700 shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <span>{MEDICAL_DISCLAIMER_TEXT}</span>
                    </div>
                  </div>
                )}

                {messages.map((msg) => {
                  const isUser = msg.role === "user";

                  if (isUser) {
                    return (
                      <div key={msg.id} className="flex justify-end">
                        <div className="max-w-[85%] sm:max-w-[72%] rounded-2xl rounded-br-sm bg-[#0F4C81] text-white px-4 py-3 shadow-xs">
                          <p className="text-sm leading-relaxed whitespace-pre-wrap">
                            {msg.content}
                          </p>
                          <div className="mt-1.5 text-right font-mono text-[11px] tabular-nums text-blue-100/80">
                            Bạn · {formatTime(msg.timestamp)}
                          </div>
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div key={msg.id} className="flex justify-start">
                      <div className="max-w-[94%] sm:max-w-[85%] rounded-2xl rounded-bl-sm border border-slate-200 bg-white px-5 py-4 shadow-xs space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-100">
                          <div className="flex items-center gap-2 text-xs font-semibold text-[#0F4C81]">
                            <Stethoscope className="h-4 w-4" aria-hidden="true" />
                            <span>Dược sĩ lâm sàng AI</span>
                          </div>
                          <span className="font-mono text-[11px] tabular-nums text-slate-400">
                            {formatTime(msg.timestamp)}
                          </span>
                        </div>

                        {msg.verifiedDrugs && msg.verifiedDrugs.length > 0 && (
                          <div className="text-xs text-slate-500 leading-relaxed pb-1">
                            <span className="font-medium text-slate-600">
                              Đối chiếu NIH RxNorm / OpenFDA:
                            </span>{" "}
                            {msg.verifiedDrugs.map((drug, idx) => (
                              <span key={`${drug.genericNameEn}-${idx}`}>
                                {idx > 0 && " · "}
                                <span className="text-slate-700 font-medium">
                                  {drug.name}
                                </span>
                                {drug.rxcui && (
                                  <span className="font-mono text-[11px] text-slate-500">
                                    {" "}
                                    (RxCUI {drug.rxcui})
                                  </span>
                                )}
                                {drug.fdaSetId && (
                                  <>
                                    {" "}
                                    <a
                                      href={`https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=${encodeURIComponent(
                                        drug.fdaSetId
                                      )}`}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="inline-flex items-center gap-0.5 text-[#0F4C81] hover:underline"
                                    >
                                      <span>DailyMed</span>
                                      <ExternalLink
                                        className="h-3 w-3"
                                        aria-hidden="true"
                                      />
                                    </a>
                                  </>
                                )}
                              </span>
                            ))}
                          </div>
                        )}

                        <MarkdownReport content={msg.content} />
                      </div>
                    </div>
                  );
                })}

                {loading && (
                  <div className="flex justify-start" aria-live="polite">
                    <div className="rounded-2xl rounded-bl-sm border border-slate-200 bg-white px-4 py-3 inline-flex items-center gap-2.5 text-sm text-slate-700 shadow-xs">
                      <Loader2
                        className="h-4 w-4 animate-spin text-[#0F4C81]"
                        aria-hidden="true"
                      />
                      <span>Dược sĩ AI đang trả lời...</span>
                    </div>
                  </div>
                )}

                {error && (
                  <div className="border border-rose-200 bg-rose-50 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs sm:text-sm text-rose-800">
                    <div className="flex items-start gap-2.5">
                      <AlertOctagon
                        className="h-4 w-4 text-rose-700 shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <span>{error}</span>
                    </div>
                    {failedPrompt && (
                      <button
                        type="button"
                        disabled={loading}
                        onClick={() => void sendMessage(failedPrompt, true)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#0F4C81] hover:bg-[#0B3B66] rounded-lg transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto cursor-pointer"
                      >
                        <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Thử gửi lại</span>
                      </button>
                    )}
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>

              {/* Bottom Dock: 3 Quick Prompts + Message Input */}
              <div className="border-t border-slate-200 bg-white p-3.5 sm:px-5 sm:py-4 space-y-3">
                {/* 3 Quick Prompts right above the input */}
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-medium text-slate-500 mr-1">
                    Gợi ý nhanh:
                  </span>
                  {QUICK_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      disabled={loading}
                      onClick={() => void sendMessage(prompt)}
                      className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200/80 hover:text-slate-900 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>

                {/* Chat Input Form (Enter to send) */}
                <form onSubmit={handleFormSubmit} className="flex items-end gap-2.5">
                  <textarea
                    ref={textareaRef}
                    rows={2}
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                    onKeyDown={handleKeyDown}
                    disabled={loading}
                    placeholder="Nhập danh sách thuốc bệnh nhân đang dùng hoặc câu hỏi tiếp theo (nhấn Enter để gửi, Shift+Enter xuống dòng)..."
                    className="flex-1 min-w-0 resize-none rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-[#0F4C81] focus:outline-none focus:ring-2 focus:ring-[#0F4C81]/20 disabled:bg-slate-50"
                  />
                  <button
                    type="submit"
                    disabled={loading || !inputText.trim()}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-3 text-sm font-semibold text-white bg-[#0F4C81] hover:bg-[#0B3B66] disabled:opacity-50 disabled:cursor-not-allowed rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F4C81]"
                  >
                    <Send className="h-4 w-4" aria-hidden="true" />
                    <span>Gửi</span>
                  </button>
                </form>
              </div>
            </section>
          </div>
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto max-w-[1400px] px-4 py-3 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-slate-500">
          <span>DượcLâmSàng · Hỗ trợ học tập thực hành Dược lâm sàng</span>
          <span>
            Tích hợp dữ liệu chuẩn hóa NIH RxNorm &amp; OpenFDA Drug Labeling
          </span>
        </div>
      </footer>
    </div>
  );
}
