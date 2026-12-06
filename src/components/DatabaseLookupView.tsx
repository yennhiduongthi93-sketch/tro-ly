import { useState, type FormEvent } from "react";
import { Search, Plus, BookOpen, AlertOctagon, ExternalLink } from "lucide-react";
import type { DrugSearchHit } from "../types/clinical";
import { MEDICAL_DISCLAIMER_TEXT } from "../data/clinicalPresets";

interface DatabaseLookupViewProps {
  onAddDrugToList: (drugName: string) => void;
}

const SUGGESTED_QUERIES = [
  "Warfarin",
  "Clopidogrel",
  "Atorvastatin",
  "Clarithromycin",
  "Metformin",
  "Amiodarone",
];

export function DatabaseLookupView({ onAddDrugToList }: DatabaseLookupViewProps) {
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<DrugSearchHit | null>(null);

  async function runSearch(term: string) {
    const clean = term.trim();
    if (!clean) return;
    setQuery(clean);
    setLoading(true);
    setError(null);

    try {
      const res = await fetch(`/api/drugs/lookup?q=${encodeURIComponent(clean)}`);
      const data = (await res.json()) as DrugSearchHit & { error?: string };
      if (!res.ok) {
        throw new Error(data.error || "Không thể truy vấn dữ liệu dược lý.");
      }
      setResult(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Lỗi kết nối cơ sở dữ liệu dược lý."
      );
      setResult(null);
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    void runSearch(query);
  }

  return (
    <section className="mx-auto max-w-[1040px] space-y-6">
      <div className="border border-slate-200 bg-white rounded-xl p-6 sm:p-8">
        <div className="max-w-2xl">
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            Tra cứu chuyên luận NIH RxNorm &amp; OpenFDA
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Kiểm tra mã chuẩn hóa hoạt chất quốc tế (RxCUI), phân nhóm dược lý ATC/EPC và
            nội dung chuyên luận tương tác thuốc gốc từ nhãn thuốc được FDA phê duyệt
            (Structured Product Labeling).
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Nhập tên hoạt chất hoặc biệt dược (ví dụ: Warfarin, Plavix, Omeprazol)..."
              className="w-full rounded-lg border border-slate-300 bg-white pl-10 pr-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0F4C81] focus:outline-none focus:ring-2 focus:ring-[#0F4C81]/20"
            />
          </div>
          <button
            type="submit"
            disabled={loading || !query.trim()}
            className="px-5 py-2.5 text-sm font-semibold text-white bg-[#0F4C81] hover:bg-[#0B3B66] disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {loading ? "Đang truy vấn..." : "Tra cứu dữ liệu"}
          </button>
        </form>

        <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-slate-500">
          <span>Gợi ý tra cứu nhanh:</span>
          {SUGGESTED_QUERIES.map((drug) => (
            <button
              key={drug}
              type="button"
              onClick={() => void runSearch(drug)}
              className="font-medium text-[#0F4C81] hover:underline cursor-pointer"
            >
              {drug}
            </button>
          ))}
        </div>
      </div>

      {loading && (
        <div className="border border-slate-200 bg-white rounded-xl p-6 space-y-4">
          <div className="h-6 w-56 bg-slate-100 rounded animate-pulse" />
          <div className="h-4 w-80 bg-slate-100 rounded animate-pulse" />
          <div className="h-28 w-full bg-slate-100 rounded animate-pulse" />
        </div>
      )}

      {error && (
        <div className="border border-rose-200 bg-rose-50 rounded-xl p-5 text-sm text-rose-800">
          {error}
        </div>
      )}

      {!loading && result && (
        <div className="border border-slate-200 bg-white rounded-xl divide-y divide-slate-200">
          <div className="p-6 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <span>Tên chuẩn hóa quốc tế</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums text-slate-700">
                  RxCUI: {result.rxcui ?? "Chưa ánh xạ"}
                </span>
                {result.fdaMatched && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-teal-700 font-medium">Khớp nhãn OpenFDA SPL</span>
                  </>
                )}
              </div>
              <h2 className="mt-1 font-display text-xl font-bold text-slate-900">
                {result.genericName}
              </h2>
              {result.rxClass.length > 0 && (
                <p className="mt-1 text-sm text-slate-600">
                  Phân nhóm dược lý: {result.rxClass.join(" / ")}
                </p>
              )}
              {result.brandNames.length > 0 && (
                <p className="mt-1 text-xs text-slate-500">
                  Biệt dược tham chiếu: {result.brandNames.join(", ")}
                </p>
              )}
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              {result.fdaSetId && (
                <a
                  href={`https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=${encodeURIComponent(
                    result.fdaSetId
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
                >
                  <span>DailyMed NIH</span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              )}
              <button
                type="button"
                onClick={() => onAddDrugToList(result.genericName)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0F4C81] hover:bg-[#0B3B66] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Thêm vào đơn kiểm tra</span>
              </button>
            </div>
          </div>

          {result.boxedWarningExcerpt && (
            <div className="p-6 bg-rose-50/50">
              <div className="flex items-center gap-2 text-xs font-semibold text-rose-800 uppercase tracking-wide">
                <AlertOctagon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Cảnh báo đóng khung FDA (Boxed Warning)</span>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-slate-800">
                {result.boxedWarningExcerpt}
              </p>
            </div>
          )}

          <div className="p-6 space-y-5">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <BookOpen className="h-4 w-4 text-slate-400" aria-hidden="true" />
                <span>Trích xuất mục Tương tác thuốc (OpenFDA Drug Interactions)</span>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-slate-700">
                {result.interactionsExcerpt ??
                  "Không tìm thấy đoạn văn bản tương tác trực tiếp trong bản ghi OpenFDA cho từ khóa này. Bạn vẫn có thể thêm thuốc vào danh sách để AI Dược sĩ lâm sàng phân tích cơ chế."}
              </p>
            </div>

            {result.pharmacologyExcerpt && (
              <div className="pt-5 border-t border-slate-100">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Dược lý lâm sàng (Clinical Pharmacology)
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-700">
                  {result.pharmacologyExcerpt}
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      <div className="border border-amber-200 bg-amber-50/60 rounded-xl p-5 text-xs leading-relaxed text-slate-700">
        {MEDICAL_DISCLAIMER_TEXT}
      </div>
    </section>
  );
}
