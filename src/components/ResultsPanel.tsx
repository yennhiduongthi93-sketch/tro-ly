import { useState } from "react";
import {
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Info,
  RefreshCw,
  ShieldAlert,
} from "lucide-react";
import type {
  InteractionAnalysisResult,
  InteractionSeverity,
} from "../types/clinical";
import { MEDICAL_DISCLAIMER_TEXT } from "../data/clinicalPresets";

interface ResultsPanelProps {
  loading: boolean;
  error: string | null;
  result: InteractionAnalysisResult | null;
  onRetry: () => void;
  onLoadSampleCase: () => void;
  onOpenDatabase: () => void;
}

type SeverityFilter = "ALL" | InteractionSeverity;

function getSeverityMeta(severity: InteractionSeverity) {
  switch (severity) {
    case "Nghiêm trọng":
      return {
        icon: AlertOctagon,
        badgeClass: "text-rose-700 bg-rose-50 border-rose-200",
        countClass: "text-rose-700",
      };
    case "Trung bình":
      return {
        icon: AlertTriangle,
        badgeClass: "text-amber-700 bg-amber-50 border-amber-200",
        countClass: "text-amber-700",
      };
    case "Nhẹ":
      return {
        icon: Info,
        badgeClass: "text-teal-700 bg-teal-50 border-teal-200",
        countClass: "text-teal-700",
      };
  }
}

export function ResultsPanel({
  loading,
  error,
  result,
  onRetry,
  onLoadSampleCase,
  onOpenDatabase,
}: ResultsPanelProps) {
  const [filter, setFilter] = useState<SeverityFilter>("ALL");
  const [expandedDrugIndex, setExpandedDrugIndex] = useState<number | null>(null);

  if (loading) {
    return (
      <div className="space-y-6" aria-live="polite" aria-busy="true">
        <div className="border border-slate-200 bg-white rounded-xl p-6">
          <p className="text-sm font-semibold text-slate-900">
            Dược sĩ lâm sàng AI đang kiểm tra tương tác thuốc...
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Đang chuẩn hóa hoạt chất qua NIH RxNorm, truy xuất nhãn thuốc OpenFDA SPL và
            phân tích cơ chế dược động học / dược lực học.
          </p>
          <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-4">
            {[0, 1, 2, 3].map((idx) => (
              <div key={idx} className="border border-slate-100 bg-slate-50 rounded-lg p-4">
                <div className="h-3 w-20 bg-slate-200 rounded animate-pulse" />
                <div className="mt-3 h-7 w-12 bg-slate-200 rounded animate-pulse" />
              </div>
            ))}
          </div>
        </div>

        <div className="border border-slate-200 bg-white rounded-xl divide-y divide-slate-100">
          {[0, 1, 2].map((idx) => (
            <div key={idx} className="p-6 space-y-3">
              <div className="flex items-center justify-between gap-4">
                <div className="h-5 w-64 bg-slate-200 rounded animate-pulse" />
                <div className="h-6 w-24 bg-slate-200 rounded animate-pulse" />
              </div>
              <div className="h-4 w-full bg-slate-100 rounded animate-pulse" />
              <div className="h-4 w-5/6 bg-slate-100 rounded animate-pulse" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="border border-rose-200 bg-white rounded-xl p-6 sm:p-8 space-y-4">
        <div className="flex items-start gap-3">
          <AlertOctagon className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900">
              Không thể hoàn tất phân tích đơn thuốc
            </h2>
            <p className="mt-1 text-sm text-slate-700 leading-relaxed">{error}</p>
          </div>
        </div>
        <div>
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#0F4C81] hover:bg-[#0B3B66] rounded-lg transition-colors cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Thử phân tích lại</span>
          </button>
        </div>
      </div>
    );
  }

  if (!result) {
    return (
      <div className="space-y-6">
        <div className="border border-slate-200 bg-white rounded-xl p-6 sm:p-8">
          <h2 className="font-display text-xl font-bold text-slate-900">
            Bảng thẩm định tương tác thuốc lâm sàng
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600 max-w-2xl">
            Nhập danh sách các thuốc bệnh nhân đang sử dụng ở cột bên trái (hoặc chọn một
            ca lâm sàng mẫu) rồi nhấn <strong className="font-semibold text-slate-900">Phân tích</strong>.
            Hệ thống sẽ đối chiếu hoạt chất với cơ sở dữ liệu dược lý và giải thích cơ chế
            tương tác chi tiết.
          </p>

          <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-6 pt-6 border-t border-slate-200">
            <div>
              <p className="font-mono text-xs font-semibold text-[#0F4C81]">01. Chuẩn hóa</p>
              <h3 className="mt-1 font-display text-sm font-semibold text-slate-900">
                Ánh xạ NIH RxNorm
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Quy đổi biệt dược hoặc tên tiếng Việt về hoạt chất chuẩn quốc tế (INN/USAN)
                và mã định danh RxCUI.
              </p>
            </div>
            <div>
              <p className="font-mono text-xs font-semibold text-[#0F4C81]">02. Đối chiếu</p>
              <h3 className="mt-1 font-display text-sm font-semibold text-slate-900">
                Chuyên luận OpenFDA SPL
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Truy xuất trực tiếp mục tương tác thuốc, cảnh báo đóng khung và dược lý lâm
                sàng từ nhãn thuốc FDA.
              </p>
            </div>
            <div>
              <p className="font-mono text-xs font-semibold text-[#0F4C81]">03. Cảnh báo</p>
              <h3 className="mt-1 font-display text-sm font-semibold text-slate-900">
                Phân loại &amp; Cơ chế
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Phân tầng mức độ Nhẹ, Trung bình, Nghiêm trọng kèm cơ chế CYP450 / dược lực
                học và chỉ số theo dõi.
              </p>
            </div>
          </div>

          <div className="mt-6 pt-5 border-t border-slate-100 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onLoadSampleCase}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#0F4C81] hover:bg-[#0B3B66] rounded-lg transition-colors cursor-pointer"
            >
              Chạy thử ca lâm sàng Tim mạch
            </button>
            <button
              type="button"
              onClick={onOpenDatabase}
              className="px-4 py-2 text-xs font-semibold text-slate-700 border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
            >
              Tra cứu chuyên luận từng thuốc
            </button>
          </div>
        </div>

        <div className="border border-slate-200 bg-white rounded-xl divide-y divide-slate-200">
          <div className="px-6 py-4">
            <h3 className="font-display text-sm font-semibold text-slate-900">
              Thang phân loại mức độ tương tác áp dụng
            </h3>
          </div>
          <div className="p-6 grid grid-cols-1 md:grid-cols-3 gap-5 text-xs">
            <div className="space-y-1.5">
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 font-semibold border rounded-md text-rose-700 bg-rose-50 border-rose-200">
                <AlertOctagon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Nghiêm trọng</span>
              </span>
              <p className="leading-relaxed text-slate-600">
                Chống chỉ định hoặc nguy cơ biến cố nặng; cần tránh phối hợp hoặc đổi thuốc
                thay thế.
              </p>
            </div>
            <div className="space-y-1.5">
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 font-semibold border rounded-md text-amber-700 bg-amber-50 border-amber-200">
                <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Trung bình</span>
              </span>
              <p className="leading-relaxed text-slate-600">
                Có ý nghĩa lâm sàng; cần theo dõi cận lâm sàng, chỉnh liều hoặc giãn cách
                thời điểm uống.
              </p>
            </div>
            <div className="space-y-1.5">
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 font-semibold border rounded-md text-teal-700 bg-teal-50 border-teal-200">
                <Info className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Nhẹ</span>
              </span>
              <p className="leading-relaxed text-slate-600">
                Nguy cơ lâm sàng thấp; thường không cần đổi phác đồ, lưu ý theo dõi triệu
                chứng thông thường.
              </p>
            </div>
          </div>
        </div>

        <div className="border border-amber-200 bg-amber-50/60 rounded-xl p-5 flex items-start gap-3">
          <ShieldAlert className="h-5 w-5 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
          <p className="text-xs leading-relaxed text-slate-700">{MEDICAL_DISCLAIMER_TEXT}</p>
        </div>
      </div>
    );
  }

  const severeCount = result.interactions.filter(
    (item) => item.severity === "Nghiêm trọng"
  ).length;
  const moderateCount = result.interactions.filter(
    (item) => item.severity === "Trung bình"
  ).length;
  const mildCount = result.interactions.filter((item) => item.severity === "Nhẹ").length;

  const filteredInteractions =
    filter === "ALL"
      ? result.interactions
      : result.interactions.filter((item) => item.severity === filter);

  return (
    <div className="space-y-6">
      {/* 1. 4-Column Tabular Summary Row */}
      <div className="border border-slate-200 bg-white rounded-xl grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
        <div className="p-5">
          <p className="text-xs text-slate-500">Hoạt chất phân tích</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-slate-900">
            {result.normalizedDrugs.length}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs text-slate-500">Nghiêm trọng</p>
          <p
            className={`mt-1.5 font-mono text-2xl font-semibold tabular-nums ${
              severeCount > 0 ? "text-rose-700" : "text-slate-900"
            }`}
          >
            {severeCount}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs text-slate-500">Trung bình</p>
          <p
            className={`mt-1.5 font-mono text-2xl font-semibold tabular-nums ${
              moderateCount > 0 ? "text-amber-700" : "text-slate-900"
            }`}
          >
            {moderateCount}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs text-slate-500">Nhẹ</p>
          <p
            className={`mt-1.5 font-mono text-2xl font-semibold tabular-nums ${
              mildCount > 0 ? "text-teal-700" : "text-slate-900"
            }`}
          >
            {mildCount}
          </p>
        </div>
      </div>

      {/* 2. Pharmacist Clinical Synthesis */}
      <div className="border border-slate-200 bg-white rounded-xl divide-y divide-slate-200">
        <div className="p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-base font-bold text-slate-900">
              Nhận định của Dược sĩ Lâm sàng
            </h2>
            <span className="text-xs text-slate-500">
              Nguồn đối chiếu: {result.databasesUsed.join(" · ")}
            </span>
          </div>
          <p className="mt-2.5 text-sm leading-relaxed text-slate-700">
            {result.overallClinicalSummary}
          </p>
        </div>
        <div className="px-6 py-4 bg-slate-50/70">
          <p className="text-xs font-semibold text-[#0F4C81]">
            Điểm nhấn thực hành cho sinh viên Dược
          </p>
          <p className="mt-1 text-sm leading-relaxed text-slate-700">
            {result.teachingPointForStudent}
          </p>
        </div>
      </div>

      {/* 3. Detected Drug Interactions List with Interactive Severity Filter */}
      <div className="border border-slate-200 bg-white rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900">
              Kết quả kiểm tra tương tác thuốc tiềm ẩn
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Phát hiện <span className="font-mono tabular-nums">{result.interactions.length}</span>{" "}
              cặp tương tác cần lưu ý
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Lọc theo mức độ nghiêm trọng"
            className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start sm:self-auto overflow-x-auto max-w-full"
          >
            {(
              [
                { id: "ALL", label: `Tất cả (${result.interactions.length})` },
                { id: "Nghiêm trọng", label: `Nghiêm trọng (${severeCount})` },
                { id: "Trung bình", label: `Trung bình (${moderateCount})` },
                { id: "Nhẹ", label: `Nhẹ (${mildCount})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={filter === tab.id}
                onClick={() => setFilter(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  filter === tab.id
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {result.interactions.length === 0 ? (
          <div className="p-8 text-center space-y-2">
            <CheckCircle2
              className="h-8 w-8 text-teal-600 mx-auto"
              aria-hidden="true"
            />
            <h3 className="font-display text-sm font-semibold text-slate-900">
              Không phát hiện cặp tương tác thuốc đáng kể
            </h3>
            <p className="text-xs text-slate-600 max-w-md mx-auto leading-relaxed">
              Các thuốc trong danh sách hiện không ghi nhận tương tác dược động học hoặc
              dược lực học rõ rệt. Vẫn cần đối chiếu liều dùng theo chức năng gan thận và
              tiền sử dị ứng của người bệnh.
            </p>
          </div>
        ) : filteredInteractions.length === 0 ? (
          <div className="p-6 text-sm text-slate-600">
            Không có cặp tương tác nào thuộc mức độ{" "}
            <strong className="font-semibold text-slate-900">{filter}</strong> trong đơn
            thuốc này.
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {filteredInteractions.map((item) => {
              const meta = getSeverityMeta(item.severity);
              const Icon = meta.icon;

              return (
                <article key={item.id} className="p-6 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
                    <div>
                      <h3 className="font-display text-base font-bold text-slate-900">
                        {item.drugA} <span className="text-slate-400 font-normal">↔</span>{" "}
                        {item.drugB}
                      </h3>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span>{item.mechanismType}</span>
                        <span aria-hidden="true">·</span>
                        <span>Nguồn: {item.evidenceSource}</span>
                      </div>
                    </div>

                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold border rounded-md self-start whitespace-nowrap shrink-0 ${meta.badgeClass}`}
                    >
                      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{item.severity}</span>
                    </span>
                  </div>

                  <div className="bg-slate-50 border border-slate-200/80 rounded-lg p-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Cơ chế tương tác
                    </p>
                    <p className="mt-1 text-sm leading-relaxed text-slate-800">
                      {item.mechanismSummary}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-sm">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                        Hậu quả lâm sàng tiềm ẩn
                      </p>
                      <p className="mt-1 leading-relaxed text-slate-700">
                        {item.clinicalConsequence}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                        Hướng xử trí đề xuất
                      </p>
                      <p className="mt-1 leading-relaxed text-slate-700">
                        {item.managementRecommendation}
                      </p>
                    </div>
                  </div>

                  {item.monitoringParameters.length > 0 && (
                    <div className="pt-1 text-xs text-slate-600">
                      <span className="font-semibold text-slate-700">
                        Thông số cần theo dõi:
                      </span>{" "}
                      {item.monitoringParameters.join(" · ")}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* 4. Normalized Drugs & Live OpenFDA / RxNorm Reference Table */}
      <div className="border border-slate-200 bg-white rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h2 className="font-display text-base font-bold text-slate-900">
            Chuẩn hóa hoạt chất &amp; Dữ liệu nhãn thuốc gốc
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Đối chiếu trực tiếp từ NIH RxNorm (RxCUI) và OpenFDA Structured Product Labeling
          </p>
        </div>

        <div className="divide-y divide-slate-200">
          {result.normalizedDrugs.map((drug, idx) => {
            const isExpanded = expandedDrugIndex === idx;
            const hasFdaDetails = Boolean(
              drug.fdaInteractionsExcerpt || drug.fdaBoxedWarningExcerpt
            );

            return (
              <div key={`${drug.inputName}-${idx}`} className="p-5 sm:px-6">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-display text-sm font-bold text-slate-900">
                        {drug.genericNameVi}
                      </span>
                      <span className="text-xs text-slate-500">
                        ({drug.genericNameEn})
                      </span>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span>Nhập vào: {drug.inputName}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums text-slate-700">
                        RxCUI: {drug.rxcui}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{drug.pharmacologicalClass}</span>
                    </div>
                    <p className="mt-1 text-xs text-slate-600">
                      Chỉ định chính: {drug.primaryIndication}
                    </p>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    {drug.fdaSetId && (
                      <a
                        href={`https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=${encodeURIComponent(
                          drug.fdaSetId
                        )}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 border border-slate-200 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap"
                      >
                        <span>DailyMed</span>
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    )}
                    {hasFdaDetails && (
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedDrugIndex(isExpanded ? null : idx)
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#0F4C81] border border-slate-200 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <span>{isExpanded ? "Thu gọn nhãn FDA" : "Xem nhãn OpenFDA"}</span>
                        {isExpanded ? (
                          <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                      </button>
                    )}
                  </div>
                </div>

                {isExpanded && hasFdaDetails && (
                  <div className="mt-4 pt-4 border-t border-slate-100 space-y-3 text-xs leading-relaxed text-slate-700">
                    {drug.fdaBoxedWarningExcerpt && (
                      <div className="p-3 rounded-lg bg-rose-50/70 border border-rose-200">
                        <p className="font-semibold text-rose-800 uppercase">
                          FDA Boxed Warning
                        </p>
                        <p className="mt-1 text-slate-800">{drug.fdaBoxedWarningExcerpt}</p>
                      </div>
                    )}
                    {drug.fdaInteractionsExcerpt && (
                      <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                        <p className="font-semibold text-slate-600 uppercase">
                          Trích đoạn OpenFDA Drug Interactions (SPL)
                        </p>
                        <p className="mt-1">{drug.fdaInteractionsExcerpt}</p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* 5. Mandatory Medical Disclaimer at the end of every result */}
      <footer className="border border-amber-200 bg-amber-50/70 rounded-xl p-5 sm:p-6 flex items-start gap-3.5">
        <ShieldAlert
          className="h-5 w-5 text-amber-700 shrink-0 mt-0.5"
          aria-hidden="true"
        />
        <div className="space-y-1">
          <h3 className="font-display text-sm font-bold text-slate-900">
            Cảnh báo miễn trừ trách nhiệm y khoa
          </h3>
          <p className="text-xs sm:text-sm leading-relaxed text-slate-700">
            {result.disclaimer || MEDICAL_DISCLAIMER_TEXT}
          </p>
        </div>
      </footer>
    </div>
  );
}
