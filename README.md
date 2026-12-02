# OPM Strongest Wiki

OpmWiki là wiki cộng đồng VI/EN về One Punch Man: The Strongest. Production có 181 nhân vật, lịch CN/SEA, sự kiện, các công cụ nâng cấp và khu vực cộng đồng. Website tiếp tục mở để tra cứu. Thông báo đã duyệt nêu mốc chủ dự án hiện tại dừng phát triển và cập nhật từ **01/01/2027**.

[Website](https://opmwiki.app/) · [GitHub](https://github.com/PhanPhong13112005/Opm-Strongest-Wiki) · [CI](https://github.com/PhanPhong13112005/Opm-Strongest-Wiki/actions/workflows/ci.yml)

## Bắt đầu trên máy mới

Cần Git, Node.js **24.x** (`.nvmrc`) và npm **11.x**. Cần thêm .NET SDK **10.0.400** hoặc bản vá tương thích theo `global.json` nếu chạy backend hay test C#. Docker Compose hoặc PostgreSQL local chỉ cần khi phát triển API đầy đủ.

~~~sh
git clone https://github.com/PhanPhong13112005/Opm-Strongest-Wiki.git
cd Opm-Strongest-Wiki
npm ci
npm run dev -- --host localhost --port 5173 --strictPort
~~~

Mở `http://localhost:5173`. Thư viện và trang chi tiết có dữ liệu đóng gói để tra cứu khi API local chưa chạy. Nếu đổi API local, sao chép `.env.example` thành `.env.local`. Mặc định dev gọi `http://localhost:5180`. Xem [chạy cả frontend và backend](docs/HANDOVER.md#chạy-local-đủ-frontend-và-backend).

## Build và kiểm thử

~~~sh
npm run build
git fetch --no-tags --depth=1 origin 8506f7b7ea3cca8d934d86e071c72af327860e97 3f838ff9dd5145e2257b20d51b59da604c558c4a
npm test
dotnet test backend/OpmWiki.sln --configuration Release
npx playwright install chrome
npm run test:integration
~~~

Node tests đối chiếu dữ liệu lịch sử với hai Git commit ở trên. Playwright dùng Chrome và fixture API local, với PGlite cho các ca cần PostgreSQL tương thích. Workflow GitHub Actions cài dependency từ lockfile, fetch hai fixture Git và chạy ba job trên Linux. Chạy Playwright khi cổng `4173` và `5181` đang trống. Xem [trạng thái và các ca opt-in](docs/KNOWN_ISSUES.md).

## Bản đồ repository

| Đường dẫn | Trách nhiệm |
| --- | --- |
| `src/` | Vue, router, locale VI/EN, dữ liệu JSON, API clients và fallback |
| `public/` | Asset tĩnh và payload chi tiết nhân vật theo ID |
| `backend/` | ASP.NET Core, EF Core migrations, PostgreSQL và kiểm thử C# |
| `api/` | Legacy Vercel Functions được giữ làm tham chiếu chuyển đổi |
| `tests/` | Node Test Runner, fixture, kiểm thử contract và Playwright |
| `scripts/` | Generator, kiểm tra dữ liệu và cấu hình |
| `.github/workflows/ci.yml` | Build và CI |

| Tài liệu | Đọc khi |
| --- | --- |
| [Bàn giao](docs/HANDOVER.md) | Nhận dự án, chạy local và xin quyền truy cập |
| [Kiến trúc](docs/ARCHITECTURE.md) | Theo dõi luồng frontend, API, database và dữ liệu dự phòng |
| [Dữ liệu nhân vật](docs/CHARACTER_GUIDE.md) | Thêm nhân vật, kỹ năng, asset hoặc cập nhật lịch |
| [Triển khai](docs/DEPLOYMENT.md) | Cấu hình hạ tầng, phát hành, smoke và rollback |
| [Vấn đề còn mở](docs/KNOWN_ISSUES.md) | Kiểm tra giới hạn, dữ liệu pending và network |
| [Lịch sử](CHANGELOG.md) | Tra thay đổi cũ |

Dự án fan-made. Tham khảo mục [nguồn và quyền tài sản](docs/CHARACTER_GUIDE.md#nguồn-và-quyền-tài-sản) trước khi phân phối tài nguyên game. Biến `VITE_*` được đưa vào bundle công khai. Cấu hình server ở nơi lưu cấu hình riêng của nền tảng hoặc môi trường local đã ignore.
