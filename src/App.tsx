import { useMemo, useState, type FormEvent } from "react";
import { ChevronDown, ChevronUp, Plus, Stethoscope, Trash2 } from "lucide-react";
import { TopBar, type ActiveView } from "./components/TopBar";
import { ResultsPanel } from "./components/ResultsPanel";
import { DatabaseLookupView } from "./components/DatabaseLookupView";
import { SeverityGuideView } from "./components/SeverityGuideView";
import { CLINICAL_CASE_PRESETS } from "./data/clinicalPresets";
import type {
  ClinicalCasePreset,
  ClinicalContextInput,
  InteractionAnalysisResult,
} from "./types/clinical";

export default function App() {
  const [activeView, setActiveView] = useState<ActiveView>("analyzer");
  const [medicationsText, setMedicationsText] = useState("");
  const [quickAddInput, setQuickAddInput] = useState("");
  const [showContext, setShowContext] = useState(false);
  const [context, setContext] = useState<ClinicalContextInput>({
    age: "",
    egfr: "",
    notes: "",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<InteractionAnalysisResult | null>(null);

  const estimatedDrugCount = useMemo(() => {
    return medicationsText
      .split(/[\n,;]+/)
      .map((s) => s.trim())
      .filter(Boolean).length;
  }, [medicationsText]);

  async function runAnalysis(
    overrideText?: string,
    overrideContext?: ClinicalContextInput
  ) {
    const textToAnalyze = (overrideText ?? medicationsText).trim();
    const ctxToUse = overrideContext ?? context;

    if (!textToAnalyze) {
      setError("Vui lòng nhập ít nhất một hoặc nhiều thuốc để tiến hành phân tích.");
      return;
    }

    setActiveView("analyzer");
    setLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/interactions/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          medications: textToAnalyze,
          context: ctxToUse,
        }),
      });

      const data = (await response.json()) as InteractionAnalysisResult & {
        error?: string;
      };

      if (!response.ok) {
        throw new Error(
          data.error || "Hệ thống không thể hoàn tất phân tích. Vui lòng thử lại."
        );
      }

      setResult(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Lỗi kết nối máy chủ phân tích tương tác thuốc."
      );
    } finally {
      setLoading(false);
    }
  }

  function handleFormSubmit(e: FormEvent) {
    e.preventDefault();
    void runAnalysis();
  }

  function handleQuickAddDrug() {
    const clean = quickAddInput.trim();
    if (!clean) return;
    setMedicationsText((prev) => {
      const base = prev.trim();
      return base ? `${base}\n${clean}` : clean;
    });
    setQuickAddInput("");
  }

  function handleAddFromDatabase(drugName: string) {
    setMedicationsText((prev) => {
      const base = prev.trim();
      return base ? `${base}\n${drugName}` : drugName;
    });
    setActiveView("analyzer");
  }

  function applyPreset(preset: ClinicalCasePreset, autoRun = false) {
    setMedicationsText(preset.medications);
    setContext(preset.context);
    setShowContext(true);
    setError(null);
    setActiveView("analyzer");
    if (autoRun) {
      void runAnalysis(preset.medications, preset.context);
    }
  }

  function handleClearAll() {
    setMedicationsText("");
    setQuickAddInput("");
    setContext({ age: "", egfr: "", notes: "" });
    setResult(null);
    setError(null);
    setActiveView("analyzer");
  }

  function handleTopBarPrimaryAction() {
    const hasContent = Boolean(medicationsText.trim() || result);
    if (hasContent) {
      handleClearAll();
    } else {
      applyPreset(CLINICAL_CASE_PRESETS[0], true);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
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
        hasContent={Boolean(medicationsText.trim() || result)}
        onPrimaryAction={handleTopBarPrimaryAction}
      />

      <main className="flex-1 mx-auto w-full max-w-[1400px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        {activeView === "database" && (
          <DatabaseLookupView onAddDrugToList={handleAddFromDatabase} />
        )}

        {activeView === "severity-guide" && (
          <SeverityGuideView onGoToAnalyzer={() => setActiveView("analyzer")} />
        )}

        {activeView === "analyzer" && (
          <div className="flex flex-col lg:flex-row lg:items-start gap-6 lg:gap-8">
            {/* Left Control Column */}
            <aside className="w-full lg:w-[400px] xl:w-[430px] shrink-0 border border-slate-200 bg-white rounded-xl divide-y divide-slate-200">
              <form onSubmit={handleFormSubmit} className="p-6 space-y-5">
                <div>
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-[#0F4C81]">
                    <Stethoscope className="h-4 w-4" aria-hidden="true" />
                    <span>Trợ lý Dược sĩ Lâm sàng</span>
                  </div>
                  <h1 className="mt-1.5 font-display text-xl font-bold tracking-tight text-slate-900">
                    Tra cứu &amp; Cảnh báo Tương tác Thuốc
                  </h1>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    Nhập danh sách thuốc bệnh nhân đang dùng để kiểm tra tương tác tiềm ẩn
                    và giải thích cơ chế dược lý.
                  </p>
                </div>

                {/* Quick single drug append */}
                <div>
                  <label
                    htmlFor="quick-add-drug"
                    className="block text-xs font-medium text-slate-700"
                  >
                    Thêm nhanh từng thuốc
                  </label>
                  <div className="mt-1.5 flex gap-2">
                    <input
                      id="quick-add-drug"
                      type="text"
                      value={quickAddInput}
                      onChange={(e) => setQuickAddInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleQuickAddDrug();
                        }
                      }}
                      placeholder="Ví dụ: Warfarin 5mg"
                      className="flex-1 min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0F4C81] focus:outline-none focus:ring-2 focus:ring-[#0F4C81]/20"
                    />
                    <button
                      type="button"
                      onClick={handleQuickAddDrug}
                      disabled={!quickAddInput.trim()}
                      className="inline-flex items-center gap-1 px-3 py-2 text-xs font-semibold text-slate-700 border border-slate-300 hover:bg-slate-50 disabled:opacity-40 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Thêm</span>
                    </button>
                  </div>
                </div>

                {/* Main medication list textarea */}
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="medication-list"
                      className="block text-xs font-semibold text-slate-800"
                    >
                      Danh sách các loại thuốc bệnh nhân đang dùng
                    </label>
                    {medicationsText.trim() && (
                      <button
                        type="button"
                        onClick={handleClearAll}
                        className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-rose-700 transition-colors cursor-pointer"
                      >
                        <Trash2 className="h-3 w-3" aria-hidden="true" />
                        <span>Xóa</span>
                      </button>
                    )}
                  </div>

                  <textarea
                    id="medication-list"
                    rows={6}
                    value={medicationsText}
                    onChange={(e) => setMedicationsText(e.target.value)}
                    placeholder={`Nhập mỗi thuốc một dòng hoặc cách nhau bởi dấu phẩy:\nWarfarin 5mg\nAspirin 81mg\nClopidogrel 75mg\nOmeprazole 20mg`}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-[#0F4C81] focus:outline-none focus:ring-2 focus:ring-[#0F4C81]/20"
                  />
                  <div className="mt-1.5 flex items-center justify-between text-xs text-slate-500">
                    <span>Hỗ trợ tên hoạt chất, biệt dược hoặc tiếng Việt</span>
                    <span className="font-mono tabular-nums">
                      {estimatedDrugCount} thuốc
                    </span>
                  </div>
                </div>

                {/* Optional patient clinical context */}
                <div className="border-t border-slate-100 pt-3">
                  <button
                    type="button"
                    onClick={() => setShowContext((prev) => !prev)}
                    className="w-full flex items-center justify-between py-1 text-xs font-medium text-slate-700 hover:text-slate-900 cursor-pointer"
                  >
                    <span>Thông số lâm sàng bệnh nhân (Tùy chọn)</span>
                    {showContext ? (
                      <ChevronUp className="h-4 w-4 text-slate-400" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="h-4 w-4 text-slate-400" aria-hidden="true" />
                    )}
                  </button>

                  {showContext && (
                    <div className="mt-3 space-y-3">
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label
                            htmlFor="patient-age"
                            className="block text-xs text-slate-600"
                          >
                            Tuổi
                          </label>
                          <input
                            id="patient-age"
                            type="text"
                            value={context.age ?? ""}
                            onChange={(e) =>
                              setContext((prev) => ({ ...prev, age: e.target.value }))
                            }
                            placeholder="VD: 68 tuổi"
                            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-900 focus:border-[#0F4C81] focus:outline-none"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor="patient-egfr"
                            className="block text-xs text-slate-600"
                          >
                            eGFR / CrCl
                          </label>
                          <input
                            id="patient-egfr"
                            type="text"
                            value={context.egfr ?? ""}
                            onChange={(e) =>
                              setContext((prev) => ({ ...prev, egfr: e.target.value }))
                            }
                            placeholder="VD: 45 mL/phút"
                            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-900 focus:border-[#0F4C81] focus:outline-none"
                          />
                        </div>
                      </div>
                      <div>
                        <label
                          htmlFor="patient-notes"
                          className="block text-xs text-slate-600"
                        >
                          Bệnh lý nền / Ghi chú
                        </label>
                        <input
                          id="patient-notes"
                          type="text"
                          value={context.notes ?? ""}
                          onChange={(e) =>
                            setContext((prev) => ({ ...prev, notes: e.target.value }))
                          }
                          placeholder="VD: Suy thận mạn giai đoạn 3, tiền sử xuất huyết tiêu hóa"
                          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-900 focus:border-[#0F4C81] focus:outline-none"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Primary Submit CTA */}
                <button
                  type="submit"
                  disabled={loading || !medicationsText.trim()}
                  className="w-full py-2.5 px-5 text-sm font-semibold text-white bg-[#0F4C81] hover:bg-[#0B3B66] disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F4C81]"
                >
                  {loading ? "Đang phân tích..." : "Phân tích"}
                </button>
              </form>

              {/* Curated Clinical Case Presets for Pharmacy Students */}
              <div className="p-6 space-y-3">
                <div>
                  <h2 className="font-display text-sm font-semibold text-slate-900">
                    Ca lâm sàng mẫu cho sinh viên Dược
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Chọn nhanh một phác đồ điển hình để nạp vào ô nhập liệu
                  </p>
                </div>

                <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg overflow-hidden">
                  {CLINICAL_CASE_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => applyPreset(preset, false)}
                      className="w-full text-left px-3.5 py-3 bg-white hover:bg-slate-50 transition-colors cursor-pointer block"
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
            </aside>

            {/* Main Clinical Results Viewport */}
            <section className="flex-1 min-w-0">
              <ResultsPanel
                loading={loading}
                error={error}
                result={result}
                onRetry={() => void runAnalysis()}
                onLoadSampleCase={() =>
                  applyPreset(CLINICAL_CASE_PRESETS[0], true)
                }
                onOpenDatabase={() => setActiveView("database")}
              />
            </section>
          </div>
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto max-w-[1400px] px-4 py-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-slate-500">
          <span>
            DượcLâmSàng · Hỗ trợ học tập thực hành Dược lâm sàng
          </span>
          <span>
            Tích hợp dữ liệu chuẩn hóa NIH RxNorm &amp; OpenFDA Drug Labeling
          </span>
        </div>
      </footer>
    </div>
  );
}
