# Thêm hoặc cập nhật nhân vật

Đọc [quy tắc canonical](../src/data/README.md) trước khi sửa. Giữ nguyên ID của nhân vật hiện có và bảo toàn trường chưa xác minh. Phoenix Man UR+ (`100322-urplus`), Gale/Hellfire (`100321-urplus`) và Đồng Đế (`100320-urplus`) là mẫu nội bộ đã được owner duyệt.

## Schema và đồng bộ

1. **ID và catalog.** Mỗi biến thể có một ID ổn định dùng chung VI/EN, bao gồm hậu tố độ hiếm khi schema yêu cầu. Cập nhật `src/data/characters.json` và `characters_en.json`. Giữ `id`, `name`, `tier`, `type`, `faction`, `roles`, `classLevel` và các chỉ số có nguồn. `classLevel` là cấp thảm họa/hạng trong game, độc lập với `tier`. Kiểm tra hai tập ID giống nhau.
2. **Ảnh và Kỷ vật.** Dùng đường dẫn từ Web root cho các file trong `public/`. `imageURL`, `avatarURL`, `imageSrcset`, `classIcon` và `keepsakeIcon` theo renderer đã có. Ảnh card/list ở `public/Characters/optimized`, ảnh chi tiết/spotlight chọn đúng biến thể và khung hình, icon Skill ở `public/Skill`, Kỷ vật ở `public/Keepsake`. Giữ đúng case, đường dẫn locale và mapping theo ID; dùng `safeAssetUrl` cho tên chứa ký tự đặc biệt. Kiểm tra file thật load, MIME, kích thước, alpha nếu cần và quyền phân phối. Icon Kỷ vật có thể đã xác nhận dù tên, nguyên liệu hoặc unlock vẫn pending.
3. **Projection.** Đồng bộ `src/data/characterSummaries.json` (list), `homeCharacterSummaries.json` nếu có lịch và `public/character-details/{vi,en}/<id>.json` (Detail). Kiểm tra `characterPresentation.json`, `reviewedEffectNotes.json`, tên/alias trong `characterNameAliases.js` và revision trong `loadCharacterDetail.js` nếu sửa bộ payload đang cache. `npm run generate:character-detail-assets` là generator trên toàn catalog. Dùng trên nhánh sạch, xem từng diff và bảo toàn override đã duyệt trước khi stage.
4. **Nội địa hóa.** VI/EN cùng nghĩa, ID và mechanics; tên, vai trò, mô tả và Kỷ vật theo bản dịch đã duyệt. Đối chiếu [guide hiệu ứng VI/EN](VIET_HOA_HIEU_UNG_VA_TEN_NHAN_VAT_HOAN_CHINH.md). Alias phục vụ tìm kiếm; không biến alias thành bản ghi nhân vật mới.

## Kỹ năng, hiệu ứng và tooltip

- `skills[]` chứa `name`, `type`, `desc`, `icon` và `animation` nếu có. Tái sử dụng renderer generic và cấu hình `characterPresentation.json`. Ultimate/Super Ultimate có thể cùng `type: "Ultimate"`, nhưng chỉ tách hai bản khi nguồn xác nhận; đối chiếu energy cost và tình trạng mở khóa cho từng bản.
- Passive thường và Awakened Passive là hai luồng riêng. `A1/A2/A3`, sao và các trạng thái nâng cấp dùng mapping đã xác minh cho đúng nhân vật. Một chuỗi `X [Y] [Z]` chỉ ghi tiến trình số của hiệu ứng đó, chưa đủ để suy ra mốc mở khóa hoặc giá trị cho kỹ năng khác.
- `effects[]` lưu `term` và `desc`. `effectAnnotations.js` ghép bracket term với định nghĩa/tooltip và anchor. Đối chiếu trang glossary chuẩn, `reviewedEffectNotes.json` và nguồn VI/EN. Bracket chỉ chứa số là numerical progression; đừng thêm nó vào glossary. Phần chưa xác minh giữ `PENDING`/`INCONCLUSIVE` cùng provenance.
- Kiểm tra trường hợp có và thiếu asset, layout mobile, dấu cộng và ký tự Unicode. Giữ payload chủ động ở đúng ngôn ngữ, chip/tooltip đối chiếu đúng skill và stage.

## Lịch CN/SEA, Home và Events

`releaseSchedule.json` là lịch banner dùng cho Home/Detail. Mỗi dòng nối `characterId`, `server` (`CN`/`SEA`), `date` ISO, `isReturn`, `sortOrder` và `bannerImage`; gắn `source`, `verificationStatus`, `status`, `datePrecision` khi có ý nghĩa. `events.json` phục vụ trang Sự kiện với ID sự kiện riêng, ngày bắt đầu/kết thúc và title VI/EN. Chỉ cập nhật sự kiện liên quan đã được duyệt, không coi một dòng trong catalog là sự kiện tự động. Xem `characterReleaseDates.js` và `releaseScheduleApi.js` để kiểm tra từng server, duplicate và ưu tiên lịch đã duyệt khi API cũ.

Quy tắc owner đã dùng để dự kiến khi có mốc CN ra mắt:

- CN trở lại sau **2 tháng**.
- SEA ra mắt sau CN **4 tháng**.
- SEA trở lại sau lần ra mắt SEA **2 tháng**.

Quy tắc trên là dự kiến. Dùng ngày cụ thể được duyệt nếu khác quy tắc và giữ trạng thái planned/projected nếu chưa có xác nhận chính thức. Nếu chỉ có tháng, giữ precision theo tháng, không điền ngày 01/15 chỉ để hiện trên daily Home. Đối chiếu CN/SEA, release/return, Home, Detail và Events trước khi phát hành.

## Nguồn và quyền tài sản

Các nguồn tham khảo cộng đồng mà owner yêu cầu lưu. Ghi URL trang con, server, bản game, ngày kiểm tra và phần dữ liệu từng nguồn hỗ trợ khi nhập dữ liệu.

- [One Punch Man: The Strongest Handbook](https://opm-the-strongest.vercel.app/)
- [One Punch Man: The Strongest Tips](https://onepunchmanthestrongesttips.com/)
- [OPM TS Wiki](https://opm-ts-wiki.vercel.app/)

Nội dung cộng đồng chỉ là nguồn đối chiếu. Trạng thái owner-confirmed, dữ liệu game và giấy phép phân phối là các loại bằng chứng riêng. Ảnh chưa có hồ sơ cho phép phân phối public giữ `LICENSE_UNVERIFIED`. Quyết định dùng ảnh đã phát hành của owner không cấp phép cho lần thêm ảnh tiếp theo.

## Trước khi mở PR

Chạy `npm run test:frontend`, `node --test tests/character-history.test.mjs`, các test nhân vật/asset liên quan, build và smoke VI/EN. Đếm ID trùng hoặc mất, kiểm tra ảnh/icon thực sự giải mã, ownership của file và diff từng record. Ghi `CHARACTER_HISTORY_SYNC=PASS/FAIL`, nguồn, các ngày sửa/giữ, kết quả fallback và mọi trường còn pending.
