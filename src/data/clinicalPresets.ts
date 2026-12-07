import type { ClinicalCasePreset } from "../types/clinical";

export const CLINICAL_CASE_PRESETS: ClinicalCasePreset[] = [
  {
    id: "cardio-anticoag",
    title: "Tim mạch & Chống đông kép",
    specialty: "Tim mạch",
    medications: "Warfarin 5mg\nAspirin 81mg\nClopidogrel 75mg\nOmeprazole 20mg",
    context: {
      age: "68 tuổi",
      egfr: "54 mL/phút/1.73m²",
      notes: "Bệnh nhân rung nhĩ kèm đặt stent mạch vành tháng trước",
    },
    learningFocus: "Ức chế CYP2C19 (Omeprazole - Clopidogrel) và hiệp đồng nguy cơ xuất huyết",
  },
  {
    id: "antibiotic-statin",
    title: "Kháng sinh Macrolid & Statin",
    specialty: "Nội tổng quát",
    medications: "Atorvastatin 40mg\nClarithromycin 500mg\nAmlodipine 5mg",
    context: {
      age: "62 tuổi",
      egfr: "70 mL/phút/1.73m²",
      notes: "Điều trị viêm phổi cộng đồng trên nền rối loạn lipid máu và tăng huyết áp",
    },
    learningFocus: "Ức chế mạnh CYP3A4 làm tăng nồng độ statin và nguy cơ tiêu cơ vân",
  },
  {
    id: "triple-whammy",
    title: "Tăng huyết áp & Giảm đau NSAID",
    specialty: "Thận - Tiết niệu",
    medications: "Enalapril 10mg\nFurosemide 40mg\nIbuprofen 400mg\nSpironolactone 25mg",
    context: {
      age: "71 tuổi",
      egfr: "42 mL/phút/1.73m²",
      notes: "Đau khớp gối cấp tính, tự mua thêm thuốc giảm đau",
    },
    learningFocus: "Hội chứng Triple Whammy gây tổn thương thận cấp và tăng kali máu",
  },
  {
    id: "serotonin-risk",
    title: "Tâm thần & Giảm đau / Kháng sinh",
    specialty: "Thần kinh",
    medications: "Sertraline 50mg\nTramadol 50mg\nLinezolid 600mg",
    context: {
      age: "55 tuổi",
      egfr: "85 mL/phút/1.73m²",
      notes: "Bệnh nhân điều trị trầm cảm, đang nhiễm khuẩn mô mềm",
    },
    learningFocus: "Ức chế MAO-A/B thuận nghịch và nguy cơ Hội chứng Serotonin",
  },
];

export const MEDICAL_DISCLAIMER_TEXT =
  "Lưu ý: Thông tin chỉ mang tính chất tham khảo học thuật, không thay thế tư vấn của bác sĩ hoặc dược sĩ.";
