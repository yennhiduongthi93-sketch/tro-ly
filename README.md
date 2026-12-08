# PharmCheck VN – Trợ lý Tra cứu & Cảnh báo Tương tác Thuốc 💊
## 1. Giới thiệu về ứng dụng
**PharmCheck VN** là ứng dụng web tích hợp Trí tuệ nhân tạo (AI Agent) được xây
dựng trên nền tảng **Google AI Studio** và triển khai qua **Vercel** trong khuôn
khổ học phần *Nhập môn công nghệ số và Trí tuệ nhân tạo*. Ứng dụng hỗ trợ kiểm
tra nhanh các tương tác thuốc tiềm ẩn và giải thích cơ chế dược lý cơ bản.
- **Demo trực tuyến:** https://<ten-du-an>.vercel.app
- **Kho lưu trữ mã nguồn:** https://github.com/yennhiduongthi93-sketch/tro-ly
## 2. Đối tượng sử dụng
- Sinh viên các ngành Dược học, Y khoa, Điều dưỡng dùng để ôn tập và tra cứu nhanh
kiến thức tương tác thuốc.
- Giảng viên sử dụng làm học liệu minh họa ứng dụng AI tạo sinh trong lĩnh vực Sức
khỏe.
- Người dùng phổ thông muốn tìm hiểu thông tin tham khảo trước khi trao đổi với
bác sĩ/dược sĩ.

## 3. Chức năng ứng dụng
- **Phân tích tương tác thuốc thông minh:** Tiếp nhận danh sách từ 2 loại thuốc trở
lên và đánh giá nguy cơ tương tác chéo.
- **Phân loại mức độ nghiêm trọng:** Gắn nhãn trực quan theo 3 cấp độ: **Nhẹ**,
**Trung bình**, **Nghiêm trọng**.
- **Giải thích cơ chế ngắn gọn:** Trình bày cơ chế dược động học/dược lực học dễ
hiểu và khuyến nghị hướng xử trí tham khảo.
- **Chatbot hội thoại đa lượt có ghi nhớ ngữ cảnh phiên (v2.0):** Lưu lịch sử trao đổi ngắn hạn trong phiên làm việc giúp Dược sĩ AI ghi nhớ toàn bộ các thuốc và câu hỏi trước đó; hỗ trợ giao diện bong bóng hội thoại Markdown, trạng thái phản hồi trực tiếp, 3 nút gợi ý câu hỏi nhanh (Quick Prompts) và nút **Cuộc trò chuyện mới** để đặt lại ngữ cảnh.
- **Cảnh báo an toàn y khoa:** Luôn hiển thị thông báo miễn trừ trách nhiệm ở cuối
mọi kết quả phản hồi.

## Cấu hình & Tùy chỉnh AI Agent
- **Mô hình LLM:** Cấu hình động qua biến môi trường `GEMINI_MODEL` (mặc định: `gemini-2.5-flash`).
- **Tham số sinh nội dung:** `temperature = 0.2` (đảm bảo tính nhất quán, bám sát kiến thức dược lý).
- **System Prompt:** Thiết lập vai trò Dược sĩ lâm sàng, bắt buộc phân loại 3 mức độ tương tác, từ chối câu hỏi ngoài phạm vi y dược và luôn đính kèm cảnh báo miễn trừ trách nhiệm.
- **Biến môi trường bắt buộc:** `GEMINI_API_KEY` và `GEMINI_MODEL` (cấu hình trong Google AI Studio Secrets và Vercel Environment Variables).

## 4. Cách triển khai ứng dụng
### Cách 1: Triển khai trực tuyến trên Vercel (Khuyến nghị)
1. Fork hoặc Import kho lưu trữ `https://github.com/yennhiduongthi93-sketch/tro-ly`
vào **Vercel**.
2. Trong mục **Environment Variables**, thêm các biến môi trường:
`GEMINI_API_KEY` = `<API_Key_của_bạn>` và `GEMINI_MODEL` = `gemini-2.5-flash`.
3. Nhấn **Deploy** và chờ hệ thống khởi tạo đường dẫn `.vercel.app`.
### Cách 2: Chạy thử nghiệm trên máy tính cá nhân (Local)
```bash

4

git clone https://github.com/yennhiduongthi93-sketch/tro-ly.git
cd tro-ly
npm install
# Tạo file .env.local với nội dung:
# GEMINI_API_KEY=your_api_key_here
# GEMINI_MODEL=gemini-2.5-flash
npm run dev
```

## 5. Cách sử dụng ứng dụng
1. Truy cập địa chỉ trang web đã triển khai trên trình duyệt.
2. Nhập tên các loại thuốc đang sử dụng hoặc câu hỏi lâm sàng vào khung chat ở cuối màn hình (ví dụ: *Warfarin, Aspirin, Ibuprofen*) hoặc chọn nhanh từ **3 nút gợi ý câu hỏi nhanh** ngay trên ô nhập liệu / các ca lâm sàng mẫu.
3. Nhấn **Enter** (hoặc nút **Gửi**) và chờ **Dược sĩ AI đang trả lời...** trong vài giây.
4. Đọc bảng tóm tắt đánh giá mức độ tương tác, giải thích cơ chế và dòng cảnh báo y khoa ở cuối phản hồi; tiếp tục đặt các câu hỏi nối tiếp (về thời điểm uống thuốc, thực phẩm cần kiêng...) ngay trong cùng phiên để AI trả lời theo ngữ cảnh đã ghi nhớ.
5. Khi muốn kiểm tra một đơn thuốc mới độc lập, nhấn nút **Cuộc trò chuyện mới** ở góc trên bên phải để xóa lịch sử ngữ cảnh phiên cũ.
## 6. Cách cập nhật và nâng cấp ứng dụng
1. Mở dự án trong chế độ **Build** trên **Google AI Studio**.
2. Nhập yêu cầu chỉnh sửa giao diện/tính năng mới vào khung chat của AI Studio và
kiểm thử trên **Preview**.
3. Mở **Settings > GitHub**, nhấn **Push changes to GitHub** để đồng bộ mã
nguồn mới.
4. **Vercel** sẽ tự động phát hiện commit mới và triển khai lại (Auto-Deploy) sau 1–
2 phút.
## 7. Thông tin liên hệ của nhà phát triển
- **Họ và tên:** Dương Thị Yến Nhi
- **MSSV:** 26250007 – Lớp: 262501
- **Đơn vị:** Khoa khoa học sức khỏe, Trường Đại học Gia định
- **Email:** nhidty26250007@student.giadinh.edu.vn
- **GitHub:** https://github.com/hehehe
## 8. Thông tin về bản quyền
Copyright © 2026 Dương Thị Yến Nhi. Dự án được phát hành theo giấy phép **MIT
License** phục vụ mục đích học tập và nghiên cứu. *Lưu ý: Mọi thông tin do AI cung
cấp chỉ mang tính chất tham khảo giáo dục, không thay thế chẩn đoán hay chỉ định
của nhân viên y tế.*