# Bàn giao OpmWiki

Mốc bàn giao của owner hiện tại là **01/01/2027**. Thông báo VI/EN đã được owner duyệt và đang hiển thị từ release `e27bdf8`. Bản thông báo áp dụng lần đầu truy cập theo trình duyệt, nói rõ OpmWiki vẫn mở để tra cứu. Khi có người tiếp quản, nếu định đổi thông điệp hoặc chính sách cập nhật, duyệt nội dung đó như một thay đổi riêng.

## Bắt đầu tiếp quản

1. Clone [repository GitHub](https://github.com/PhanPhong13112005/Opm-Strongest-Wiki) từ `main`. Đối chiếu SHA và CI, mở [website](https://opmwiki.app/) và thử một Detail VI/EN sau khi đóng thông báo.
2. Từ bản clone, làm theo [README](../README.md), rồi chạy các bước full stack bên dưới. Chạy `npm test`, `npm run build`, .NET và Playwright trước khi mở PR.
3. Owner và người tiếp quản xác nhận vai trò và người chịu trách nhiệm cho các dịch vụ trong [Deployment](DEPLOYMENT.md). Cấp tài khoản cá nhân theo quyền tối thiểu, xác nhận quyền backup/restore và số liệu billing qua dashboard. Tài khoản và secret đi qua kênh riêng được hai bên thống nhất.
4. Tạo nhánh thay đổi nhỏ từ `main`, review diff và test. Dùng [Character Guide](CHARACTER_GUIDE.md) cho chỉnh dữ liệu, [Known issues](KNOWN_ISSUES.md) cho các giới hạn và [Deployment](DEPLOYMENT.md) cho rollout/rollback.
5. Trước khi tiếp quản vận hành, thực hành triển khai preview và phục hồi trên môi trường cô lập, thống nhất người có quyền publish, rollback, duyệt migration và duyệt quyền tài nguyên.

## Chạy local đủ frontend và backend

Đường đọc-only dùng Vite ở README. Nếu cần tài khoản, Admin CRUD, hoặc kiểm tra tương tác API, tạo stack local Development và dùng cổng rảnh `5173`, `5180`, `5432`. Chạy lệnh từ gốc repository.

~~~sh
docker compose -p opmwiki-dev -f backend/docker-compose.yml up --build -d
docker compose -p opmwiki-dev -f backend/docker-compose.yml ps
curl --fail http://localhost:5180/api/health
curl --fail http://localhost:5180/api/health/database
npm run dev -- --host localhost --port 5173 --strictPort
~~~

Compose mặc định map API `5180→8080` và PostgreSQL `5432`. Nó migrate và bootstrap dữ liệu vào **database local riêng** khi bật lần đầu. Dùng `backend/.env.example` làm mẫu nếu cần tùy chỉnh wrapper Compose. Cổng nguồn Vite phải khớp CORS. Các tính năng phụ thuộc email/nhà cung cấp thanh toán cần sandbox riêng. Dừng stack bằng `docker compose -p opmwiki-dev -f backend/docker-compose.yml stop` để giữ volume local.

### Chạy .NET trực tiếp với PostgreSQL local

Tạo một database phát triển trống và cấu hình các **biến tiến trình** dưới đây. Thay `<...>` bằng thông tin database local. Ví dụ PowerShell, chạy từ gốc repository.

~~~powershell
$env:ASPNETCORE_ENVIRONMENT = 'Development'
$env:ConnectionStrings__OpmWiki = 'Host=127.0.0.1;Port=5432;Database=<local-db>;Username=<local-user>;Password=<local-password>'
$env:Database__MigrateOnStartup = 'true'
$env:Database__SeedWhenEmpty = 'true'
$env:SeedData__FrontendDataPath = (Resolve-Path ./src/data).Path
dotnet run --project backend/src/OpmWiki.Api --no-launch-profile -- --urls http://localhost:5180
~~~

Lệnh bind `5180` tường minh vì profile .NET mặc định trong repository dùng cổng khác. Với shell POSIX, export cùng tên biến và dùng `"$(pwd)/src/data"` cho đường dẫn dữ liệu. Kiểm tra hai health endpoints, `/api/characters?page=1&pageSize=1&language=vi` và `/swagger/index.html` trong Development. `PublicAppUrl` là key .NET trực tiếp nếu test email, còn `PUBLIC_APP_URL` là wrapper của Compose. Cấu hình khác có trong [configuration matrix](CONFIGURATION.md).

Đã xác minh luồng .NET trực tiếp với PostgreSQL local cách ly trong lần bàn giao ngày 02/12/2026. Vite, health API/database, Swagger, lịch và Detail Phượng Hoàng trả HTTP 200; API catalog trả 181 record. Kiểm tra này dùng dependency có sẵn. GitHub CI xác minh checkout sạch, cài từ lockfile và build trên Linux. Compose là cách khởi động thay thế; Docker Desktop không hoạt động lúc kiểm tra local.

## Quyền và hồ sơ

Cần phân biệt quyền sửa code, quyền Vercel deploy/rollback, quyền Render, quyền PostgreSQL runtime/migrate/restore và quyền quản trị DNS. Backup database có thể chứa dữ liệu người dùng và chỉ bàn giao qua kênh được phê duyệt. Public Git chứa dữ liệu game và fixture, còn dữ liệu vận hành nằm trong hệ thống được quản lý. Ghi phiên bản đang chạy, người chịu trách nhiệm, ngày xác nhận backup và phương án rollback ở hồ sơ vận hành nội bộ.

## Phạm vi chuyển tiếp

Nguồn đã phát hành của web gồm thông báo, 181 nhân vật (có Phượng Hoàng, Gale/Hellfire và Đồng Đế), lịch CN/SEA, asset và test. Các checkout, build, app mobile và snapshot cũ không phải đầu vào để tái dựng web. Các thay đổi local khác và các mục cần duyệt được liệt kê tại [Known issues](KNOWN_ISSUES.md). Clone từ GitHub là đường tiếp quản chính; không dùng Git alternates, junction hoặc đường dẫn riêng của một máy.
