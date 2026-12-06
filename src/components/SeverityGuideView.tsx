import { AlertOctagon, AlertTriangle, Info } from "lucide-react";
import { MEDICAL_DISCLAIMER_TEXT } from "../data/clinicalPresets";

interface SeverityGuideViewProps {
  onGoToAnalyzer: () => void;
}

export function SeverityGuideView({ onGoToAnalyzer }: SeverityGuideViewProps) {
  const levels = [
    {
      level: "Nghiêm trọng",
      code: "Mức độ 1 · Chống chỉ định / Nguy cơ cao",
      icon: AlertOctagon,
      toneClass: "text-rose-700 bg-rose-50 border-rose-200",
      definition:
        "Tương tác có thể đe dọa tính mạng, gây tổn thương cơ quan nặng (xuất huyết nội tạng, xoắn đỉnh QTc, tiêu cơ vân, tổn thương thận cấp, hội chứng serotonin) hoặc làm mất hoàn toàn hiệu quả điều trị thiết yếu.",
      action:
        "Tránh phối hợp hoặc thay thế bằng thuốc cùng nhóm ít tương tác hơn. Nếu bắt buộc dùng đồng thời, cần hội chẩn bác sĩ điều trị và theo dõi nội viện sát sao.",
      example:
        "Clarithromycin + Atorvastatin liều cao (ức chế mạnh CYP3A4); Linezolid + Sertraline (hội chứng Serotonin); Warfarin + NSAID.",
    },
    {
      level: "Trung bình",
      code: "Mức độ 2 · Cần can thiệp & theo dõi",
      icon: AlertTriangle,
      toneClass: "text-amber-700 bg-amber-50 border-amber-200",
      definition:
        "Tương tác làm biến đổi đáng kể nồng độ thuốc trong huyết tương hoặc hiệp đồng tác dụng bất lợi ở mức độ lâm sàng trung bình, có thể kiểm soát được bằng biện pháp dược lâm sàng.",
      action:
        "Điều chỉnh liều, giãn cách thời điểm uống (ví dụ cách nhau ≥ 2–4 giờ đối với tương tác tạo phức chelat), hoặc theo dõi định kỳ các chỉ số cận lâm sàng (INR, K+, Creatinin, huyết áp).",
      example:
        "Omeprazole + Clopidogrel (giảm hoạt hóa qua CYP2C19, ưu tiên chuyển sang Pantoprazole); Ciprofloxacin + Sắt/Canxi (tạo phức giảm hấp thu).",
    },
    {
      level: "Nhẹ",
      code: "Mức độ 3 · Lưu ý theo dõi thông thường",
      icon: Info,
      toneClass: "text-teal-700 bg-teal-50 border-teal-200",
      definition:
        "Tương tác ít có ý nghĩa lâm sàng, thay đổi dược động học nhỏ hoặc chỉ xảy ra ở một tỷ lệ rất thấp bệnh nhân có yếu tố nguy cơ đặc biệt.",
      action:
        "Thường không cần thay đổi phác đồ hay ngừng thuốc. Dược sĩ tư vấn người bệnh nhận biết triệu chứng nhẹ và theo dõi đáp ứng điều trị thường quy.",
      example:
        "Paracetamol liều thấp ngắn ngày + Warfarin (chỉ cần lưu ý khi dùng Paracetamol ≥ 2g/ngày kéo dài nhiều ngày).",
    },
  ];

  return (
    <section className="mx-auto max-w-[1040px] space-y-6">
      <div className="border border-slate-200 bg-white rounded-xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="max-w-2xl">
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            Tiêu chuẩn phân tầng mức độ tương tác thuốc
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Hệ thống phân loại tương tác thành 3 cấp độ lâm sàng giúp sinh viên Dược nhanh
            chóng xác định mức độ ưu tiên can thiệp khi thẩm định đơn thuốc.
          </p>
        </div>
        <button
          type="button"
          onClick={onGoToAnalyzer}
          className="px-4 py-2 text-xs font-semibold text-white bg-[#0F4C81] hover:bg-[#0B3B66] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Quay lại kiểm tra đơn
        </button>
      </div>

      <div className="border border-slate-200 bg-white rounded-xl divide-y divide-slate-200">
        {levels.map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.level} className="p-6 sm:p-7 space-y-4">
              <div className="flex flex-wrap items-center gap-3">
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold border rounded-md ${item.toneClass}`}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{item.level}</span>
                </span>
                <span className="text-xs font-mono text-slate-500">{item.code}</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-sm">
                <div>
                  <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Bản chất lâm sàng
                  </h2>
                  <p className="mt-1.5 leading-relaxed text-slate-700">{item.definition}</p>
                </div>
                <div>
                  <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Hướng xử trí dược sĩ
                  </h2>
                  <p className="mt-1.5 leading-relaxed text-slate-700">{item.action}</p>
                </div>
                <div>
                  <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Ví dụ điển hình
                  </h2>
                  <p className="mt-1.5 leading-relaxed text-slate-700">{item.example}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="border border-amber-200 bg-amber-50/60 rounded-xl p-5 text-xs leading-relaxed text-slate-700">
        {MEDICAL_DISCLAIMER_TEXT}
      </div>
    </section>
  );
}
