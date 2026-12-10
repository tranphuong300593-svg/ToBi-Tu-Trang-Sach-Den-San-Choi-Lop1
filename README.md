# TOBI – TỪ TRANG SÁCH ĐẾN SÂN CHƠI

Website học tập tương tác **Toán 1 (Bộ sách Kết nối tri thức với cuộc sống)** do cô giáo **Trần Thị Phượng** – **Trường Tiểu học Trần Đại Nghĩa** thiết kế và xây dựng.

Website gồm đầy đủ:
- Trang chủ cùng video giới thiệu nhân vật TOBI.
- Kho 12 trò chơi học tập (**Toán 1 – Tập một** và **Toán 1 – Tập hai**), mỗi trò chơi có 2 mức độ (**Cơ bản** – **Nâng cao**) và 2 hình thức chơi (**Chơi cùng TOBI** – **Hai đội chơi**).
- 12 video TOBI hướng dẫn từng trò chơi kèm nhạc nền và chức năng **Tạm dừng**, **Thông tin học tập**, **Gợi ý – Động viên**.
- Trang **Thành tích của bé** (lưu trữ trực tiếp trên trình duyệt qua `localStorage`, gồm 12 huy hiệu và 6 danh hiệu).
- Trang **Góc phụ huynh** (lời ngỏ, hướng dẫn đồng hành, theo dõi thành tích).
- Trang **GIỚI THIỆU NHÂN VẬT TOBI** (giới thiệu nhân vật robot TOBI, 5 vai trò đồng hành, lời chào bằng giọng nói và nút khám phá).

---

## 1. Công nghệ và cấu trúc thư mục

- **Framework**: React 19 + TypeScript + Vite + Tailwind CSS v4
- **Tài nguyên media**:
  - `src/assets/media/`: 6 banner chính và 12 ảnh đại diện trò chơi (định dạng WebP tối ưu dung lượng).
  - `public/assets/aistudio/`: 1 video giới thiệu TOBI, 12 video hướng dẫn trò chơi (MP4 H.264/AAC), banner cảm ơn phụ huynh.
- **Cấu trúc thư mục chính**:
  - `index.html`, `package.json`, `bun.lock`, `vite.config.ts`, `tsconfig.json`, `vercel.json`, `.gitignore`
  - `public/` – chứa các tệp video và hình ảnh tĩnh phục vụ trực tiếp
  - `src/`
    - `components/` – các trang (`HomePage`, `AchievementsPage`, `ParentsCornerPage`, `TobiCharacterIntroPage`, `GameDetailPage`, `Navbar`, ...)
    - `games/` – mã nguồn 12 trò chơi Toán 1
    - `data/` – dữ liệu cấu hình 12 trò chơi, huy hiệu, danh hiệu
    - `utils/` – âm thanh, nhạc nền, lưu trữ thành tích, gợi ý học tập
    - `config/` – quản lý danh sách hình ảnh và video
    - `types/` – định nghĩa kiểu dữ liệu TypeScript

---

## 2. Hướng dẫn tải mã nguồn và mở dự án trên máy tính

### Bước 1. Tải mã nguồn từ Google AI Studio
1. Tại giao diện Google AI Studio, chọn biểu tượng **Download** (Tải mã nguồn / Export project) để tải toàn bộ dự án dưới dạng tệp `.zip`.

### Bước 2. Giải nén vào một thư mục riêng
1. Tạo một thư mục gọn gàng trên máy tính (ví dụ: `D:\TOBI-Toan1` hoặc `Desktop\tobi-website`).
2. Giải nén toàn bộ tệp `.zip` vừa tải vào thư mục này.
3. Kiểm tra **thư mục gốc dự án**: thư mục gốc là thư mục chứa trực tiếp tệp `package.json`, `index.html`, `vite.config.ts`, thư mục `src/` và `public/`. Nếu giải nén bị lồng 2 lớp thư mục giống nhau, hãy chọn đúng thư mục bên trong có chứa `package.json`.

---

## 3. Chạy thử website trên máy tính (không bắt buộc nếu chỉ đẩy lên GitHub/Vercel)

1. Cài đặt **Node.js** (phiên bản LTS từ `nodejs.org`).
2. Mở Terminal / Command Prompt tại thư mục gốc chứa `package.json` và chạy:
   ```bash
   npm install
   npm run dev
   ```
3. Mở trình duyệt và truy cập địa chỉ hiển thị trên màn hình (thường là `http://localhost:3000`).
4. Để kiểm tra đóng gói bản chính thức:
   ```bash
   npm run build
   ```
   Nếu không có lỗi, thư mục `dist/` sẽ được tạo thành công.

---

## 4. Đưa mã nguồn lên GitHub bằng GitHub Desktop

### Bước 1. Mở GitHub Desktop và thêm dự án
1. Mở ứng dụng **GitHub Desktop** và đăng nhập tài khoản GitHub của bạn.
2. Chọn **File → Add Local Repository...** (hoặc **Create New Repository...** nếu muốn tạo mới trực tiếp).
3. Nhấn **Choose...** và chọn đúng **thư mục gốc dự án** (thư mục chứa `package.json`).
4. Nếu GitHub Desktop thông báo thư mục chưa phải Git repository, nhấn vào dòng **create a repository** hiện ra ngay trong hộp thoại, giữ nguyên đường dẫn và nhấn **Create Repository**.

### Bước 2. Kiểm tra các tệp trước khi Commit
- Tệp `.gitignore` đã cấu hình sẵn để **tự động loại trừ** `node_modules/`, `dist/`, `.vercel/`, tệp tạm và khóa bí mật, đồng thời **giữ nguyên** toàn bộ mã nguồn `src/`, `public/` (gồm 13 video và hình ảnh), `package.json`, `vercel.json`.
- Trong danh sách **Changes** bên trái, bạn sẽ thấy mã nguồn, ảnh và 13 video được liệt kê đầy đủ (mỗi tệp video đều dưới 17 MB nên phù hợp với giới hạn dung lượng tệp của GitHub).

### Bước 3. Commit và Publish lên GitHub
1. Ở góc dưới bên trái, nhập tên commit (ví dụ: `Hoan thien website TOBI Toan 1`).
2. Nhấn **Commit to main**.
3. Nhấn nút **Publish repository** ở thanh phía trên.
4. Đặt tên repository (ví dụ: `tobi-toan-1`). Có thể tích chọn **Keep this code private** nếu muốn để chế độ riêng tư (**Private**).
5. Nhấn **Publish repository** để hoàn tất tải lên GitHub.

---

## 5. Triển khai website công khai lên Vercel

### Bước 1. Kết nối GitHub với Vercel
1. Truy cập `vercel.com` và đăng nhập bằng tài khoản GitHub của bạn.
2. Nhấn **Add New... → Project**.
3. Chọn **Import** tại repository `tobi-toan-1` vừa đưa lên GitHub (nếu dùng repository Private, cấp quyền cho Vercel truy cập repository đó).

### Bước 2. Chọn cấu hình triển khai (Build & Output Settings)
Vercel sẽ tự động nhận diện từ dự án và tệp `vercel.json`. Bạn kiểm tra đúng các thông số sau:
- **Framework Preset**: `Vite`
- **Root Directory**: `./` (mặc định – thư mục chứa `package.json`)
- **Build Command**: `npm run build`
- **Output Directory**: `dist`
- **Install Command**: Để mặc định của Vercel (tự nhận `bun install` theo `bun.lock` hoặc `npm install`).

### Bước 3. Nhấn Deploy
1. Nhấn nút **Deploy** và chờ quá trình xây dựng hoàn tất (khoảng 1–2 phút).
2. Sau khi triển khai xong, Vercel sẽ cung cấp **đường dẫn công khai chính thức** (dạng `https://<ten-du-an>.vercel.app`). Bạn có thể dùng đường dẫn chính thức này để tự tạo mã QR in dán lên các bàn chơi.

---

## 6. Kiểm tra website sau khi triển khai

Sau khi mở đường dẫn chính thức trên Vercel bằng máy tính, iPad và điện thoại, hãy kiểm tra nhanh:
1. **Trang chủ**: hiển thị đầy đủ banner đầu trang, video giới thiệu TOBI (bấm phát được), 12 thẻ trò chơi Tập 1 – Tập 2, banner chân trang và đường dẫn **GIỚI THIỆU NHÂN VẬT TOBI** ở chân trang.
2. **Các trang phụ**: bấm mở **Thành tích của bé**, **Góc phụ huynh**, **GIỚI THIỆU NHÂN VẬT TOBI** và thử tải lại trang (F5) để chắc chắn không bị lỗi 404.
3. **Trò chơi**: mở thử trò chơi ở cả mức **Cơ bản** và **Nâng cao**, kiểm tra video hướng dẫn, nhạc nền/âm thanh, nút **Tạm dừng**, **Thông tin học tập**, **Chơi cùng TOBI** và **Hai đội chơi**.
4. **Lưu ý về dữ liệu thành tích**: Ngôi sao, huy hiệu và lịch sử chơi được lưu cục bộ trên trình duyệt (`localStorage`) của từng thiết bị. Dữ liệu đã chơi thử trên bản xem trước của Google AI Studio sẽ không tự động chuyển sang tên miền Vercel mới.

---

## 7. Cách cập nhật website về sau

Mỗi khi cần chỉnh sửa hoặc nâng cấp nội dung trên máy tính:
1. Mở lại **GitHub Desktop**.
2. Kiểm tra các thay đổi ở cột **Changes**, nhập mô tả ngắn và nhấn **Commit to main**.
3. Nhấn **Push origin** ở thanh phía trên.
4. Vercel sẽ tự động cập nhật phiên bản mới và **giữ nguyên đường dẫn chính thức** (không làm hỏng mã QR đã in).
