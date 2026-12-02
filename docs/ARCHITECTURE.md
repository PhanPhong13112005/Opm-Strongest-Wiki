# Kiến trúc đang vận hành

~~~text
Trình duyệt → Vercel Vue/Vite tại opmwiki.app
            ├─ card, detail JSON và ảnh đóng gói trong release
            └─ HTTPS API tại api.opmwiki.app → ASP.NET Core trên Render → PostgreSQL
~~~

Frontend `main` và backend Render có phiên bản phát hành riêng. Backend đang phục vụ từ nhánh `codex/phase5-production-candidate-v2` theo lần xác nhận rollout gần nhất. Xem [Deployment](DEPLOYMENT.md) để xác minh trạng thái hiện tại trước khi thay đổi. `api/` còn code Node/Vercel Functions cho lịch sử chuyển đổi. Production web dùng một ASP.NET API origin; không cấp lại quyền ghi cho legacy Node. [Hồ sơ kiến trúc cũ](PRODUCTION_ARCHITECTURE.md) và [API ownership](API_OWNERSHIP.md) mô tả thiết kế cutover, không dùng status lập kế hoạch trong đó để suy ra Production đang chạy SHA nào.

## Thành phần

- **Frontend** Vue 3, Vite, Vue Router, Vue I18n, Tailwind. `src/views` là route, `src/components` là UI dùng chung, `src/locales/{vi,en}.json` là giao diện hai ngôn ngữ. `src/main.js` khởi tạo analytics.
- **Dữ liệu công khai** `src/data/characters{,_en}.json` là catalog đầy đủ; `characterSummaries.json` phục vụ thư viện; `homeCharacterSummaries.json` phục vụ Home; `public/character-details/{vi,en}/<id>.json` là payload Detail tĩnh. Version asset và case-sensitive paths phải đúng trên Linux.
- **Backend** Các project `OpmWiki.Api` (HTTP/CORS/auth), `OpmWiki.Application` (contracts/use cases), `OpmWiki.Domain` (entities), `OpmWiki.Infrastructure` (repository, EF Core, PostgreSQL, seed). EF Core là nguồn schema/migration; production không migrate/seed lúc startup. [Backend README](../backend/README.md)
- **Dữ liệu vận hành** Tài khoản, quyền, nội dung cộng đồng và dữ liệu quản trị có backend/database riêng với phân quyền; không nằm trong seed JSON. Tính năng nạp hiển thị Bảo trì; không thử thanh toán hoặc webhook trên production để làm smoke. [Auth contract](AUTH_CONTRACT.md) · [Payment ownership](PAYMENT_OWNERSHIP.md)

## Dữ liệu public và fallback

| Bề mặt | Luồng |
| --- | --- |
| Thư viện | `CharacterListView.vue` hiển thị summary local trước. `characterApi.js` gộp API với dữ liệu đóng gói khi API cũ thiếu bản ghi, giữ tên custom theo convention, và dùng ngày ra mắt cho thứ tự mới nhất trước. |
| Detail | `loadCharacterDetail.js` lấy payload theo locale và ID, có cache/revision theo nhân vật. `DetailView.vue` tránh gọi GET Detail dự kiến 404 nếu payload local đủ cho Đồng Đế/Gale hoặc cấu hình `preferLocalDetail` đủ điều kiện. Nếu thiếu payload/trường bắt buộc, tiếp tục dùng API để bổ sung. Không bỏ qua toàn bộ 404. |
| Home | `releaseSchedule.json` và `releaseScheduleApi.js` gộp dòng API và các milestone được duyệt theo bản sắc sự kiện. `HomeView.vue` lọc theo tháng; `HomeRadar.vue` hiển thị timeline CN/SEA theo ngày trong từng server. Spotlight và preload có thứ tự riêng dùng chung helper `homeHeroImage.js`. |
| Events | `events.json` đóng gói bổ sung bản ghi API. `eventApi.js` hỗ trợ sự kiện chỉ có trên API, kể cả khi không có bản local, và vẫn giữ bản standalone local theo quy tắc merge. |
| Community | Capability công khai `GET /api/forum/capabilities` quyết định UI đọc-only. Các endpoint ghi và phân quyền được thực thi trên backend. Thay đổi cờ và triển khai frontend là hai thao tác riêng. |
| Archive notice | `ArchiveNotice.vue` hiển thị trên app shell, `archiveNotice` cung cấp copy VI/EN. Chỉ lưu opt-out bằng localStorage nếu người dùng chọn. |

API origin được nhúng ở build qua `VITE_API_BASE_URL`, trong development mặc định là `http://localhost:5180`. Cache/retry của GET đặt ở `src/services/apiClient.js`; dữ liệu dự phòng không mô phỏng quyền đăng nhập hoặc hành vi ghi của production.
