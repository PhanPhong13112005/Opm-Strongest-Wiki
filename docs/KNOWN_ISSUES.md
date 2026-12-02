# Vấn đề còn mở

## Baseline và CI

- Product baseline được xác minh khi bắt đầu bàn giao ngày 02/12/2026 là `e27bdf806f525e82b27921beb272e85d6e402fd5` với deployment `dpl_FK7wupMpqDLnEDmandu5GkD4cULq`. Public catalog **181/181**. API và database health trả 200. `communityReadOnly=true` qua public capability.
- [CI của product baseline](https://github.com/PhanPhong13112005/Opm-Strongest-Wiki/actions/runs/46649082929) xanh cả ba job. Lỗi seeder 46/53 Events và nhóm lỗi Playwright từ release Phoenix ban đầu đã được xử lý. `.NET` vẫn có ca PostgreSQL opt-in cần test schema riêng; Playwright có nhóm test nạp legacy đã retire và telemetry production-only không chạy trong CI dev. CI xanh không xác nhận các ca bị skip. Chưa có lý do thay assertion hoặc skip thêm.
- Node tests dùng hai commit Git fixture từ lịch sử. Giữ các commit còn được GitHub phục vụ; khi dùng clone nông hoặc mirror, xem lệnh fetch trong [README](../README.md). Docker Desktop offline sẽ chặn Compose local; có thể dùng PostgreSQL local với .NET direct như [handover](HANDOVER.md).

## Network và quyền tài nguyên

- **Strict Network chưa PASS.** Giữ nguyên 12 cancellations lịch sử chưa miễn trừ, các báo cáo 25 Analytics ORB và 14 lần hủy font. Smoke release archive không quan sát được lỗi HTTP/site hay lỗi JavaScript; 28 request ảnh bị hủy, HEAD riêng đều 200 và đúng kiểu ảnh. Kiểm tra khả dụng không xác nhận nguyên nhân hủy, và không thay thế trace từng request.
- **LICENSE_UNVERIFIED.** Quyền công bố artwork/icon/Kỷ vật chưa được xác minh. Owner đã chấp nhận rủi ro cho bản phát hành đã duyệt; các asset mới cần kiểm tra riêng. Dùng [Character Guide](CHARACTER_GUIDE.md) để ghi nguồn và quyền.
- Không nhận định nạp tiền, email, AI hay callback đang hoạt động chỉ từ việc code tồn tại. Tính năng nạp đang hiển thị Bảo trì. Duy trì chế độ Community Read-only cho đến khi có quyết định vận hành mới.

## Nội dung game chưa xác minh

| Nhân vật | Trạng thái giữ lại |
| --- | --- |
| `100320-urplus` Đồng Đế | Điều kiện mở khóa A1/A2/A3 chưa xác minh; một số hiệu ứng Core, gồm các mốc đang ghi pending trong `coreLab.json`, và mapping ảnh Core biến thể còn cần bằng chứng. |
| `100321-urplus` Gale/Hellfire | Tên bản địa hóa, unlock/hiệu ứng Kỷ vật, điều kiện unlock A1/A2/A3, phạm vi chặn hồi HP, sát thương bổ sung/định nghĩa Bảo Hộ còn pending. Bảng tier và số đã duyệt giữ riêng với phần chưa xác minh. |
| `100322-urplus` Phượng Hoàng | Basic, thông tin Kỷ vật và các định nghĩa hiệu ứng chưa đầy đủ, cùng những trường pending trong payload. Các mốc chưa được nhà phát hành xác nhận vẫn giữ trạng thái dự kiến. |

Đọc `public/character-details/{vi,en}/<id>.json`, `characterPresentation.json`, `reviewedEffectNotes.json` và `coreLab.json` để lấy cờ hiện hành thay vì đoán theo bảng tóm tắt.

## Công việc cục bộ ngoài bản phát hành

Web Production dùng `main`. Các working tree chính, candidate Đồng Đế/Gale, prototype mobile Android và các checkpoint QA có file chỉnh sửa, asset thử nghiệm hoặc output riêng. Chúng không có cùng phạm vi release đã duyệt. Không gộp vào `main` chỉ vì khác SHA. Bản bàn giao clone được từ GitHub, còn Android hoặc candidate khác cần scope và review riêng trước khi chuyển giao. Không chuyển kèm dữ liệu cá nhân, bằng chứng nội bộ, dump SQL, secret hoặc output lớn.

Khi bàn giao, kiểm kê tìm thấy các nhóm chưa tích hợp gồm thử nghiệm Admin/Core/Community, candidate nhân vật đời cũ, app Android và công cụ QA. Các bản sửa web đã duyệt về 181 nhân vật, lịch, fallback 404 và ổn định CI đều có trên main. App Android có nhánh riêng trên GitHub; các thử nghiệm chưa commit ở nhóm đó cần review độc lập. Danh sách đường dẫn chính xác nằm trong hồ sơ vận hành cục bộ của owner vì chứa đường dẫn máy cá nhân. Không cần danh sách đó để clone, build hoặc vận hành web.
