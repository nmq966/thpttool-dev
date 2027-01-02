# Changelog

## 0.11.0 – Builder U1
- Thanh công cụ phía trên slide (chữ, cỡ, màu, căn lề, Hiệu ứng, Vị trí) và thanh nhanh cạnh block (khóa, nhân bản, xóa).
- Bảng phải: Vị trí (sắp xếp, lớp kéo thả), Hiệu ứng, Slide, Section.
- Khóa block, thu phóng slide, bốn nút góc. Cỡ chữ chỉnh theo số. Không đổi database.

## 0.10.0 – Builder C1
- Chỉ còn bố cục tự do. Slide cũ được chuyển khi mở trong trình soạn, giữ nguyên vị trí và cỡ chữ.
- "Bố cục" thay bằng bốn mẫu xếp sẵn: Xếp dọc, Giữa slide, Chia cột, Chữ + hình.
- Chữ không tự thu nhỏ trên slide đã chuyển; có cảnh báo khi block lòi ra ngoài. Không đổi database.

## 0.9.3
- Bảng phải có ba tab: Block, Slide, Section. Theme cả bài nằm cuối tab Section.
- Từng block có nền, viền, bo góc; chữ có thêm font và giãn dòng. Không đổi database.
- Bỏ nút "Sửa chữ"; thuộc tính theme gom thành ba nhóm thu gọn được.

## 0.9.2
- Bảng bên phải chia hai tab: "Block" (nội dung, định dạng, vị trí) và "Slide & bài" (bố cục, theme, xóa slide).
- Bỏ thanh công cụ phía trên slide, slide được rộng chỗ hơn.

## 0.9.1
- Hoàn tác còn lại sau khi tải lại trang (lưu trong trình duyệt, theo từng bài).
- Bảng ảnh, video, hoạt động nằm bên trái, thu gọn được; thêm mục "Gần đây".
- Bảng giao diện cố định bên phải, thu gọn/mở rộng và nhớ trạng thái.

## 0.9.0 – Builder B3
- Gõ trực tiếp trên slide: bấm hai lần (hoặc Enter) vào chữ, code; Esc để thoát.
- Bảng ảnh, video, hoạt động nổi lên trên, không đẩy slide; theme chuyển sang cột phải.
- Nhân bản block (Ctrl+D). Hoàn tác thêm được chữ, style, thêm block, bố cục.

## 0.8.0 – Builder B2
- Kéo để di chuyển, kéo nút để đổi cỡ (góc của chữ phóng cả cỡ chữ); đường căn tự hít, giữ Alt để tắt.
- Căn giữa ngang/dọc, phím mũi tên nhích (Shift nhích xa), Delete xóa, "Về bố cục tự động".
- Hoàn tác/làm lại (Ctrl+Z, Ctrl+Y) cho vị trí, cỡ và xóa block. Không đổi database.

## 0.7.1 – Tối ưu màn soạn
- Hình thu nhỏ chỉ vẽ lại khi đổi; đo cỡ chữ ít hơn.
- Đổi thứ tự, bố cục hiện ngay, lưu ngầm.

## 0.7.0 – Builder B1
- Màn soạn toàn trang: thanh công cụ trái, slide giữa, thanh định dạng trên, dải slide dưới.
- Bấm chọn block trên slide; kéo hình thu nhỏ để đổi thứ tự slide. Không đổi database.

## 0.6.5 – Hoàn thiện trò chơi
- Đếm ngược cho mọi chuyển cảnh; bắt đầu, bỏ qua, kết thúc, sang câu báo trước 3 giây (hủy được).
- Đáp án và thống kê chung một biểu đồ cột; đồng hồ câu hỏi lớn; điện thoại chỉ hiện hình.

## 0.6.4 – Trò chơi kiểu Kahoot
- Migration 202612310010: bỏ qua câu.
- Tự công bố, thống kê, xếp hạng, sang câu (tắt được); tạm dừng ở mọi bước.
- Ảnh trong câu hỏi, thông báo người vừa trả lời, âm thanh đơn giản, điện thoại 4 ô 2x2.

## 0.6.3 – Sửa câu hỏi bị đóng ngay khi mở
- Đồng hồ đếm ngược không còn trả giá trị cũ (0) ở lần vẽ đầu.
- Máy chiếu chỉ hiện hình, không hiện chữ A–D.

## 0.6.2 – Sửa phiên trực tiếp
- Migration 202612300009: không nhận người mới sau khi bắt đầu.
- Nút trả lời có chữ A–D; điện thoại giữ chỗ khi đóng tab rồi mở lại.

## 0.6.1 – Đợt 5b: phiên trực tiếp
- Migration 202612300008: phiên, người tham gia, câu trả lời; học sinh chỉ gọi 3 hàm SECURITY DEFINER.
- Phòng chờ QR/mã, đếm ngược, công bố, Top 5, vinh danh; trang học sinh /#/join.
- Package mới: qrcode.

## 0.6.0 – Đợt 5a: thư viện hoạt động
- Migration 202612300007: bảng activities, block loại activity (snapshot).
- Tạo, sửa, nhân bản, xóa, tìm; trắc nghiệm, đúng/sai, bình chọn, word cloud.

## 0.5.4 – Style riêng cho block chữ, code
- Migration 202612300006: cột style ở lesson_blocks.
- Đậm, nghiêng, màu, cỡ, căn lề cho cả block; Về theo theme.

## 0.5.3 – Theme T3
- Ảnh nền từ thư viện kèm chỉnh ảnh và lớp phủ; 3 mẫu nền; trang trí đốm sáng, lưới, chấm bi.
- Nút tắt hiệu ứng khi trình chiếu. Không đổi schema.

## 0.4.3 – Slide nhiều block
- Ảnh, video liền nhau xếp cùng hàng; canh giữa không còn cắt phần đầu khi tràn.

## 0.4.2 – Sửa bố cục slide
- Code và chữ không còn bị ảnh, video ép nhỏ; code dài tự xuống dòng; ẩn thanh cuộn, cảnh báo tràn khung.

## 0.4.1 – Đợt 4b: block ảnh, video, âm thanh
- Migration 202612300005: asset_id ở lesson_blocks, chặn xóa file đang dùng.
- Video từ thư viện, YouTube hoặc link .mp4; thay file trong thư viện.

## 0.5.2 – Theme: đơn giản hóa cấp bài
- Chọn theme khi tạo bài và đổi trong Builder; chỉ chỉnh chi tiết ở section và slide.
- Báo rõ khi section/slide đang che theme của bài.
- Sửa lỗi báo xung đột oan do khác thứ tự khóa JSON.

## 0.5.1 – Theme T2
- Panel Giao diện ở cột phải; chỉnh màu, chữ, khung, nền đơn sắc và chuyển màu theo 3 cấp, có auto-save.
- Theme cá nhân: tạo, cập nhật, đổi tên, xóa. Không đổi schema.

## 0.5.0 – Theme T1
- Migration 202612290004: bảng themes, cột theme ở bài/section/slide, frame ở block, cập nhật duplicate_lesson.
- resolveTheme, SlideRenderer dùng chung, 6 theme dựng sẵn, áp dụng và Reset 3 cấp.

## 0.4.0 – Đợt 4a: Media Library
- Migration 202612290003: media_folders, media_assets, bucket private "media".
- Tải lên, tìm, lọc, thư mục, xem trước, đổi tên, chuyển, xóa.

## 0.3.0 – Giai đoạn 3: Presentation Mode
- Khung 16:9, chữ tự co; phím ← → Space PageUp/Down Home End F M T; click để qua slide.
- Thanh công cụ ẩn/hiện, mục lục, tiến độ, toàn màn hình. Ẩn thông báo cập nhật khi đang chiếu.

## 0.2.3 – PWA
- Cài đặt được (manifest, service worker qua vite-plugin-pwa); chỉ cache giao diện, không hỗ trợ offline.
- Thông báo khi có bản mới, không tự tải lại.
- Lesson Builder tải lại dữ liệu mỗi khi quay về tab.

## 0.2.2 – Đợt 2c: nhân bản, xem trước, bố cục
- Migration 202612290002: hàm duplicate_lesson (SECURITY INVOKER).
- Trang xem trước; bố cục một cột, hai cột, canh giữa.

## 0.2.1 – Đợt 2b: Lesson Builder
- Section, slide, block văn bản và code; sắp xếp lên/xuống.
- Auto-save, Lưu ngay, phát hiện xung đột. Không đổi schema.

## 0.2.0 – Đợt 2a: chủ đề và bài giảng
- 6 bảng, RLS qua private.teacher + private.is_teacher(); không có owner_id (mô hình một giáo viên).
- Cột is_sample chỉ đặt được bằng SQL; script nạp và dọn dữ liệu mẫu.
- Thêm, đổi tên, xóa chủ đề và bài giảng. Test RLS bằng PGlite.

## 0.1.1 – Đăng nhập giáo viên
- Thay đổi phạm vi đã duyệt: đưa Supabase Auth (email, mật khẩu) vào V0.1.
- Một tài khoản tạo thủ công; tắt tự đăng ký. Chưa có bảng nên chưa có RLS.

## 0.1.0 – Giai đoạn 1: nền tảng app (28/12/2026)
- App shell, sidebar, 8 mục điều hướng, design tokens.
- Dashboard với empty state và kiểm tra kết nối Supabase.
- Router dạng hash, deploy GitHub Pages bằng GitHub Actions.
- Error boundary cho route, test cho kiểm tra kết nối (Vitest).
- Chưa có bảng dữ liệu, migration, seed hay đăng nhập.
