# Triển khai và vận hành

Các bước dưới đây áp dụng cho một release được duyệt. Xác minh trạng thái, dung lượng, ngân sách và khả năng rollback trong dashboard trước khi triển khai. Các tài liệu phase cũ lưu yêu cầu an toàn cho cutover và migration. [Runbook database và cutover](DEPLOYMENT_RUNBOOK.md) · [Tên biến cấu hình](CONFIGURATION.md)

## Hạ tầng và quyền người tiếp quản

| Dịch vụ | Vai trò và cách xác minh | Quyền cần cấp và chi phí |
| --- | --- | --- |
| [GitHub](https://github.com/PhanPhong13112005/Opm-Strongest-Wiki) | Repo public, nhánh mặc định `main`; GitHub Actions chạy build/Node, .NET và Playwright. | Collaborator theo vai trò. Người quản trị xem branch protection, Actions và kết nối deploy. Xác nhận quota/budget trong Billing, tài liệu không ghi chi phí chưa kiểm chứng. |
| [Vercel](https://vercel.com/beater3/opmwiki-frontend-production) | Team `beater3`, project `opmwiki-frontend-production`, Git branch production `main`, domain `opmwiki.app`. Vue/Vite, lệnh `npm run build`, output `dist`, rewrite cho SPA. | Quyền xem build và Analytics; operator được cấp quyền deploy/rollback, cấu hình và domain theo nhiệm vụ. Gói BeaterS Hobby xác minh 02/12/2026. Xem Usage/Deployment Storage trước release, đối chiếu khoảng thời gian và scope project trước khi dùng số liệu. |
| [Render](https://dashboard.render.com/web/srv-daao3ncs728c738v0vd0) | ASP.NET Core Docker API, domain `api.opmwiki.app`. Nhánh `codex/phase5-production-candidate-v2` tại `39d091da5df3fe191230fd9e0bbb870dcc7bf908` là baseline backend đã xác minh ở lần rollout 05/11/2026; thời điểm đó Auto-Deploy Off và Docker Free. DNS và API health hiện vẫn xác nhận Render phục vụ API. | Quyền xem service/deployment; operator được cấp quyền deploy cụ thể, rollback và secret. Xác minh lại live revision, gói và quota hiện hành trước backend rollout. |
| PostgreSQL | Backend xác nhận kết nối qua `GET /api/health/database`. `ConnectionStrings__OpmWiki` do secret store của backend cấp. Xác minh workspace/provider và backup/PITR từ tài khoản owner, không suy ra provider hiện hành từ mã Node legacy. | Read-only cho kiểm kê; runtime DML và credential DDL/migration riêng. Người chịu trách nhiệm restore cần quyền riêng. Chi phí lấy từ dashboard provider. |
| Domain và DNS | `opmwiki.app` dùng nameserver Name.com tại thời điểm kiểm tra; CNAME `api.opmwiki.app` trỏ `opm-strongest-wiki.onrender.com`. Frontend trả header Vercel. | Quyền quản trị zone, renew và xác minh domain/TLS theo vai trò. Xác nhận registrar, hạn và giá gia hạn trong tài khoản, vì nameserver không xác nhận hợp đồng đăng ký. |
| Analytics | Vercel Analytics và Speed Insights có trong mã frontend; kiểm tra collection và dashboard theo project. | Cấp quyền xem số liệu phù hợp. Xác minh gói/quota tại Vercel. |
| Email và nhà cung cấp khác | Resend cho email đã được thiết kế trong backend; kiểm tra dashboard và sender domain trước khi test. SePay, VietQR và AI Advisor tồn tại dưới dạng tích hợp có điều kiện; tình trạng provider và billing trực tiếp chưa được kiểm chứng. Trang nạp hiện ở chế độ bảo trì. | Chỉ cấp quyền cho tích hợp thực sự bật. Handover secret qua kênh riêng. Không dùng thông tin người dùng hoặc giao dịch thật để smoke. |

Tài liệu ghi các tên biến và định danh public, không cần mở hoặc xuất giá trị secret để bàn giao. Link dashboard có thể cần đăng nhập. Owner tự duyệt việc mời người mới, giao trách nhiệm renew/billing và chuyển quyền. Quy trình này không đổi quyền sở hữu, database hay DNS.

## Frontend

1. Từ `main` sạch, tạo nhánh, review diff và chạy lệnh ở [README](../README.md). Ghi SHA hiện đang phục vụ, deployment rollback và API capability. Nếu push GitHub làm Vercel tự build, kiểm tra preview/production và quota trước khi push.
2. Trên project chính, build Production với `VITE_API_BASE_URL=https://api.opmwiki.app`. Giá trị được nhúng lúc build. Nền tảng nhận frontend SPA; legacy Functions không thuộc luồng Production.
3. Sau CI, xác minh Vercel Ready, Production Current, đúng project/domain/SHA. Smoke GET các trang `/`, `/characters`, `/events`, ba Detail mới và `/api/forum/capabilities`. Kiểm tra catalog 181/181 nếu không cập nhật nhân vật, thứ tự Phoenix → Gale/Hellfire → Child, ảnh, lịch và điều hướng VI/EN. Thông báo archive hiện với browser storage mới và tùy chọn ẩn được lưu cục bộ.
4. Nếu có lỗi nghiêm trọng và được duyệt rollback, dùng Vercel Instant Rollback tới chính deployment Production trước đó đã xác minh. Kiểm tra lại domain/SHA/API và lưu bằng chứng. Dùng commit revert hoặc bản sửa được review để đồng bộ Git; không force-push.

## Backend và database

Xây image từ [Dockerfile](../Dockerfile). Áp dụng release backend riêng theo [hướng dẫn backend](../backend/DEPLOYMENT.md). Bảo toàn `ASPNETCORE_ENVIRONMENT=Production`, `Database__MigrateOnStartup=false`, `Database__SeedWhenEmpty=false`, CORS đúng frontend, JWT/AdminAuth và `PublicAppUrl` trong secret store. Community Read-only đang bật; đối chiếu capability, không vô tình đổi policy qua deploy.

Nếu schema thay đổi, review SQL EF, backup/PITR, rehearse trên staging và chạy migration có duyệt bằng credential `MIGRATOR` riêng. ASP.NET runtime sử dụng credential app DML-only. Xác minh `/api/health` và `/api/health/database`. Rollback backend dùng revision tương thích schema được duyệt trước; rollout frontend không cần thay Render, reset/seed hoặc khôi phục dữ liệu.
