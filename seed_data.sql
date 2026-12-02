-- ====================================================================
-- MASTER SEED DATA SCRIPT CHO HỆ THỐNG WEBSITE BÁN SÁCH (BOOKSTORE)
-- Hệ quản trị cơ sở dữ liệu: MariaDB / MySQL 8.0+
-- Bảng mã: utf8mb4 / Collation: utf8mb4_unicode_ci
-- ====================================================================
-- Kịch bản nạp toàn diện 100% dữ liệu thực tế cho toàn bộ dự án:
-- 1.  Tài khoản Người dùng (Admin, Staff, Customers - Mật khẩu BCrypt: 123456)
-- 2.  Sổ địa chỉ giao hàng (user_addresses)
-- 3.  Nhà xuất bản uy tín Việt Nam (publishers)
-- 4.  Tác giả kinh điển & đương đại (authors)
-- 5.  Cây Danh mục đa cấp 2 tầng (categories)
-- 6.  20 Đầu sách chi tiết kèm bìa Unsplash HD & link đọc thử PDF (books)
-- 7.  Bảng liên kết Sách - Tác giả (book_authors)
-- 8.  Bảng liên kết Sách - Danh mục (book_categories)
-- 9.  Thư viện ảnh bìa sắc nét (book_images)
-- 10. Mã giảm giá & Voucher khuyến mãi (coupons)
-- 11. Đơn hàng đa trạng thái: Pending, Confirmed, Processing, Shipping, Completed, Cancelled (orders)
-- 12. Chi tiết các món trong đơn hàng (order_items)
-- 13. Giao dịch thanh toán cổng VNPay, MoMo, VietQR, ZaloPay (payment_transactions)
-- 14. Đánh giá & Phản hồi thực tế từ độc giả đã mua hàng (reviews)
-- 15. Danh sách sản phẩm yêu thích (wishlists)
-- ====================================================================

USE bookstore_db;
SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- --------------------------------------------------------------------
-- LÀM SẠCH BẢNG TRƯỚC KHI NẠP DỮ LIỆU ĐỂ TRÁNH TRÙNG LẶP ID
-- --------------------------------------------------------------------
TRUNCATE TABLE wishlists;
TRUNCATE TABLE payment_transactions;
TRUNCATE TABLE order_items;
TRUNCATE TABLE orders;
TRUNCATE TABLE reviews;
TRUNCATE TABLE book_images;
TRUNCATE TABLE book_categories;
TRUNCATE TABLE book_authors;
TRUNCATE TABLE books;
TRUNCATE TABLE categories;
TRUNCATE TABLE authors;
TRUNCATE TABLE publishers;
TRUNCATE TABLE user_addresses;
TRUNCATE TABLE coupons;
TRUNCATE TABLE cart_items;
TRUNCATE TABLE carts;
TRUNCATE TABLE users;

-- --------------------------------------------------------------------
-- 1. PHÂN HỆ TÀI KHOẢN NGƯỜI DÙNG (USERS)
-- Mật khẩu mặc định cho toàn bộ tài khoản: 123456
-- Chuỗi mã hóa BCrypt tương ứng: $2a$10$Fx2lYSfIBStAHMsFWfvU.u3hiVYQwCtsjeXb6DSH2gHWj7cSC9M6O
-- --------------------------------------------------------------------
INSERT INTO users (id, full_name, email, phone, password_hash, role, status, avatar_url, email_verified_at) VALUES
(1, 'Hệ Thống Quản Trị Viên', 'admin@bookstore.com', '0901234567', '$2a$10$Fx2lYSfIBStAHMsFWfvU.u3hiVYQwCtsjeXb6DSH2gHWj7cSC9M6O', 'admin', 'active', 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80', NOW()),
(2, 'Nguyễn Văn Khách Hàng', 'customer@gmail.com', '0987654321', '$2a$10$Fx2lYSfIBStAHMsFWfvU.u3hiVYQwCtsjeXb6DSH2gHWj7cSC9M6O', 'customer', 'active', 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=400&q=80', NOW()),
(3, 'Trần Thị Thu (CSKH)', 'staff.thu@bookstore.vn', '0912349988', '$2a$10$Fx2lYSfIBStAHMsFWfvU.u3hiVYQwCtsjeXb6DSH2gHWj7cSC9M6O', 'staff', 'active', 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=400&q=80', NOW()),
(4, 'Lê Văn Khang (Kho vận)', 'staff.khang@bookstore.vn', '0988776655', '$2a$10$Fx2lYSfIBStAHMsFWfvU.u3hiVYQwCtsjeXb6DSH2gHWj7cSC9M6O', 'staff', 'active', 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80', NOW()),
(5, 'Nguyễn Văn An', 'an.nguyen@gmail.com', '0912345678', '$2a$10$Fx2lYSfIBStAHMsFWfvU.u3hiVYQwCtsjeXb6DSH2gHWj7cSC9M6O', 'customer', 'active', 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=400&q=80', NOW()),
(6, 'Trần Thị Mai', 'mai.tran@yahoo.com', '0987654322', '$2a$10$Fx2lYSfIBStAHMsFWfvU.u3hiVYQwCtsjeXb6DSH2gHWj7cSC9M6O', 'customer', 'active', 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=400&q=80', NOW()),
(7, 'Lê Hoàng Long', 'long.le@outlook.com', '0903112233', '$2a$10$Fx2lYSfIBStAHMsFWfvU.u3hiVYQwCtsjeXb6DSH2gHWj7cSC9M6O', 'customer', 'active', 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=400&q=80', NOW()),
(8, 'Vũ Thị Hương', 'huong.nguyen@gmail.com', '0934567890', '$2a$10$Fx2lYSfIBStAHMsFWfvU.u3hiVYQwCtsjeXb6DSH2gHWj7cSC9M6O', 'customer', 'active', 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&w=400&q=80', NOW()),
(9, 'Phạm Minh Đức', 'duc.pham@gmail.com', '0977889900', '$2a$10$Fx2lYSfIBStAHMsFWfvU.u3hiVYQwCtsjeXb6DSH2gHWj7cSC9M6O', 'customer', 'active', 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?auto=format&fit=crop&w=400&q=80', NOW()),
(10, 'Tài Khoản Vi Phạm Quy Định', 'spammer99@junkmail.com', '0900000000', '$2a$10$Fx2lYSfIBStAHMsFWfvU.u3hiVYQwCtsjeXb6DSH2gHWj7cSC9M6O', 'customer', 'banned', 'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?auto=format&fit=crop&w=400&q=80', NOW());

-- --------------------------------------------------------------------
-- 2. SỔ ĐỊA CHỈ GIAO HÀNG (USER_ADDRESSES)
-- --------------------------------------------------------------------
INSERT INTO user_addresses (id, user_id, recipient_name, recipient_phone, province, district, ward, street_address, is_default) VALUES
(1, 2, 'Nguyễn Văn Khách Hàng', '0987654321', 'TP. Hồ Chí Minh', 'Quận 1', 'Phường Bến Nghé', '123 Đường Lê Lợi', 1),
(2, 2, 'Nguyễn Văn Khách Hàng (Văn phòng)', '0987654321', 'TP. Hồ Chí Minh', 'Quận Bình Thạnh', 'Phường 22', 'Tòa nhà Landmark 81, 720A Điện Biên Phủ', 0),
(3, 5, 'Nguyễn Văn An', '0912345678', 'Hà Nội', 'Quận Cầu Giấy', 'Phường Dịch Vọng', 'Số 45 Đường Duy Tân, Tòa nhà FPT Cầu Giấy', 1),
(4, 5, 'Nguyễn Văn An (Nhà riêng)', '0912345678', 'Hà Nội', 'Quận Ba Đình', 'Phường Kim Mã', 'Số 18 Ngõ 294 Kim Mã', 0),
(5, 6, 'Trần Thị Mai', '0987654322', 'Đà Nẵng', 'Quận Hải Châu', 'Phường Thạch Thang', 'Số 88 Đường Bạch Đằng', 1),
(6, 7, 'Lê Hoàng Long', '0903112233', 'Cần Thơ', 'Quận Ninh Kiều', 'Phường Tân An', 'Số 12 Đường Hai Bà Trưng, Bến Ninh Kiều', 1),
(7, 8, 'Vũ Thị Hương', '0934567890', 'Hà Nội', 'Quận Long Biên', 'Phường Bồ Đề', 'Số 250 Đường Nguyễn Văn Cừ', 1),
(8, 9, 'Phạm Minh Đức', '0977889900', 'TP. Hồ Chí Minh', 'Quận 3', 'Phường Võ Thị Sáu', 'Số 120 Đường Nguyễn Thị Minh Khai', 1);

-- --------------------------------------------------------------------
-- 3. NHÀ XUẤT BẢN UY TÍN (PUBLISHERS)
-- --------------------------------------------------------------------
INSERT INTO publishers (id, name, code, description, website) VALUES
(1, 'NXB Trẻ', 'NXBTRE', 'Nhà xuất bản Trẻ chuyên sách văn học, kinh tế, tuổi trẻ hàng đầu Việt Nam.', 'https://www.nxbtre.com.vn'),
(2, 'NXB Kim Đồng', 'NXBKD', 'Nhà xuất bản trực thuộc Trung ương Đoàn TNCS HCM, chuyên sách thiếu nhi, tranh truyện.', 'https://nxbkimdong.com.vn'),
(3, 'First News - Trí Việt', 'FIRSTNEWS', 'Đơn vị xuất bản hàng đầu về sách phát triển bản thân, kỹ năng sống và quản trị doanh nghiệp.', 'https://firstnews.com.vn'),
(4, 'NXB Phụ Nữ Việt Nam', 'NXBHNV', 'Nhà xuất bản nổi tiếng với các tiểu thuyết lãng mạn, tâm lý học gia đình và văn học kinh điển.', 'https://nxbphunu.com.vn'),
(5, 'NXB Thế Giới', 'NXBTHEGIOI', 'Chuyên dịch và phát hành các ấn phẩm tri thức nhân loại, khoa học kỹ thuật và kinh tế quốc tế.', 'https://thegioipublishers.vn'),
(6, 'NXB Tổng Hợp TP.HCM', 'NXBTGH', 'Nhà xuất bản uy tín xuất bản sách công nghệ thông tin, lập trình và kinh tế chính trị.', 'https://nxbhcm.com.vn'),
(7, 'NXB Dân Trí', 'NXBDANTRI', 'Xuất bản sách văn hóa, giáo dục, khoa học máy tính và trí tuệ nhân tạo hiện đại.', 'https://nxb-dantri.com.vn');

-- --------------------------------------------------------------------
-- 4. TÁC GIẢ KINH ĐIỂN & ĐƯƠNG ĐẠI (AUTHORS)
-- --------------------------------------------------------------------
INSERT INTO authors (id, name, slug, biography, avatar_url) VALUES
(1, 'Dale Carnegie', 'dale-carnegie', 'Nhà văn, chuyên gia phát triển các khóa học cải thiện khả năng giao tiếp và bán hàng nổi tiếng người Mỹ.', 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=400&q=80'),
(2, 'Nguyễn Nhật Ánh', 'nguyen-nhat-anh', 'Nhà văn tài hoa bậc nhất Việt Nam viết về đề tài thanh thiếu niên với hàng chục tác phẩm được chuyển thể phim.', 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80'),
(3, 'Philip Kotler', 'philip-kotler', 'Giáo sư kinh tế danh tiếng, được tôn vinh là "Cha đẻ của tiếp thị hiện đại" thế giới.', 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=400&q=80'),
(4, 'Robert T. Kiyosaki', 'robert-kiyosaki', 'Nhà đầu tư, doanh nhân và tác giả bộ sách bán chạy toàn cầu Dạy Con Làm Giàu (Rich Dad Poor Dad).', 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=400&q=80'),
(5, 'Haruki Murakami', 'haruki-murakami', 'Đại văn hào Nhật Bản đương đại, tác giả của Rừng Na Uy, Biên Niên Ký Chim Vặn Dây Cót.', 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=400&q=80'),
(6, 'George Orwell', 'george-orwell', 'Nhà văn, nhà báo lỗi lạc người Anh với những kiệt tác phê phán xã hội mang tính tiên tri như 1984 và Trại Súc Vật.', 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?auto=format&fit=crop&w=400&q=80'),
(7, 'Antoine de Saint-Exupéry', 'antoine-de-saint-exupery', 'Nhà văn và phi công huyền thoại người Pháp, tác giả của cuốn sách bất hủ Hoàng Tử Bé.', 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&w=400&q=80'),
(8, 'Fujiko F. Fujio', 'fujiko-f-fujio', 'Họa sĩ truyện tranh huyền thoại Nhật Bản, người sáng tạo ra chú mèo máy thông minh Doraemon.', 'https://images.unsplash.com/photo-1501196354995-cbb51c65aaea?auto=format&fit=crop&w=400&q=80'),
(9, 'Robert C. Martin (Uncle Bob)', 'robert-c-martin', 'Kỹ sư phần mềm huyền thoại, tác giả của Agile Manifesto và loạt sách kinh điển Clean Code, Clean Architecture.', 'https://images.unsplash.com/photo-1513956589380-bad6acb9b9d4?auto=format&fit=crop&w=400&q=80'),
(10, 'Martin Kleppmann', 'martin-kleppmann', 'Chuyên gia nghiên cứu hệ thống phân tán tại Đại học Cambridge, tác giả cuốn Designing Data-Intensive Applications.', 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80'),
(11, 'Andrew Ng', 'andrew-ng', 'Đồng sáng lập Coursera, giáo sư tại Đại học Stanford, nhà khoa học tiên phong trong lĩnh vực Trí Tuệ Nhân Tạo & Deep Learning.', 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80'),
(12, 'James Clear', 'james-clear', 'Chuyên gia nghiên cứu thói quen và hiệu suất cá nhân hàng đầu thế giới, tác giả sách Atomic Habits.', 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=400&q=80'),
(13, 'Daniel Kahneman', 'daniel-kahneman', 'Nhà tâm lý học đoạt giải Nobel Kinh tế năm 2002 với công trình đột phá về tâm lý học hành vi và kinh tế học nhận thức.', 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=400&q=80'),
(14, 'Paulo Coelho', 'paulo-coelho', 'Nhà văn trứ danh người Brazil, tác phẩm Nhà Giả Kim của ông được dịch sang hơn 80 ngôn ngữ.', 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=400&q=80'),
(15, 'Nam Cao', 'nam-cao', 'Đại diện tiêu biểu nhất của trào lưu văn học hiện thực phê phán Việt Nam giai đoạn 1930 - 1945.', 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=400&q=80'),
(16, 'Eric Ries', 'eric-ries', 'Doanh nhân khởi nghiệp Thung lũng Silicon, người sáng lập phương pháp luận Khởi Nghiệp Tinh Gọn (The Lean Startup).', 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?auto=format&fit=crop&w=400&q=80');

-- --------------------------------------------------------------------
-- 5. CÂY DANH MỤC ĐA CẤP (CATEGORIES: 5 GỐC + 12 CON)
-- --------------------------------------------------------------------
INSERT INTO categories (id, parent_id, name, slug, description, display_order, is_active) VALUES
-- Danh mục cấp 1 (Gốc)
(1, NULL, 'Sách Kinh Tế', 'sach-kinh-te', 'Kho tàng kiến thức quản trị kinh doanh, marketing, đầu tư tài chính và khởi nghiệp thực chiến.', 1, 1),
(2, NULL, 'Sách Văn Học', 'sach-van-hoc', 'Những tuyệt tác văn học kinh điển Việt Nam và thế giới, tiểu thuyết lãng mạn và trinh thám đặc sắc.', 2, 1),
(3, NULL, 'Sách Thiếu Nhi', 'sach-thieu-nhi', 'Truyện tranh vui nhộn, cổ tích nuôi dưỡng tâm hồn và bách khoa tri thức cho các bạn nhỏ.', 3, 1),
(4, NULL, 'Công Nghệ Thông Tin', 'sach-cong-nghe-thong-tin', 'Tài liệu lập trình chuyên sâu, kiến trúc hệ thống, cơ sở dữ liệu và trí tuệ nhân tạo (AI/Data).', 4, 1),
(5, NULL, 'Sách Kỹ Năng Sống', 'sach-ky-nang-song', 'Rèn luyện tư duy, quản trị cảm xúc, nghệ thuật giao tiếp và thói quen để làm chủ cuộc đời.', 5, 1),

-- Danh mục cấp 2 (Con của Sách Kinh Tế)
(6, 1, 'Quản Trị - Lãnh Đạo', 'quan-tri-lanh-dao', 'Phương pháp điều hành doanh nghiệp, thuật lãnh đạo và chiến lược xây dựng tổ chức tinh gọn.', 1, 1),
(7, 1, 'Marketing - Bán Hàng', 'marketing-ban-hang', 'Nghệ thuật thấu hiểu khách hàng, tiếp thị số, xây dựng thương hiệu cá nhân và doanh nghiệp.', 2, 1),
(8, 1, 'Tài Chính & Đầu Tư', 'tai-chinh-dau-tu', 'Quản lý tài chính cá nhân, đầu tư chứng khoán, bất động sản và tự do tài chính bền vững.', 3, 1),

-- Danh mục cấp 2 (Con của Sách Văn Học)
(9, 2, 'Văn Học Việt Nam', 'van-hoc-viet-nam', 'Những trang văn bất hủ của các đại thụ văn đàn Việt Nam qua nhiều thế hệ.', 1, 1),
(10, 2, 'Văn Học Nước Ngoài', 'van-hoc-nuoc-ngoai', 'Các tác phẩm văn chương kinh điển thế giới đạt giải thưởng Nobel, Booker và Pulitzer.', 2, 1),
(11, 2, 'Tiểu Thuyết & Trinh Thám', 'tieu-thuyet-trinh-tham', 'Những câu chuyện ly kỳ, giật gân, phá án hóc búa và viễn tưởng lôi cuốn người đọc đến trang cuối.', 3, 1),

-- Danh mục cấp 2 (Con của Sách Thiếu Nhi)
(12, 3, 'Truyện Tranh & Cổ Tích', 'truyen-tranh-co-tich', 'Những câu chuyện phiêu lưu diệu kỳ kích thích trí tưởng tượng và bài học làm người đầu đời.', 1, 1),
(13, 3, 'Bách Khoa Tri Thức Cho Bé', 'bach-khoa-tri-thuc-cho-be', 'Giải đáp vạn câu hỏi vì sao về vũ trụ, động thực vật và khoa học thường thức quanh ta.', 2, 1),

-- Danh mục cấp 2 (Con của CNTT)
(14, 4, 'Lập Trình & Thiết Kế Phần Mềm', 'lap-trinh-thiet-ke-phan-mem', 'Best practices về Clean Code, Design Patterns, DevOps và kiến trúc Microservices.', 1, 1),
(15, 4, 'Trí Tuệ Nhân Tạo & Dữ Liệu', 'tri-tue-nhan-tao-du-lieu', 'Nền tảng Machine Learning, Deep Learning, Big Data và kỹ nghệ Prompt Engineering.', 2, 1),

-- Danh mục cấp 2 (Con của Kỹ Năng Sống)
(16, 5, 'Phát Triển Bản Thân', 'phat-trien-ban-than', 'Xây dựng thói quen tốt, quản lý thời gian hiệu quả và khai phóng tiềm năng cá nhân.', 1, 1),
(17, 5, 'Tâm Lý Học Ứng Dụng', 'tam-ly-hoc-ung-dung', 'Khám phá bí mật não bộ, hành vi con người và tư duy phản biện trong kỷ nguyên thông tin.', 2, 1);

-- --------------------------------------------------------------------
-- 6. DANH SÁCH 20 ĐẦU SÁCH CHI TIẾT (BOOKS - KÈM GIÁ VỐN COST_PRICE)
-- --------------------------------------------------------------------
INSERT INTO books (id, publisher_id, title, slug, isbn, sku, description, preview_file_url, preview_content, original_price, sale_price, cost_price, stock_quantity, pages, cover_type, dimensions, weight, publication_year, status, view_count, sold_count) VALUES
(1, 3, 'Đắc Nhân Tâm (How to Win Friends and Influence People)', 'dac-nhan-tam', '9786045842881', 'BOK-DNT-01', 'Đắc Nhân Tâm là cuốn sách kinh điển về nghệ thuật đối nhân xử thế, thu phục lòng người.', 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf', 'Chương 1: Muốn lấy mật thì đừng phá tổ ong. Hãy lắng nghe và thấu hiểu người khác.', 86000.00, 68000.00, 45000.00, 150, 320, 'paperback', '14.5 x 20.5 cm', 350, 2023, 'published', 1250, 1),
(2, 3, 'Quẳng Gánh Lo Đi Và Vui Sống', 'quang-ganh-lo-di-va-vui-song', '9786045842997', 'BOK-QGL-02', 'Cuốn sách mang đến lời khuyên thực tế giúp giải tỏa lo âu trong cuộc sống.', 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf', 'Chương 1: Hãy sống trong những ngăn kín của từng ngày một.', 98000.00, 79000.00, 52000.00, 80, 336, 'paperback', '14.5 x 20.5 cm', 370, 2022, 'published', 840, 1),
(3, 1, 'Mắt Biếc', 'mat-biec', '9786041074125', 'BOK-MB-03', 'Tiểu thuyết lãng mạn buồn và đẹp nhất của nhà văn Nguyễn Nhật Ánh.', 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf', 'Tôi gửi tình yêu cho mùa hè, nhưng mùa hè không giữ nổi...', 110000.00, 88000.00, 60000.00, 120, 298, 'paperback', '13 x 20 cm', 310, 2023, 'published', 2100, 0),
(4, 1, 'Cho Tôi Xin Một Vé Đi Tuổi Thơ', 'cho-toi-xin-mot-ve-di-tuoi-tho', '9786041074132', 'BOK-VT-04', 'Chuyến tàu kỳ diệu đưa bạn quay trở về những ngày tháng ngây ngô tuổi thơ.', 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf', 'Một ngày nọ, chúng tôi quyết định đặt lại tên cho thế giới...', 85000.00, 68000.00, 46000.00, 95, 212, 'paperback', '13 x 20 cm', 250, 2022, 'published', 1650, 1),
(5, 1, 'Dạy Con Làm Giàu (Rich Dad Poor Dad - Tập 1)', 'day-con-lam-giau-tap-1', '9786041123456', 'BOK-DCLG-05', 'Cuốn sách tài chính cá nhân số một thế giới phân biệt Tiêu sản và Tài sản.', 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf', 'Bài học 1: Người giàu không làm việc vì tiền, họ bắt tiền làm việc vì họ.', 125000.00, 99000.00, 68000.00, 200, 384, 'paperback', '14 x 20.5 cm', 420, 2023, 'published', 3200, 1),
(6, 1, 'Thấu Hiểu Tiếp Thị Từ A Đến Z', 'thau-hieu-tiep-thi-tu-a-den-z', '9786041167890', 'BOK-PKTT-06', '80 khái niệm cốt lõi định hình nền tiếp thị đương đại của GS. Philip Kotler.', 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf', 'Quảng cáo là lời cam kết uy tín thương hiệu đối với tâm trí khách hàng.', 145000.00, 119000.00, 80000.00, 65, 272, 'hardcover', '15 x 23 cm', 480, 2022, 'published', 780, 1),
(7, 4, 'Nhà Giả Kim (The Alchemist)', 'nha-gia-kim', '9786045638210', 'BOK-NGK-07', 'Hành trình tìm kho báu của chàng chăn cừu Santiago qua sa mạc Sahara.', 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf', 'Khi bạn khao khát một điều gì đó, cả vũ trụ sẽ hợp lực giúp bạn đạt được.', 79000.00, 63000.00, 42000.00, 250, 228, 'paperback', '13 x 20.5 cm', 260, 2023, 'published', 4500, 1),
(8, 4, 'Rừng Na Uy (Norwegian Wood)', 'rung-na-uy', '9786045638999', 'BOK-RNU-08', 'Kiệt tác làm rung động hàng triệu trái tim tuổi trẻ của Haruki Murakami.', 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf', 'Tôi đã ba mươi bảy tuổi, và lúc ấy tôi đang ngồi trên chiếc Boeing 747...', 165000.00, 135000.00, 90000.00, 45, 550, 'paperback', '14 x 20.5 cm', 560, 2021, 'published', 1890, 0),
(9, 5, '1984 - Bản Dịch Hoàn Chỉnh', '1984-ban-dich-hoan-chinh', '9786047743210', 'BOK-1984-09', 'Tiểu thuyết phản địa đàng vĩ đại của George Orwell.', 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf', 'Đó là một ngày tháng Tư lạnh lẽo và quang đãng, đồng hồ điểm mười ba tiếng...', 120000.00, 96000.00, 65000.00, 70, 390, 'paperback', '14 x 20.5 cm', 430, 2023, 'published', 960, 0),
(10, 2, 'Hoàng Tử Bé (Bản Màu Đặc Biệt)', 'hoang-tu-be-ban-mau-dac-biet', '9786042187654', 'BOK-HTB-10', 'Bài học thuần khiết về tình yêu và trách nhiệm của Antoine de Saint-Exupéry.', 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf', 'Người ta chỉ nhìn rõ được bằng trái tim. Những gì cốt lõi nhất thì vô hình...', 65000.00, 52000.00, 35000.00, 180, 108, 'hardcover', '19 x 26 cm', 380, 2023, 'published', 2800, 0),
(11, 2, 'Doraemon - Tuyển Tập Tranh Truyện Màu (Tập 1)', 'doraemon-tuyen-tap-tranh-truyen-mau-tap-1', '9786042188999', 'BOK-DRM-11', 'Chú mèo máy thông minh đến từ tương lai cùng chiếc túi bảo bối thần kỳ.', 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf', 'Mục lục: 1. Từ tương lai. 2. Chong chóng tre. 3. Chiếc gương dối trá...', 45000.00, 39000.00, 25000.00, 300, 160, 'paperback', '13 x 18 cm', 200, 2023, 'published', 5600, 0),
(12, 2, 'Bách Khoa Tri Thức Dành Cho Trẻ Em: Vũ Trụ & Trái Đất', 'bach-khoa-tri-thuc-tre-em-vu-tru-trai-dat', '9786042189111', 'BOK-BKTT-12', 'Đại bách khoa minh họa 3D giải đáp vạn câu hỏi vì sao về vũ trụ cho trẻ nhỏ.', 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf', 'Mặt Trời - Khối plasma khổng lồ cung cấp năng lượng cho toàn hành tinh...', 180000.00, 149000.00, 98000.00, 55, 240, 'hardcover', '21 x 28.5 cm', 850, 2022, 'published', 620, 0),
(13, 6, 'Clean Code: A Handbook of Agile Software Craftsmanship', 'clean-code-ma-sach', '9780132350884', 'BOK-CC-13', 'Kinh thánh của mọi lập trình viên chuyên nghiệp do Uncle Bob chắp bút.', 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf', 'Quy tắc Trại Hướng Đạo: Luôn để lại bãi cắm trại sạch hơn lúc tìm thấy nó.', 280000.00, 235000.00, 150000.00, 85, 464, 'paperback', '16 x 24 cm', 680, 2023, 'published', 2400, 1),
(14, 6, 'Clean Architecture: Kiến Trúc Phần Mềm Chuẩn', 'clean-architecture-kien-truc-phan-mem', '9780134494166', 'BOK-CA-14', 'Cấu trúc kiến trúc phần mềm hướng tới khả năng bảo trì độc lập.', 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf', 'Kiến trúc phần mềm xoay quanh nghiệp vụ (Use Cases) của hệ thống.', 295000.00, 250000.00, 160000.00, 60, 432, 'paperback', '16 x 24 cm', 650, 2022, 'published', 1540, 1),
(15, 5, 'Designing Data-Intensive Applications: Thiết Kế Ứng Dụng Chịu Tải Cao', 'designing-data-intensive-applications', '9781449373320', 'BOK-DDIA-15', 'Tác phẩm bậc thầy về thiết kế hệ thống phân tán chịu tải hàng triệu người dùng.', 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf', 'Ba trụ cột cốt lõi: Reliability, Scalability và Maintainability.', 390000.00, 339000.00, 210000.00, 40, 616, 'hardcover', '18 x 25 cm', 950, 2023, 'published', 1980, 1),
(16, 7, 'Học Máy Cơ Bản & AI (Machine Learning Yearning)', 'hoc-may-co-ban-va-ai', '9786048891024', 'BOK-MLY-16', 'Chiến lược xây dựng và tối ưu hóa dự án Trí Tuệ Nhân Tạo của GS. Andrew Ng.', 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf', 'Chẩn đoán lỗi mô hình giúp tránh lãng phí nhiều tháng phát triển.', 220000.00, 185000.00, 120000.00, 75, 350, 'paperback', '16 x 24 cm', 520, 2023, 'published', 1120, 0),
(17, 5, 'Atomic Habits - Thay Đổi Tí Hon, Hiệu Quả Bất Ngờ', 'atomic-habits-thay-doi-ti-hon', '9786047781234', 'BOK-AH-17', 'Cuốn sách rèn luyện thói quen bán chạy nhất thế giới của James Clear.', 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf', 'Quy tắc 1%: Tiến bộ 1% mỗi ngày trong 1 năm, bạn sẽ giỏi hơn gấp 37 lần.', 189000.00, 149000.00, 105000.00, 190, 328, 'paperback', '14 x 20.5 cm', 390, 2023, 'published', 4200, 0),
(18, 5, 'Tư Duy Nhanh Và Chậm (Thinking, Fast and Slow)', 'tu-duy-nhanh-va-cham', '9786047734567', 'BOK-TFAS-18', 'Công trình nghiên cứu đoạt giải Nobel về hai hệ thống tư duy của con người.', 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf', 'Hệ thống 1 hoạt động tự động; Hệ thống 2 đòi hỏi nỗ lực có chủ ý.', 260000.00, 210000.00, 140000.00, 85, 610, 'paperback', '15 x 24 cm', 720, 2022, 'published', 1780, 1),
(19, 4, 'Chí Phèo & Những Tác Phẩm Chọn Lọc', 'chi-pheo-va-tuyen-tap-hien-thuc', '9786049543210', 'BOK-CP-19', 'Tuyển tập truyện ngắn hiện thực xuất sắc nhất của nhà văn Nam Cao.', 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf', 'Hắn vừa đi vừa chửi. Bao giờ cũng thế, cứ rượu xong là hắn chửi...', 75000.00, 59000.00, 40000.00, 110, 260, 'paperback', '13 x 20.5 cm', 280, 2021, 'published', 1450, 0),
(20, 6, 'Khởi Nghiệp Tinh Gọn (The Lean Startup)', 'khoi-nghiep-tinh-gon', '9786045849876', 'BOK-TLS-20', 'Mô hình Build - Measure - Learn và MVP thay đổi tư duy khởi nghiệp toàn cầu.', 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf', 'Khởi nghiệp là một kỷ luật quản trị khoa học có thể kiểm chứng được.', 168000.00, 135000.00, 92000.00, 90, 380, 'paperback', '14.5 x 20.5 cm', 450, 2023, 'published', 1620, 1);

-- --------------------------------------------------------------------
-- 7. LIÊN KẾT SÁCH - TÁC GIẢ (BOOK_AUTHORS)
-- --------------------------------------------------------------------
INSERT INTO book_authors (book_id, author_id, role) VALUES
(1, 1, 'Tác giả chính'),
(2, 1, 'Tác giả chính'),
(3, 2, 'Tác giả chính'),
(4, 2, 'Tác giả chính'),
(5, 4, 'Tác giả chính'),
(6, 3, 'Tác giả chính'),
(7, 14, 'Tác giả chính'),
(8, 5, 'Tác giả chính'),
(9, 6, 'Tác giả chính'),
(10, 7, 'Tác giả chính'),
(11, 8, 'Tác giả chính'),
(12, 7, 'Đồng tác giả'),
(13, 9, 'Tác giả chính'),
(14, 9, 'Tác giả chính'),
(15, 10, 'Tác giả chính'),
(16, 11, 'Tác giả chính'),
(17, 12, 'Tác giả chính'),
(18, 13, 'Tác giả chính'),
(19, 15, 'Tác giả chính'),
(20, 16, 'Tác giả chính');

-- --------------------------------------------------------------------
-- 8. LIÊN KẾT SÁCH - DANH MỤC (BOOK_CATEGORIES)
-- --------------------------------------------------------------------
INSERT INTO book_categories (book_id, category_id) VALUES
-- Sách Kỹ Năng Sống
(1, 5), (1, 16),
(2, 5), (2, 17),
(17, 5), (17, 16),
(18, 5), (18, 17),

-- Sách Văn Học
(3, 2), (3, 9),
(4, 2), (4, 9),
(7, 2), (7, 10),
(8, 2), (8, 10),
(9, 2), (9, 11),
(19, 2), (19, 9),

-- Sách Kinh Tế
(5, 1), (5, 8),
(6, 1), (6, 7),
(20, 1), (20, 6),

-- Sách Thiếu Nhi
(10, 3), (10, 12),
(11, 3), (11, 12),
(12, 3), (12, 13),

-- Sách Công Nghệ Thông Tin
(13, 4), (13, 14),
(14, 4), (14, 14),
(15, 4), (15, 14),
(16, 4), (16, 15);

-- --------------------------------------------------------------------
-- 9. HÌNH ẢNH BÌA SÁCH THỰC TẾ (BOOK_IMAGES) - LINK UNSPLASH HD CHUẨN ĐẸP
-- --------------------------------------------------------------------
INSERT INTO book_images (id, book_id, image_url, is_primary, sort_order) VALUES
(1, 1, 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=800&q=80', 1, 1),
(2, 2, 'https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&w=800&q=80', 1, 1),
(3, 3, 'https://images.unsplash.com/photo-1497633762265-9d179a990aa6?auto=format&fit=crop&w=800&q=80', 1, 1),
(4, 4, 'https://images.unsplash.com/photo-1543002588-bfa74002ed7e?auto=format&fit=crop&w=800&q=80', 1, 1),
(5, 5, 'https://images.unsplash.com/photo-1553729459-efe14ef6055d?auto=format&fit=crop&w=800&q=80', 1, 1),
(6, 6, 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=800&q=80', 1, 1),
(7, 7, 'https://images.unsplash.com/photo-1516979187457-637abb4f9353?auto=format&fit=crop&w=800&q=80', 1, 1),
(8, 8, 'https://images.unsplash.com/photo-1476275466078-4007374efbbe?auto=format&fit=crop&w=800&q=80', 1, 1),
(9, 9, 'https://images.unsplash.com/photo-1541963463532-d68292c34b19?auto=format&fit=crop&w=800&q=80', 1, 1),
(10, 10, 'https://images.unsplash.com/photo-1518373714866-3f1478910cc0?auto=format&fit=crop&w=800&q=80', 1, 1),
(11, 11, 'https://images.unsplash.com/photo-1578632767115-351597cf2477?auto=format&fit=crop&w=800&q=80', 1, 1),
(12, 12, 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=800&q=80', 1, 1),
(13, 13, 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?auto=format&fit=crop&w=800&q=80', 1, 1),
(14, 14, 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=800&q=80', 1, 1),
(15, 15, 'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?auto=format&fit=crop&w=800&q=80', 1, 1),
(16, 16, 'https://images.unsplash.com/photo-1620712943543-bcc4688e7485?auto=format&fit=crop&w=800&q=80', 1, 1),
(17, 17, 'https://images.unsplash.com/photo-1499750310107-5fef28a66643?auto=format&fit=crop&w=800&q=80', 1, 1),
(18, 18, 'https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?auto=format&fit=crop&w=800&q=80', 1, 1),
(19, 19, 'https://images.unsplash.com/photo-1457369804613-52c61a468e7d?auto=format&fit=crop&w=800&q=80', 1, 1),
(20, 20, 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=800&q=80', 1, 1);

-- --------------------------------------------------------------------
-- 10. MÃ KHUYẾN MÃI & VOUCHER GIẢM GIÁ (COUPONS)
-- Khớp đầy đủ các chương trình khuyến mãi trên Client & Admin
-- --------------------------------------------------------------------
INSERT INTO coupons (id, code, discount_type, discount_value, min_order_value, max_discount_amount, usage_limit, used_count, start_date, end_date, is_active) VALUES
(1, 'BOOKSTORE20', 'fixed_amount', 20000.00, 150000.00, NULL, 500, 42, '2026-01-01 00:00:00', '2026-12-31 23:59:59', 1),
(2, 'FREESHIP', 'fixed_amount', 25000.00, 200000.00, 25000.00, 1000, 158, '2026-01-01 00:00:00', '2026-12-31 23:59:59', 1),
(3, 'SALE10', 'percentage', 10.00, 200000.00, 50000.00, 300, 85, '2026-01-01 00:00:00', '2026-12-31 23:59:59', 1),
(4, 'VIPBOOK50K', 'fixed_amount', 50000.00, 350000.00, 50000.00, 100, 34, '2026-01-01 00:00:00', '2026-12-31 23:59:59', 1),
(5, 'WELCOME15', 'percentage', 15.00, 120000.00, 40000.00, 500, 112, '2026-01-01 00:00:00', '2026-12-31 23:59:59', 1),
(6, 'BOOKLOVER30', 'fixed_amount', 30000.00, 250000.00, 30000.00, 250, 49, '2026-01-01 00:00:00', '2026-12-31 23:59:59', 1),
(7, 'TECH2026', 'percentage', 20.00, 300000.00, 80000.00, 150, 67, '2026-01-01 00:00:00', '2026-12-31 23:59:59', 1),
(8, 'TRIAN15', 'percentage', 15.00, 100000.00, 30000.00, 100, 100, '2026-01-01 00:00:00', '2026-02-01 00:00:00', 0);

-- --------------------------------------------------------------------
-- 11. ĐƠN HÀNG MẪU ĐA TRẠNG THÁI (ORDERS)
-- Gồm: pending, confirmed, processing, shipping, completed, cancelled
-- Phục vụ cả Quản lý đơn Admin và Lịch sử đơn Client
-- --------------------------------------------------------------------
INSERT INTO orders (id, order_code, user_id, coupon_id, recipient_name, recipient_phone, shipping_address, subtotal, shipping_fee, discount_amount, total_amount, payment_method, payment_status, order_status, customer_notes, cancelled_reason, shipped_at, delivery_issue_reported, delivery_issue_reason, delivery_issue_reported_at, admin_delivery_note, created_at, updated_at) VALUES
(1, 'ORD-20261028-001', 2, 1, 'Nguyễn Văn Khách Hàng', '0987654321', '123 Đường Lê Lợi, Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh', 303000.00, 0.00, 20000.00, 283000.00, 'vnpay', 'paid', 'completed', 'Vui lòng giao hàng giờ hành chính, gọi điện trước khi đến.', NULL, '2026-10-26 08:00:00', b'0', NULL, NULL, NULL, '2026-10-25 09:15:00', '2026-10-27 16:30:00'),
(2, 'ORD-20261028-002', 2, NULL, 'Nguyễn Văn Khách Hàng', '0987654321', 'Tòa nhà Landmark 81, 720A Điện Biên Phủ, Phường 22, Quận Bình Thạnh, TP. Hồ Chí Minh', 237000.00, 25000.00, 0.00, 262000.00, 'cod', 'unpaid', 'shipping', 'Gửi lễ tân tòa nhà Landmark 81 nếu không liên lạc được.', NULL, '2026-10-28 08:00:00', b'0', NULL, NULL, NULL, '2026-10-27 10:20:00', '2026-10-28 08:00:00'),
(3, 'ORD-20261028-003', 5, 3, 'Nguyễn Văn An', '0912345678', 'Số 45 Đường Duy Tân, Tòa nhà FPT Cầu Giấy, Phường Dịch Vọng, Quận Cầu Giấy, Hà Nội', 589000.00, 0.00, 50000.00, 539000.00, 'momo', 'paid', 'processing', 'Đóng bọc màng co và chèn xốp bóng khí cẩn thận giúp mình nhé.', NULL, NULL, b'0', NULL, NULL, NULL, '2026-10-28 08:30:00', '2026-10-28 09:00:00'),
(4, 'ORD-20261028-004', 6, 2, 'Trần Thị Mai', '0987654322', 'Số 88 Đường Bạch Đằng, Phường Thạch Thang, Quận Hải Châu, Đà Nẵng', 218000.00, 25000.00, 25000.00, 218000.00, 'manual_bank', 'paid', 'confirmed', 'Đã chuyển khoản VietQR qua tài khoản MBBank ghi chú ORD-20261028-004.', NULL, NULL, b'0', NULL, NULL, NULL, '2026-10-28 11:15:00', '2026-10-28 11:45:00'),
(5, 'ORD-20261028-005', 7, NULL, 'Lê Hoàng Long', '0903112233', 'Số 12 Đường Hai Bà Trưng, Bến Ninh Kiều, Phường Tân An, Quận Ninh Kiều, Cần Thơ', 91000.00, 20000.00, 0.00, 111000.00, 'cod', 'unpaid', 'pending', 'Giao hàng buổi chiều sau 17h.', NULL, NULL, b'0', NULL, NULL, NULL, '2026-10-28 14:00:00', '2026-10-28 14:00:00'),
(6, 'ORD-20261028-006', 2, NULL, 'Nguyễn Văn Khách Hàng', '0987654321', '123 Đường Lê Lợi, Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh', 185000.00, 25000.00, 0.00, 210000.00, 'manual_bank', 'unpaid', 'pending', 'Đang chờ chuyển khoản ngân hàng qua mã VietQR.', NULL, NULL, b'0', NULL, NULL, NULL, '2026-10-28 15:30:00', '2026-10-28 15:30:00'),
(7, 'ORD-20261028-007', 8, 4, 'Vũ Thị Hương', '0934567890', 'Số 250 Đường Nguyễn Văn Cừ, Phường Bồ Đề, Quận Long Biên, Hà Nội', 424000.00, 0.00, 50000.00, 374000.00, 'vnpay', 'paid', 'completed', 'Giao nhanh, sách rất đẹp và nguyên vẹn.', NULL, '2026-10-25 09:00:00', b'0', NULL, NULL, NULL, '2026-10-24 14:00:00', '2026-10-26 15:30:00'),
(8, 'ORD-20261028-008', 9, NULL, 'Phạm Minh Đức', '0977889900', 'Số 120 Đường Nguyễn Thị Minh Khai, Phường Võ Thị Sáu, Quận 3, TP. Hồ Chí Minh', 131000.00, 25000.00, 0.00, 156000.00, 'cod', 'paid', 'completed', 'Đã nhận đủ hàng và thanh toán tiền mặt cho shipper.', NULL, '2026-10-24 10:00:00', b'0', NULL, NULL, NULL, '2026-10-23 16:20:00', '2026-10-25 11:00:00'),
(9, 'ORD-20261028-009', 2, NULL, 'Nguyễn Văn Khách Hàng', '0987654321', '123 Đường Lê Lợi, Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh', 231000.00, 25000.00, 0.00, 256000.00, 'cod', 'unpaid', 'cancelled', 'Khách đổi ý muốn đặt lại sang địa chỉ văn phòng làm việc.', 'Khách hàng yêu cầu hủy đơn để thay đổi địa chỉ nhận hàng.', NULL, b'0', NULL, NULL, NULL, '2026-10-26 09:00:00', '2026-10-26 10:15:00'),
(10, 'ORD-20261028-010', 5, NULL, 'Nguyễn Văn An', '0912345678', 'Số 45 Đường Duy Tân, Tòa nhà FPT Cầu Giấy, Phường Dịch Vọng, Quận Cầu Giấy, Hà Nội', 149000.00, 25000.00, 0.00, 174000.00, 'zalopay', 'refunded', 'cancelled', 'Đơn hàng mua sách thiếu nhi tặng cháu gái.', 'Sách tạm thời hết hàng tại kho Hà Nội, hệ thống đã hoàn tiền tự động về ví ZaloPay.', NULL, b'0', NULL, NULL, NULL, '2026-10-22 18:00:00', '2026-10-23 09:30:00');

-- --------------------------------------------------------------------
-- 12. CHI TIẾT SẢN PHẨM TRONG ĐƠN HÀNG (ORDER_ITEMS)
-- --------------------------------------------------------------------
INSERT INTO order_items (id, order_id, book_id, book_title, sku, price, quantity, total_price) VALUES
-- Đơn hàng 1
(1, 1, 1, 'Đắc Nhân Tâm (How to Win Friends and Influence People)', 'BOK-DNT-01', 68000.00, 1, 68000.00),
(2, 1, 13, 'Clean Code: A Handbook of Agile Software Craftsmanship', 'BOK-CC-13', 235000.00, 1, 235000.00),

-- Đơn hàng 2
(3, 2, 3, 'Mắt Biếc', 'BOK-MB-03', 88000.00, 1, 88000.00),
(4, 2, 17, 'Atomic Habits - Thay Đổi Tí Hon, Hiệu Quả Bất Ngờ', 'BOK-AH-17', 149000.00, 1, 149000.00),

-- Đơn hàng 3
(5, 3, 14, 'Clean Architecture: Kiến Trúc Phần Mềm Chuẩn', 'BOK-CA-14', 250000.00, 1, 250000.00),
(6, 3, 15, 'Designing Data-Intensive Applications: Thiết Kế Ứng Dụng Chịu Tải Cao', 'BOK-DDIA-15', 339000.00, 1, 339000.00),

-- Đơn hàng 4
(7, 4, 5, 'Dạy Con Làm Giàu (Rich Dad Poor Dad - Tập 1)', 'BOK-DCLG-05', 99000.00, 1, 99000.00),
(8, 4, 6, 'Thấu Hiểu Tiếp Thị Từ A Đến Z', 'BOK-PKTT-06', 119000.00, 1, 119000.00),

-- Đơn hàng 5
(9, 5, 10, 'Hoàng Tử Bé (Bản Màu Đặc Biệt)', 'BOK-HTB-10', 52000.00, 1, 52000.00),
(10, 5, 11, 'Doraemon - Tuyển Tập Tranh Truyện Màu (Tập 1)', 'BOK-DRM-11', 39000.00, 1, 39000.00),

-- Đơn hàng 6
(11, 6, 16, 'Học Máy Cơ Bản & AI (Machine Learning Yearning)', 'BOK-MLY-16', 185000.00, 1, 185000.00),

-- Đơn hàng 7
(12, 7, 2, 'Quẳng Gánh Lo Đi Và Vui Sống', 'BOK-QGL-02', 79000.00, 1, 79000.00),
(13, 7, 18, 'Tư Duy Nhanh Và Chậm (Thinking, Fast and Slow)', 'BOK-TFAS-18', 210000.00, 1, 210000.00),
(14, 7, 20, 'Khởi Nghiệp Tinh Gọn (The Lean Startup)', 'BOK-TLS-20', 135000.00, 1, 135000.00),

-- Đơn hàng 8
(15, 8, 4, 'Cho Tôi Xin Một Vé Đi Tuổi Thơ', 'BOK-VT-04', 68000.00, 1, 68000.00),
(16, 8, 7, 'Nhà Giả Kim (The Alchemist)', 'BOK-NGK-07', 63000.00, 1, 63000.00),

-- Đơn hàng 9
(17, 9, 8, 'Rừng Na Uy (Norwegian Wood)', 'BOK-RNU-08', 135000.00, 1, 135000.00),
(18, 9, 9, '1984 - Bản Dịch Hoàn Chỉnh', 'BOK-1984-09', 96000.00, 1, 96000.00),

-- Đơn hàng 10
(19, 10, 12, 'Bách Khoa Tri Thức Dành Cho Trẻ Em: Vũ Trụ & Trái Đất', 'BOK-BKTT-12', 149000.00, 1, 149000.00);

-- --------------------------------------------------------------------
-- 13. GIAO DỊCH THANH TOÁN (PAYMENT_TRANSACTIONS)
-- Khớp với trang Quản lý Giao Dịch Admin (TransactionManagePage)
-- --------------------------------------------------------------------
INSERT INTO payment_transactions (id, order_id, transaction_code, gateway, amount, status, response_payload, paid_at, created_at) VALUES
(1, 1, 'TXN-VNP-20261025-9821', 'vnpay', 283000.00, 'successful', '{"vnp_ResponseCode": "00", "vnp_BankCode": "NCB", "vnp_BankTranNo": "VNP14892019", "vnp_CardType": "ATM", "vnp_OrderInfo": "Thanh toan don hang ORD-20261028-001", "vnp_PayDate": "20261025091600"}', '2026-10-25 09:16:00', '2026-10-25 09:15:00'),
(2, 3, 'TXN-MOMO-20261028-7712', 'momo', 539000.00, 'successful', '{"partnerCode": "MOMO_BOOKSTORE", "orderId": "ORD-20261028-003", "amount": 539000, "transId": 2398410293, "resultCode": 0, "message": "Successful", "payType": "qr"}', '2026-10-28 08:32:15', '2026-10-28 08:30:00'),
(3, 4, 'TXN-VIETQR-20261028-1102', 'manual_bank', 218000.00, 'successful', '{"gateway": "VietQR MBBank", "accountNumber": "999988886666", "transferAmount": 218000, "content": "ORD20261028004 TRAN THI MAI THANH TOAN", "referenceNumber": "FT26300188291039"}', '2026-10-28 11:30:00', '2026-10-28 11:15:00'),
(4, 7, 'TXN-VNP-20261024-8841', 'vnpay', 374000.00, 'successful', '{"vnp_ResponseCode": "00", "vnp_BankCode": "VCB", "vnp_BankTranNo": "VNP14899988", "vnp_CardType": "VISA", "vnp_OrderInfo": "Thanh toan don hang ORD-20261028-007"}', '2026-10-24 14:02:10', '2026-10-24 14:00:00'),
(5, 10, 'TXN-ZALO-20261022-9012', 'zalopay', 174000.00, 'refunded', '{"zp_trans_id": 9920194, "return_code": 1, "return_message": "Giao dich da hoan tien tu dong vao vi do het hang", "refund_amount": 174000}', '2026-10-22 18:05:00', '2026-10-22 18:00:00');

-- --------------------------------------------------------------------
-- 14. ĐÁNH GIÁ & PHẢN HỒI CỦA ĐỘC GIẢ (REVIEWS)
-- Phục vụ cả trang Chi tiết Sách Client và trang Quản lý Đánh giá Admin
-- --------------------------------------------------------------------
INSERT INTO reviews (id, book_id, user_id, order_id, rating, comment, is_verified_purchase, status, created_at) VALUES
(1, 1, 2, 1, 5, 'Cuốn sách tuyệt vời đã thay đổi cách nhìn và tư duy giao tiếp của tôi trong công việc cũng như đời sống!', 1, 'approved', '2026-10-27 17:00:00'),
(2, 3, 2, 2, 5, 'Văn phong của chú Nguyễn Nhật Ánh lúc nào cũng mượt mà, sâu lắng. Đọc xong cảm giác bồi hồi khôn nguôi.', 1, 'approved', '2026-10-27 18:30:00'),
(3, 5, 6, 4, 5, 'Tư duy tài chính khai sáng. Cực kỳ đáng đọc cho các bạn trẻ mới ra trường đi làm để xây dựng nền tảng tài sản vững chắc.', 1, 'approved', '2026-10-28 12:00:00'),
(4, 13, 2, 1, 5, 'Clean Code là cuốn sách bắt buộc phải đọc cho mọi dev. Giúp code chuẩn chỉ, dễ đọc và dễ bảo trì hơn rất nhiều!', 1, 'approved', '2026-10-27 19:00:00'),
(5, 17, 2, 2, 5, 'Atomic Habits quá hay! Thực sự áp dụng được ngay vào cuộc sống hàng ngày từ việc dậy sớm rèn luyện và đọc sách.', 1, 'approved', '2026-10-28 09:30:00'),
(6, 14, 5, 3, 5, 'Kiến trúc phần mềm chuẩn mực từ tác giả Uncle Bob. Sách in đẹp, giấy xịn, giao hàng nhanh.', 1, 'approved', '2026-10-28 10:00:00'),
(7, 15, 5, 3, 5, 'Cuốn sách kinh điển về hệ thống phân tán và cơ sở dữ liệu lớn. Khuyến nghị cho mọi Senior Software Engineer!', 1, 'approved', '2026-10-28 10:30:00'),
(8, 7, 9, 8, 5, 'Khi bạn khao khát một điều gì đó, cả vũ trụ sẽ hợp lực giúp bạn đạt được. Tác phẩm truyền cảm hứng sống mãnh liệt!', 1, 'approved', '2026-10-25 14:00:00'),
(9, 4, 9, 8, 5, 'Một vé trở về tuổi thơ êm đềm với những trò nghịch ngợm ngây ngô. Cười ra nước mắt!', 1, 'approved', '2026-10-25 15:00:00'),
(10, 10, 7, 5, 5, 'Bản in màu của Hoàng Tử Bé cực kỳ đẹp mắt, tranh minh họa sắc nét. Mua làm quà tặng người yêu rất hợp lý.', 1, 'approved', '2026-10-28 16:00:00'),
(11, 11, 7, 5, 5, 'Doraemon thì luôn là huyền thoại rồi, tranh truyện màu đọc rất thích mắt.', 1, 'approved', '2026-10-28 16:30:00'),
(12, 18, 8, 7, 4, 'Sách hơi hàn lâm và dày nhưng nội dung thì tuyệt đỉnh về tâm lý học hành vi.', 1, 'approved', '2026-10-26 16:00:00'),
(13, 20, 8, 7, 5, 'Phương pháp luận Lean Startup giúp đội ngũ mình tiết kiệm được rất nhiều thời gian và tiền bạc thử nghiệm sản phẩm mới.', 1, 'approved', '2026-10-26 17:00:00'),
(14, 2, 8, 7, 4, 'Giọng văn ấm áp và những phương pháp cụ thể để quẳng gánh lo âu và mỉm cười mỗi ngày.', 1, 'approved', '2026-10-26 18:00:00'),
(15, 6, 6, 4, 4, 'Sách cô đọng 80 khái niệm cốt lõi của marketing hiện đại rất dễ tiếp cận.', 1, 'approved', '2026-10-28 13:00:00'),
(16, 8, 2, 9, 3, 'Chất lượng giấy khá tốt nhưng bản dịch một vài chỗ hơi khó cảm thụ.', 0, 'pending', '2026-10-28 17:00:00'),
(17, 9, 5, NULL, 2, 'Giao hàng bị cấn góc bìa sách một chút, mong nhà sách đóng gói cẩn thận hơn lần sau.', 0, 'rejected', '2026-10-27 11:00:00');

-- --------------------------------------------------------------------
-- 15. DANH SÁCH YÊU THÍCH (WISHLISTS)
-- --------------------------------------------------------------------
INSERT INTO wishlists (user_id, book_id, created_at) VALUES
(2, 1, NOW()),
(2, 3, NOW()),
(2, 7, NOW()),
(2, 13, NOW()),
(2, 17, NOW()),
(5, 14, NOW()),
(5, 15, NOW()),
(5, 16, NOW()),
(6, 5, NOW()),
(6, 6, NOW()),
(8, 20, NOW());

-- --------------------------------------------------------------------
-- 16. NHÀ CUNG CẤP & ĐỐI TÁC XUẤT BẢN (suppliers)
-- --------------------------------------------------------------------
INSERT INTO suppliers (id, code, name, contact_name, phone, email, address, tax_code, status, debt_amount, note) VALUES
(1, 'SUP-TRE', 'Công Ty TNHH MTV Nhà Xuất Bản Trẻ', 'Nguyễn Thị Thu', '02839316289', 'kinhdoanh@nxbtre.com.vn', '161B Lý Chính Thắng, Phường 7, Quận 3, TP. Hồ Chí Minh', '0300527317', 'active', 28500000.00, 'Đối tác phân phối chiến lược sách văn học & kinh tế'),
(2, 'SUP-FAHASA', 'Công Ty Cổ Phần Phát Hành Sách TP.HCM (Fahasa)', 'Trần Văn Hưng', '02838225446', 'sales@fahasa.com.vn', '60-62 Lê Lợi, Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh', '0301121054', 'active', 0.00, 'Tổng kho phân phối sỉ sách quốc văn và ngoại văn lớn nhất'),
(3, 'SUP-FIRSTNEWS', 'Công Ty Văn Hóa Sáng Tạo Trí Việt (First News)', 'Lê Hữu Phúc', '02838227979', 'triviet@firstnews.com.vn', '11H Nguyễn Thị Minh Khai, Quận 1, TP. Hồ Chí Minh', '0302324901', 'active', 15400000.00, 'Độc quyền các đầu sách Đắc Nhân Tâm, Hạt Giống Tâm Hồn'),
(4, 'SUP-KIMDONG', 'Nhà Xuất Bản Kim Đồng - Chi Nhánh Miền Nam', 'Phạm Minh Trang', '02839390236', 'cskh@nxbkimdong.com.vn', '248 Cống Quỳnh, Phường Phạm Ngũ Lão, Quận 1, TP. Hồ Chí Minh', '0100110822', 'active', 0.00, 'Nhà cung cấp truyện tranh thiếu nhi và bách khoa tri thức'),
(5, 'SUP-NHANAM', 'Công Ty Cổ Phần Văn Hóa & Truyền Thông Nhã Nam', 'Hoàng Bảo Ngọc', '02435146875', 'contact@nhanam.vn', '59 Đỗ Quang, Trung Hòa, Cầu Giấy, Hà Nội', '0101684990', 'active', 8200000.00, 'Đơn vị phát hành sách văn học dịch và tiểu thuyết kinh điển')
ON DUPLICATE KEY UPDATE name = VALUES(name), debt_amount = VALUES(debt_amount);

-- --------------------------------------------------------------------
-- 17. PHIẾU NHẬP KHO CHUẨN DOANH NGHIỆP (purchase_orders)
-- --------------------------------------------------------------------
INSERT INTO purchase_orders (id, receipt_code, supplier_id, creator_id, approver_id, status, total_products, total_items, subtotal_amount, discount_rate, discount_amount, tax_amount, total_amount, payment_status, paid_amount, payment_method, note, received_at, created_at) VALUES
(1, 'PNK-202610-0001', 3, 1, 1, 'completed', 3, 430, 26950000.00, 5.00, 1347500.00, 0.00, 25602500.00, 'paid', 25602500.00, 'bank_transfer', 'Đợt nhập bổ sung sách bán chạy Quý 4/2026 từ First News', NOW() - INTERVAL 15 DAY, NOW() - INTERVAL 16 DAY),
(2, 'PNK-202611-0002', 1, 1, NULL, 'pending_approval', 2, 215, 12690000.00, 0.00, 0.00, 0.00, 12690000.00, 'unpaid', 0.00, 'credit_term', 'Đơn đặt hàng văn học Nguyễn Nhật Ánh bổ sung kệ sách tháng 11', NULL, NOW() - INTERVAL 1 DAY)
ON DUPLICATE KEY UPDATE status = VALUES(status), total_amount = VALUES(total_amount);

-- --------------------------------------------------------------------
-- 18. CHI TIẾT SÁCH TRÊN PHIẾU NHẬP KHO (purchase_order_items)
-- --------------------------------------------------------------------
INSERT INTO purchase_order_items (purchase_order_id, book_id, quantity, import_price, discount_rate, total_price, note) VALUES
(1, 1, 150, 45000.00, 0.00, 6750000.00, 'Đắc Nhân Tâm - 150 cuốn nguyên đai nguyên kiện'),
(1, 5, 200, 68000.00, 0.00, 13600000.00, 'Dạy Con Làm Giàu Tập 1 - 200 cuốn'),
(1, 13, 80, 150000.00, 10.00, 10800000.00, 'Clean Code - 80 cuốn (chiết khấu thêm 10% sự kiện IT)'),
(2, 3, 120, 60000.00, 0.00, 7200000.00, 'Mắt Biếc - Bản in mới 2026'),
(2, 4, 95, 46000.00, 0.00, 4370000.00, 'Cho Tôi Xin Một Vé Đi Tuổi Thơ')
ON DUPLICATE KEY UPDATE quantity = VALUES(quantity), total_price = VALUES(total_price);

-- --------------------------------------------------------------------
-- 19. SỔ NHẬT KÝ BIẾN ĐỘNG KHO (inventory_movements)
-- --------------------------------------------------------------------
INSERT INTO inventory_movements (book_id, movement_type, reference_type, reference_id, reference_code, quantity_change, previous_stock, remaining_stock, unit_cost, performed_by, note, created_at) VALUES
(1, 'PURCHASE_RECEIPT', 'PURCHASE_ORDER', 1, 'PNK-202610-0001', 150, 0, 150, 45000.00, 1, 'Nhập hàng từ First News theo phiếu PNK-202610-0001', NOW() - INTERVAL 15 DAY),
(5, 'PURCHASE_RECEIPT', 'PURCHASE_ORDER', 1, 'PNK-202610-0001', 200, 0, 200, 68000.00, 1, 'Nhập hàng từ First News theo phiếu PNK-202610-0001', NOW() - INTERVAL 15 DAY),
(13, 'PURCHASE_RECEIPT', 'PURCHASE_ORDER', 1, 'PNK-202610-0001', 85, 0, 85, 150000.00, 1, 'Nhập hàng từ NXB Tổng Hợp theo phiếu PNK-202610-0001', NOW() - INTERVAL 15 DAY),
(1, 'SALE_EXPORT', 'ORDER', 1, 'ORD-20261028-001', -1, 150, 149, 45000.00, NULL, 'Tự động trừ tồn kho khi đơn hàng được duyệt thanh toán', NOW() - INTERVAL 3 DAY),
(1, 'INVENTORY_AUDIT_ADJUSTMENT', 'INVENTORY_AUDIT', NULL, 'AUDIT-20261031', +1, 149, 150, 45000.00, 1, 'Điều chỉnh cân kho sau đợt kiểm kê cuối tháng 10/2026', NOW() - INTERVAL 1 DAY);

-- --------------------------------------------------------------------
-- 20. NHẬT KÝ THAO TÁC QUẢN TRỊ & HÀNH VI HỆ THỐNG (user_activity_logs)
-- --------------------------------------------------------------------
INSERT INTO user_activity_logs (user_id, session_id, ip_address, user_agent, role, action_type, target_id, metadata, created_at) VALUES
-- Nhật ký Quản trị viên (Admin Audit Trail)
(1, 'sess_admin_master', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Admin/1.0', 'admin', 'LOGIN_ADMIN', NULL, '{"action": "Đăng nhập cổng quản trị hệ thống", "ip": "127.0.0.1"}', NOW() - INTERVAL 24 HOUR),
(1, 'sess_admin_master', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Admin/1.0', 'admin', 'APPROVE_PURCHASE_ORDER', 1, '{"receipt_code": "PNK-202610-0001", "supplier": "NXB Trẻ", "total_amount": 9000000, "status": "completed"}', NOW() - INTERVAL 16 HOUR),
(1, 'sess_admin_master', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Admin/1.0', 'admin', 'UNBAN_IP', NULL, '{"target_ip": "113.190.234.12", "action": "Mở khóa truy cập IP"}', NOW() - INTERVAL 10 HOUR),
(1, 'sess_admin_master', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Admin/1.0', 'admin', 'CREATE_COUPON', 1, '{"coupon_code": "SALE20K", "discount_value": 20000, "min_order": 150000}', NOW() - INTERVAL 8 HOUR),
(1, 'sess_admin_master', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Admin/1.0', 'admin', 'PERMANENT_BAN_IP', NULL, '{"target_ip": "192.168.1.99", "reason": "Tấn công spam vượt ngưỡng bảo mật"}', NOW() - INTERVAL 2 HOUR),
(1, 'sess_admin_master', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Admin/1.0', 'admin', 'CREATE_SUPPLIER', 5, '{"supplier_code": "SUP-NHANAM", "supplier_name": "Công Ty Cổ Phần Văn Hóa & Truyền Thông Nhã Nam"}', NOW() - INTERVAL 1 HOUR),

-- Nhật ký Nhân viên (Staff Audit Trail)
(2, 'sess_staff_001', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Staff/1.0', 'staff', 'APPROVE_ORDER', 1, '{"order_code": "ORD-20261028-001", "recipient": "Nguyễn Văn A", "status": "confirmed"}', NOW() - INTERVAL 6 HOUR),
(2, 'sess_staff_001', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Staff/1.0', 'staff', 'UPDATE_BOOK_STOCK', 1, '{"book_title": "Đắc Nhân Tâm", "added_quantity": 50, "new_stock": 98}', NOW() - INTERVAL 4 HOUR),
(2, 'sess_staff_001', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Staff/1.0', 'staff', 'CREATE_PURCHASE_ORDER', 2, '{"receipt_code": "PNK-202611-0002", "supplier": "Fahasa", "total_amount": 2500000, "status": "pending_approval"}', NOW() - INTERVAL 50 MINUTE),

-- Nhật ký Khách hàng (Customer & Guest Behavior)
(3, 'sess_cust_002', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)', 'customer', 'VIEW_BOOK', 1, '{"path": "/books/dac-nhan-tam", "dwell_seconds": 45}', NOW() - INTERVAL 2 DAY),
(3, 'sess_cust_002', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)', 'customer', 'SEARCH', NULL, '{"keyword": "kinh tế học", "results_count": 8}', NOW() - INTERVAL 2 DAY),
(3, 'sess_cust_002', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)', 'customer', 'PREVIEW_SAMPLE', 1, '{"pages_read": 12}', NOW() - INTERVAL 2 DAY),
(3, 'sess_cust_002', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)', 'customer', 'ADD_TO_CART', 1, '{"price": 88000, "quantity": 1}', NOW() - INTERVAL 1 DAY),
(3, 'sess_cust_002', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)', 'customer', 'PURCHASE_SUCCESS', 1, '{"order_code": "ORD-20261028-01", "total": 88000}', NOW() - INTERVAL 18 HOUR);

-- Chụp snapshot giá vốn (cost_price) cho các dòng order_items mẫu
UPDATE order_items oi
JOIN books b ON b.id = oi.book_id
SET oi.cost_price = b.cost_price
WHERE oi.cost_price IS NULL;

-- --------------------------------------------------------------------
-- KÍCH HOẠT LẠI KIỂM TRA RÀNG BUỘC KHÓA NGOẠI
-- --------------------------------------------------------------------
SET FOREIGN_KEY_CHECKS = 1;

-- ====================================================================
-- KẾT THÚC SEED DATA HOÀN TOÀN TỰ ĐỘNG VÀ ĐẦY ĐỦ
-- ====================================================================
