# BookStore — Hệ Thống Website Bán Sách Trực Tuyến

Dự án thương mại điện tử bán sách trực tuyến gồm 3 phân hệ chính: **Backend REST API (Spring Boot)**, **Trang Khách Hàng (`frontend-client`)** và **Trang Quản Trị (`frontend-admin`)**, tích hợp Trợ lý AI Gemini, Hỗ trợ trực tuyến (Live Chat Handoff), Theo dõi hành vi người dùng (User Tracking), Gợi ý sách thông minh, Quản lý kho & Thanh toán VNPay Sandbox.

---

## 1. Cấu trúc thư mục dự án

```text
Bookstore_Project/
├── backend/                  # Spring Boot 4 (Java 17, Gradle) - Port 8080
├── frontend-client/          # React 19 + Vite + Tailwind CSS v4 - Port 3000
├── frontend-admin/           # React 19 + Vite + Tailwind CSS v4 - Port 3001
├── bookstore_schema.sql      # Script tạo database bookstore_db + dữ liệu khởi tạo cơ bản
└── seed_data.sql             # Script nạp đầy đủ dữ liệu mẫu (users, sách, đơn hàng, log...)
```

---

## 2. Công nghệ sử dụng

- **Backend:** Java 17, Spring Boot `4.1.2`, Spring Data JPA, Spring Security (JWT `jjwt 0.12.6`), Spring Mail (`spring-boot-starter-mail`), MariaDB/MySQL JDBC Driver.
- **Frontend (Client & Admin):** React `19.3`, Vite `8.3`, React Router `7`, Tailwind CSS `4`, Axios, Lucide React.
- **Cơ sở dữ liệu:** MariaDB hoặc MySQL 8.0+ (Database: `bookstore_db`, chuẩn `utf8mb4`).
- **Tích hợp ngoài:** Google Gemini API (Chatbot tư vấn khách hàng & trợ lý thống kê Admin), VNPay Sandbox, SMTP Gmail (gửi email phản hồi liên hệ).

---

## 3. Yêu cầu môi trường (Prerequisites)

Trước khi cài đặt, hãy đảm bảo máy đã cài đặt đầy đủ các công cụ sau:

1. **Java Development Kit (JDK) 17** trở lên (`java -version`).
2. **Node.js 18+** (khuyên dùng bản LTS 20+ hoặc 22+) kèm `npm` (`node -v`, `npm -v`).
3. **MariaDB** hoặc **MySQL 8.0+** đang chạy ở cổng mặc định `3306`.
4. **Git** để clone và đồng bộ mã nguồn.

---

## 4. Hướng dẫn cài đặt từng bước

### Bước 1: Clone mã nguồn về máy

```bash
git clone https://github.com/nnducmanh/Bookstore_Project.git
cd Bookstore_Project
```

---

### Bước 2: Tạo và nạp Cơ sở dữ liệu (`bookstore_db`)

1. Mở MySQL/MariaDB Client (hoặc DBeaver, HeidiSQL, phpMyAdmin, MySQL Workbench).
2. Chạy file **`bookstore_schema.sql`** trước để tạo database `bookstore_db` và toàn bộ bảng:
   ```bash
   mysql -u root -p < bookstore_schema.sql
   ```
3. *(Khuyên dùng)* Chạy tiếp file **`seed_data.sql`** để nạp đầy đủ dữ liệu mẫu (nhân viên, khách hàng, 20 đầu sách, mã giảm giá, đơn hàng, đánh giá, nhật ký tracking, phiếu nhập kho):
   ```bash
   mysql -u root -p bookstore_db < seed_data.sql
   ```

> **Lưu ý:** Backend cấu hình `spring.jpa.hibernate.ddl-auto: update` nên các bảng hoặc cột mới phát sinh trong Entity sẽ được Hibernate tự động đồng bộ khi khởi động.

---

### Bước 3: Cấu hình Backend (`backend/`)

Mở file `backend/src/main/resources/application.yml` để kiểm tra cấu hình mặc định:
- **Database:** `jdbc:mariadb://localhost:3306/bookstore_db`, `username: root`, mật khẩu mặc định là `123456` (hoặc lấy từ biến môi trường `DB_PASSWORD`).
- **Port Backend:** `8080`.

#### Tạo file `backend/secrets.yml` (Không đẩy lên Git)
File `application.yml` đã cấu hình sẵn `spring.config.import: optional:file:./secrets.yml` và `backend/secrets.yml` đã nằm trong `.gitignore`. Bạn có thể tạo file `backend/secrets.yml` để điền các thông tin nhạy cảm của máy bạn:

```yaml
spring:
  datasource:
    username: root
    password: mat_khau_mysql_cua_ban # Nếu khác 123456
  mail:
    username: email-cua-ban@gmail.com # (Tùy chọn) Dùng để Admin trả lời liên hệ qua email
    password: mat-khau-ung-dung-gmail # App Password 16 ký tự của Google

gemini:
  api:
    key: AIzaSy... # (Tùy chọn) API Key lấy miễn phí tại https://aistudio.google.com/app/apikey
```

*(Hoặc bạn có thể đặt trực tiếp qua biến môi trường hệ thống: `DB_PASSWORD`, `GEMINI_API_KEY`, `MAIL_USERNAME`, `MAIL_PASSWORD`.)*

> **Ghi chú về Chatbot AI:** Nếu chưa cấu hình `GEMINI_API_KEY`, Chatbot vẫn hoạt động ở chế độ **Offline Fallback** (tự động tra cứu sách trong kho cho khách hoặc tra cứu số liệu nhanh cho Admin) thay vì báo lỗi.

---

### Bước 4: Cấu hình biến môi trường Frontend (`.env`)

Mỗi thư mục Frontend đã có sẵn `.env.example`. Kiểm tra file `.env` trong cả `frontend-client/` và `frontend-admin/` (nếu chưa có thì copy từ `.env.example`):

**`frontend-client/.env`** và **`frontend-admin/.env`**:
```env
VITE_API_URL=http://localhost:8080/api
```

---

## 5. Hướng dẫn chạy dự án

Cần mở **3 cửa sổ Terminal** riêng biệt để chạy đồng thời Backend và 2 Frontend.

### 1. Chạy Backend (Port `8080`)

Trên **Windows (PowerShell / CMD)**:
```powershell
cd backend
.\gradlew.bat bootRun
```

Trên **macOS / Linux**:
```bash
cd backend
chmod +x gradlew
./gradlew bootRun
```

Khi thấy dòng log `Started WebBanSachApplication in ... seconds` nghĩa là Backend đã sẵn sàng tại `http://localhost:8080`.
- **Tài liệu API (Swagger UI):** `http://localhost:8080/swagger-ui.html`
- **OpenAPI JSON:** `http://localhost:8080/v3/api-docs`

---

### 2. Chạy Frontend Khách Hàng — `frontend-client` (Port `3000`)

```bash
cd frontend-client
npm install
npm run dev
```

Truy cập trang web khách hàng tại: **`http://localhost:3000`**

---

### 3. Chạy Frontend Quản Trị — `frontend-admin` (Port `3001`)

```bash
cd frontend-admin
npm install
npm run dev
```

Truy cập cổng quản trị Admin/Staff tại: **`http://localhost:3001`**

---

## 6. Tài khoản đăng nhập mẫu (Sau khi nạp `seed_data.sql`)

Mật khẩu chung cho toàn bộ tài khoản mẫu bên dưới là: **`123456`**

| Vai trò | Email | Mật khẩu | Trang đăng nhập |
| :--- | :--- | :--- | :--- |
| **Quản trị viên (Admin)** | `admin@bookstore.com` | `123456` | `http://localhost:3001/login` |
| **Nhân viên CSKH (Staff)** | `staff.thu@bookstore.vn` | `123456` | `http://localhost:3001/login` |
| **Nhân viên Kho (Staff)** | `staff.khang@bookstore.vn` | `123456` | `http://localhost:3001/login` |
| **Khách hàng (Customer)** | `customer@gmail.com` | `123456` | `http://localhost:3000/login` |

---

## 7. Các lệnh Build & Kiểm tra lỗi

```bash
# Kiểm tra biên dịch Backend
cd backend
.\gradlew.bat compileJava      # hoặc ./gradlew compileJava trên macOS/Linux

# Build production Frontend Client
cd frontend-client
npm run build

# Build production Frontend Admin
cd frontend-admin
npm run build
```

---

## 8. Một số lỗi thường gặp & cách khắc phục

- **Lỗi kết nối Database (`Access denied for user 'root'@'localhost'` hoặc `Communications link failure`):**
  - Kiểm tra dịch vụ MySQL/MariaDB đã được bật chưa và chạy đúng cổng `3306`.
  - Kiểm tra mật khẩu trong `backend/secrets.yml` hoặc biến môi trường `DB_PASSWORD` (mặc định là `123456`).
  - Đảm bảo đã tạo database `bookstore_db` từ `bookstore_schema.sql`.
- **Cổng `8080`, `3000` hoặc `3001` đã bị chiếm:**
  - Tắt tiến trình đang chiếm cổng cũ hoặc đổi cổng tương ứng trong `application.yml` / `vite.config.js` (và cập nhật lại `VITE_API_URL` / `app.cors.allowed-origins`).
- **Tính năng Gửi Email trả lời liên hệ không gửi được:**
  - Kiểm tra lại `spring.mail.username` và **App Password** (16 ký tự từ Google Account -> Bảo mật -> Xác minh 2 bước -> Mật khẩu ứng dụng) trong `backend/secrets.yml`.
- **VNPay Sandbox:**
  - Hệ thống dùng cấu hình Sandbox mặc định trong `application.yml`. Sau khi thanh toán thử trên VNPay Sandbox, trình duyệt sẽ redirect về `http://localhost:3000/checkout/vnpay-callback`.
