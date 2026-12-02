-- ====================================================================
-- DATABASE SCHEMA: WEBSITE BÁN SÁCH TRỰC TUYẾN (BOOKSTORE)
-- Hệ quản trị cơ sở dữ liệu: MySQL 8.0+
-- Bảng mã: utf8mb4 / Collation: utf8mb4_unicode_ci
-- ====================================================================

DROP DATABASE IF EXISTS bookstore_db;
CREATE DATABASE bookstore_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE bookstore_db;

-- --------------------------------------------------------------------
-- 1. PHÂN HỆ NGƯỜI DÙNG & TÀI KHOẢN (USERS & AUTHENTICATION)
-- --------------------------------------------------------------------

CREATE TABLE users (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(150) NOT NULL,
    email VARCHAR(191) NOT NULL UNIQUE,
    phone VARCHAR(20) NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('customer', 'staff', 'admin') NOT NULL DEFAULT 'customer',
    status ENUM('active', 'inactive', 'banned') NOT NULL DEFAULT 'active',
    avatar_url VARCHAR(255) NULL,
    email_verified_at TIMESTAMP NULL,
    remember_token VARCHAR(500) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_users_role (role),
    INDEX idx_users_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE user_addresses (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT UNSIGNED NOT NULL,
    recipient_name VARCHAR(100) NOT NULL,
    recipient_phone VARCHAR(20) NOT NULL,
    province VARCHAR(100) NOT NULL,
    district VARCHAR(100) NOT NULL,
    ward VARCHAR(100) NOT NULL,
    street_address VARCHAR(255) NOT NULL,
    is_default TINYINT(1) NOT NULL DEFAULT 0,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_user_addresses_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_addresses_user (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------------------
-- 2. PHÂN HỆ DANH MỤC, TÁC GIẢ, NHÀ XUẤT BẢN & SÁCH (CATALOG)
-- --------------------------------------------------------------------

CREATE TABLE categories (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    parent_id BIGINT UNSIGNED NULL,
    name VARCHAR(150) NOT NULL,
    slug VARCHAR(160) NOT NULL UNIQUE,
    description TEXT NULL,
    display_order INT NOT NULL DEFAULT 0,
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_categories_parent FOREIGN KEY (parent_id) REFERENCES categories(id) ON DELETE SET NULL,
    INDEX idx_categories_parent (parent_id),
    INDEX idx_categories_order (display_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE authors (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    slug VARCHAR(160) NOT NULL UNIQUE,
    biography TEXT NULL,
    avatar_url VARCHAR(255) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE publishers (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    code VARCHAR(50) NULL UNIQUE,
    description TEXT NULL,
    website VARCHAR(255) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE books (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    publisher_id BIGINT UNSIGNED NOT NULL,
    title VARCHAR(255) NOT NULL,
    slug VARCHAR(255) NOT NULL UNIQUE,
    isbn VARCHAR(20) NULL UNIQUE,
    sku VARCHAR(64) NOT NULL UNIQUE,
    description LONGTEXT NULL,
    preview_file_url VARCHAR(500) NULL, -- Đường dẫn file PDF/EPUB đọc thử sách trên Cloud S3/Firebase
    preview_content LONGTEXT NULL, -- Nội dung trích đoạn đọc thử dạng text hoặc JSON mục lục
    original_price DECIMAL(12, 2) NOT NULL,
    sale_price DECIMAL(12, 2) NOT NULL,
    cost_price DECIMAL(12, 2) NOT NULL DEFAULT 0.00, -- Giá vốn nhập hàng bình quân phục vụ tính lợi nhuận gộp (COGS)
    stock_quantity INT UNSIGNED NOT NULL DEFAULT 0,
    pages INT UNSIGNED NULL,
    cover_type ENUM('paperback', 'hardcover') NOT NULL DEFAULT 'paperback',
    dimensions VARCHAR(50) NULL,
    weight INT UNSIGNED NULL, -- tính theo gram phục vụ tính phí ship
    publication_year INT NULL,
    status ENUM('draft', 'published', 'out_of_stock', 'hidden') NOT NULL DEFAULT 'draft',
    view_count BIGINT UNSIGNED NOT NULL DEFAULT 0,
    sold_count BIGINT UNSIGNED NOT NULL DEFAULT 0,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_books_publisher FOREIGN KEY (publisher_id) REFERENCES publishers(id) ON DELETE RESTRICT,
    INDEX idx_books_prices (sale_price),
    INDEX idx_books_status (status),
    FULLTEXT INDEX ftx_books_title_desc (title, description)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE book_authors (
    book_id BIGINT UNSIGNED NOT NULL,
    author_id BIGINT UNSIGNED NOT NULL,
    role VARCHAR(50) NOT NULL DEFAULT 'Tác giả',
    PRIMARY KEY (book_id, author_id),
    CONSTRAINT fk_ba_book FOREIGN KEY (book_id) REFERENCES books(id) ON DELETE CASCADE,
    CONSTRAINT fk_ba_author FOREIGN KEY (author_id) REFERENCES authors(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE book_categories (
    book_id BIGINT UNSIGNED NOT NULL,
    category_id BIGINT UNSIGNED NOT NULL,
    PRIMARY KEY (book_id, category_id),
    CONSTRAINT fk_bc_book FOREIGN KEY (book_id) REFERENCES books(id) ON DELETE CASCADE,
    CONSTRAINT fk_bc_category FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE book_images (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    book_id BIGINT UNSIGNED NOT NULL,
    image_url VARCHAR(255) NOT NULL,
    is_primary TINYINT(1) NOT NULL DEFAULT 0,
    sort_order INT NOT NULL DEFAULT 0,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_images_book FOREIGN KEY (book_id) REFERENCES books(id) ON DELETE CASCADE,
    INDEX idx_images_book (book_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------------------
-- 3. PHÂN HỆ GIỎ HÀNG & MÃ KHUYẾN MÃI (CART & COUPONS)
-- --------------------------------------------------------------------

CREATE TABLE coupons (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    code VARCHAR(50) NOT NULL UNIQUE,
    discount_type ENUM('percentage', 'fixed_amount') NOT NULL,
    discount_value DECIMAL(12, 2) NOT NULL,
    min_order_value DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    max_discount_amount DECIMAL(12, 2) NULL,
    usage_limit INT UNSIGNED NULL,
    used_count INT UNSIGNED NOT NULL DEFAULT 0,
    start_date DATETIME NOT NULL,
    end_date DATETIME NOT NULL,
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_coupons_code (code),
    INDEX idx_coupons_dates (start_date, end_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE carts (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT UNSIGNED NULL UNIQUE,
    session_id VARCHAR(100) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_carts_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_carts_session (session_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE cart_items (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    cart_id BIGINT UNSIGNED NOT NULL,
    book_id BIGINT UNSIGNED NOT NULL,
    quantity INT UNSIGNED NOT NULL DEFAULT 1,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_ci_cart FOREIGN KEY (cart_id) REFERENCES carts(id) ON DELETE CASCADE,
    CONSTRAINT fk_ci_book FOREIGN KEY (book_id) REFERENCES books(id) ON DELETE CASCADE,
    UNIQUE KEY uq_cart_book (cart_id, book_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------------------
-- 4. PHÂN HỆ ĐƠN HÀNG & THANH TOÁN (ORDERS & TRANSACTIONS)
-- --------------------------------------------------------------------

CREATE TABLE orders (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    order_code VARCHAR(32) NOT NULL UNIQUE,
    user_id BIGINT UNSIGNED NULL,
    coupon_id BIGINT UNSIGNED NULL,
    recipient_name VARCHAR(100) NOT NULL,
    recipient_phone VARCHAR(20) NOT NULL,
    shipping_address VARCHAR(500) NOT NULL,
    subtotal DECIMAL(12, 2) NOT NULL,
    shipping_fee DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    discount_amount DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    total_amount DECIMAL(12, 2) NOT NULL,
    payment_method ENUM('cod', 'vnpay', 'momo', 'zalopay', 'manual_bank') NOT NULL DEFAULT 'cod',
    payment_status ENUM('unpaid', 'paid', 'refunded') NOT NULL DEFAULT 'unpaid',
    order_status ENUM('pending', 'confirmed', 'processing', 'shipping', 'completed', 'cancelled') NOT NULL DEFAULT 'pending',
    customer_notes TEXT NULL,
    cancelled_reason VARCHAR(255) NULL,
    shipped_at DATETIME NULL,
    delivery_issue_reported BIT(1) NOT NULL DEFAULT b'0',
    delivery_issue_reason VARCHAR(255) NULL,
    delivery_issue_reported_at DATETIME NULL,
    admin_delivery_note VARCHAR(255) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_orders_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
    CONSTRAINT fk_orders_coupon FOREIGN KEY (coupon_id) REFERENCES coupons(id) ON DELETE SET NULL,
    INDEX idx_orders_code (order_code),
    INDEX idx_orders_user_id (user_id),
    INDEX idx_orders_order_status (order_status),
    INDEX idx_orders_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE order_items (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    order_id BIGINT UNSIGNED NOT NULL,
    book_id BIGINT UNSIGNED NULL,
    book_title VARCHAR(255) NOT NULL,
    sku VARCHAR(64) NOT NULL,
    price DECIMAL(12, 2) NOT NULL,
    cost_price DECIMAL(12, 2) NULL,
    quantity INT UNSIGNED NOT NULL,
    total_price DECIMAL(12, 2) NOT NULL,
    CONSTRAINT fk_oi_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
    CONSTRAINT fk_oi_book FOREIGN KEY (book_id) REFERENCES books(id) ON DELETE SET NULL,
    INDEX idx_oi_order_id (order_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE payment_transactions (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    order_id BIGINT UNSIGNED NOT NULL,
    transaction_code VARCHAR(100) NULL,
    gateway ENUM('vnpay', 'momo', 'zalopay', 'manual_bank') NOT NULL,
    amount DECIMAL(12, 2) NOT NULL,
    status ENUM('pending', 'successful', 'failed', 'refunded') NOT NULL DEFAULT 'pending',
    response_payload JSON NULL,
    paid_at TIMESTAMP NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_trans_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
    INDEX idx_trans_order_id (order_id),
    INDEX idx_trans_code (transaction_code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------------------
-- 5. PHÂN HỆ ĐÁNH GIÁ & SẢN PHẨM YÊU THÍCH (REVIEWS & WISHLIST)
-- --------------------------------------------------------------------

CREATE TABLE reviews (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    book_id BIGINT UNSIGNED NOT NULL,
    user_id BIGINT UNSIGNED NOT NULL,
    order_id BIGINT UNSIGNED NULL,
    rating TINYINT UNSIGNED NOT NULL CHECK (rating BETWEEN 1 AND 5),
    comment TEXT NULL,
    is_verified_purchase TINYINT(1) NOT NULL DEFAULT 0,
    status ENUM('pending', 'approved', 'rejected') NOT NULL DEFAULT 'approved',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_reviews_book FOREIGN KEY (book_id) REFERENCES books(id) ON DELETE CASCADE,
    CONSTRAINT fk_reviews_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_reviews_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE SET NULL,
    INDEX idx_reviews_book (book_id),
    INDEX idx_reviews_rating (rating)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE wishlists (
    user_id BIGINT UNSIGNED NOT NULL,
    book_id BIGINT UNSIGNED NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id, book_id),
    CONSTRAINT fk_wishlist_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_wishlist_book FOREIGN KEY (book_id) REFERENCES books(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------------------
-- 6. PHÂN HỆ QUẢN LÝ NHẬP KHO & NHÀ CUNG CẤP (WAREHOUSE & INVENTORY MANAGEMENT)
-- --------------------------------------------------------------------

CREATE TABLE suppliers (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    code VARCHAR(50) NOT NULL UNIQUE, -- Mã NCC: SUP-TRE, SUP-KIMDONG, SUP-FAHASA
    name VARCHAR(255) NOT NULL,
    contact_name VARCHAR(100) NULL, -- Người đại diện liên hệ
    phone VARCHAR(20) NULL,
    email VARCHAR(191) NULL,
    address VARCHAR(255) NULL,
    tax_code VARCHAR(50) NULL, -- Mã số thuế
    status ENUM('active', 'inactive') NOT NULL DEFAULT 'active',
    debt_amount DECIMAL(14, 2) NOT NULL DEFAULT 0.00, -- Tổng công nợ hiện tại phải trả cho NCC
    note TEXT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_suppliers_code (code),
    INDEX idx_suppliers_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE purchase_orders (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    receipt_code VARCHAR(50) NOT NULL UNIQUE, -- Mã phiếu: PNK-202611-0001
    supplier_id BIGINT UNSIGNED NOT NULL,
    creator_id BIGINT UNSIGNED NOT NULL, -- Người tạo đơn / Nhân viên thu mua
    approver_id BIGINT UNSIGNED NULL, -- Quản lý kho / Người duyệt xác nhận nhập kho
    status ENUM('draft', 'pending_approval', 'completed', 'cancelled') NOT NULL DEFAULT 'draft',
    total_products INT UNSIGNED NOT NULL DEFAULT 0, -- Số đầu sách khác nhau
    total_items INT UNSIGNED NOT NULL DEFAULT 0, -- Tổng số cuốn sách thực nhập
    subtotal_amount DECIMAL(14, 2) NOT NULL DEFAULT 0.00, -- Tổng tiền gốc theo đơn giá nhập
    discount_rate DECIMAL(5, 2) NOT NULL DEFAULT 0.00, -- % Chiết khấu tổng hợp đồng (nếu có)
    discount_amount DECIMAL(14, 2) NOT NULL DEFAULT 0.00, -- Số tiền chiết khấu được giảm
    tax_amount DECIMAL(14, 2) NOT NULL DEFAULT 0.00, -- Thuế VAT đầu vào
    total_amount DECIMAL(14, 2) NOT NULL DEFAULT 0.00, -- Tổng tiền thực tế cần thanh toán
    payment_status ENUM('unpaid', 'partially_paid', 'paid') NOT NULL DEFAULT 'unpaid',
    paid_amount DECIMAL(14, 2) NOT NULL DEFAULT 0.00, -- Số tiền đã thanh toán cho NCC
    payment_method ENUM('cash', 'bank_transfer', 'credit_term') NOT NULL DEFAULT 'bank_transfer',
    note TEXT NULL,
    received_at TIMESTAMP NULL, -- Thời điểm hoàn tất nhập hàng thực tế vào kho
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_po_supplier FOREIGN KEY (supplier_id) REFERENCES suppliers(id) ON DELETE RESTRICT,
    CONSTRAINT fk_po_creator FOREIGN KEY (creator_id) REFERENCES users(id) ON DELETE RESTRICT,
    CONSTRAINT fk_po_approver FOREIGN KEY (approver_id) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_po_receipt_code (receipt_code),
    INDEX idx_po_status (status),
    INDEX idx_po_supplier (supplier_id),
    INDEX idx_po_payment_status (payment_status),
    INDEX idx_po_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE purchase_order_items (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    purchase_order_id BIGINT UNSIGNED NOT NULL,
    book_id BIGINT UNSIGNED NOT NULL,
    quantity INT UNSIGNED NOT NULL, -- Số lượng cuốn sách nhập
    import_price DECIMAL(12, 2) NOT NULL, -- Đơn giá nhập thực tế từ NCC
    discount_rate DECIMAL(5, 2) NOT NULL DEFAULT 0.00, -- % Chiết khấu riêng của đầu sách này
    total_price DECIMAL(14, 2) NOT NULL, -- Thành tiền = quantity * import_price * (1 - discount_rate/100)
    note VARCHAR(255) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_poi_order FOREIGN KEY (purchase_order_id) REFERENCES purchase_orders(id) ON DELETE CASCADE,
    CONSTRAINT fk_poi_book FOREIGN KEY (book_id) REFERENCES books(id) ON DELETE RESTRICT,
    INDEX idx_poi_order (purchase_order_id),
    INDEX idx_poi_book (book_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE inventory_movements (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    book_id BIGINT UNSIGNED NOT NULL,
    movement_type ENUM(
        'PURCHASE_RECEIPT',             -- Nhập hàng từ nhà cung cấp theo phiếu nhập
        'SALE_EXPORT',                  -- Xuất bán cho đơn hàng online của khách
        'CUSTOMER_RETURN',              -- Khách hoàn trả đơn hàng (nhập lại kho)
        'SUPPLIER_RETURN',              -- Xuất trả hàng lỗi/hư hỏng cho nhà cung cấp
        'INVENTORY_AUDIT_ADJUSTMENT',   -- Điều chỉnh số lượng sau đợt kiểm kê định kỳ
        'DAMAGE_DISCARD'                -- Xuất hủy do rách bìa, thấm nước, mối mọt
    ) NOT NULL,
    reference_type VARCHAR(50) NOT NULL, -- 'PURCHASE_ORDER', 'ORDER', 'INVENTORY_AUDIT'
    reference_id BIGINT UNSIGNED NULL,
    reference_code VARCHAR(50) NULL, -- Mã chứng từ đối soát (PNK-202610-001 hoặc ORD-20261028-001)
    quantity_change INT NOT NULL, -- Số lượng thay đổi (+100 hoặc -2)
    previous_stock INT NOT NULL, -- Số tồn trước khi phát sinh biến động
    remaining_stock INT NOT NULL, -- Số tồn sau khi phát sinh biến động
    unit_cost DECIMAL(12, 2) NULL, -- Giá vốn tại thời điểm phát sinh
    performed_by BIGINT UNSIGNED NULL, -- Nhân viên thực hiện thao tác
    note VARCHAR(255) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_im_book FOREIGN KEY (book_id) REFERENCES books(id) ON DELETE CASCADE,
    CONSTRAINT fk_im_user FOREIGN KEY (performed_by) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_im_book (book_id),
    INDEX idx_im_movement_type (movement_type),
    INDEX idx_im_reference_code (reference_code),
    INDEX idx_im_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------------------
-- DỮ LIỆU KHỞI TẠO MẪU (SEED DATA CHI TIẾT)
-- Tham khảo thêm file chuyên biệt: seed_data.sql
-- --------------------------------------------------------------------

SET FOREIGN_KEY_CHECKS = 0;

-- 1. Tài khoản mẫu: Admin & Customer (Mật khẩu: 123456 -> BCrypt)
INSERT INTO users (id, full_name, email, phone, password_hash, role, status, avatar_url, email_verified_at) VALUES
(1, 'Hệ Thống Quản Trị Viên', 'admin@bookstore.com', '0901234567', '$2a$10$Fx2lYSfIBStAHMsFWfvU.u3hiVYQwCtsjeXb6DSH2gHWj7cSC9M6O', 'admin', 'active', 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80', NOW()),
(2, 'Nguyễn Văn Khách Hàng', 'customer@gmail.com', '0987654321', '$2a$10$Fx2lYSfIBStAHMsFWfvU.u3hiVYQwCtsjeXb6DSH2gHWj7cSC9M6O', 'customer', 'active', 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=400&q=80', NOW())
ON DUPLICATE KEY UPDATE password_hash = VALUES(password_hash), role = VALUES(role), status = VALUES(status);

-- 2. Nhà xuất bản
INSERT INTO publishers (id, name, code, description, website) VALUES
(1, 'NXB Trẻ', 'NXBTRE', 'Nhà xuất bản Trẻ chuyên sách văn học, kinh tế, tuổi trẻ hàng đầu Việt Nam.', 'https://www.nxbtre.com.vn'),
(2, 'NXB Kim Đồng', 'NXBKD', 'Nhà xuất bản trực thuộc TW Đoàn TNCS HCM, chuyên sách thiếu nhi, tranh truyện.', 'https://nxbkimdong.com.vn'),
(3, 'First News - Trí Việt', 'FIRSTNEWS', 'Đơn vị xuất bản hàng đầu về sách phát triển bản thân và kỹ năng sống.', 'https://firstnews.com.vn'),
(4, 'NXB Phụ Nữ Việt Nam', 'NXBHNV', 'Nhà xuất bản nổi tiếng với các tiểu thuyết lãng mạn, văn học kinh điển.', 'https://nxbphunu.com.vn'),
(5, 'NXB Thế Giới', 'NXBTHEGIOI', 'Chuyên dịch và phát hành các ấn phẩm tri thức nhân loại, kinh tế quốc tế.', 'https://thegioipublishers.vn'),
(6, 'NXB Tổng Hợp TP.HCM', 'NXBTGH', 'Nhà xuất bản uy tín xuất bản sách công nghệ thông tin và lập trình.', 'https://nxbhcm.com.vn'),
(7, 'NXB Dân Trí', 'NXBDANTRI', 'Xuất bản sách văn hóa, giáo dục và trí tuệ nhân tạo hiện đại.', 'https://nxb-dantri.com.vn')
ON DUPLICATE KEY UPDATE name = VALUES(name), description = VALUES(description);

-- 3. Tác giả
INSERT INTO authors (id, name, slug, biography, avatar_url) VALUES
(1, 'Dale Carnegie', 'dale-carnegie', 'Tác giả nổi tiếng người Mỹ về nghệ thuật giao tiếp và phát triển bản thân.', 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=400&q=80'),
(2, 'Nguyễn Nhật Ánh', 'nguyen-nhat-anh', 'Nhà văn hàng đầu Việt Nam về đề tài thanh thiếu niên tuổi học trò.', 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80'),
(3, 'Philip Kotler', 'philip-kotler', 'Được mệnh danh là cha đẻ của tiếp thị hiện đại thế giới.', 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=400&q=80'),
(4, 'Robert T. Kiyosaki', 'robert-kiyosaki', 'Tác giả bộ sách bán chạy toàn cầu Dạy Con Làm Giàu (Rich Dad Poor Dad).', 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=400&q=80'),
(5, 'Haruki Murakami', 'haruki-murakami', 'Đại văn hào Nhật Bản đương đại, tác giả Rừng Na Uy.', 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=400&q=80'),
(6, 'George Orwell', 'george-orwell', 'Nhà văn lỗi lạc người Anh, tác giả của 1984 và Trại Súc Vật.', 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?auto=format&fit=crop&w=400&q=80'),
(7, 'Antoine de Saint-Exupéry', 'antoine-de-saint-exupery', 'Nhà văn và phi công người Pháp, tác giả kiệt tác Hoàng Tử Bé.', 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&w=400&q=80'),
(8, 'Fujiko F. Fujio', 'fujiko-f-fujio', 'Họa sĩ truyện tranh huyền thoại Nhật Bản, tác giả Doraemon.', 'https://images.unsplash.com/photo-1501196354995-cbb51c65aaea?auto=format&fit=crop&w=400&q=80'),
(9, 'Robert C. Martin (Uncle Bob)', 'robert-c-martin', 'Kỹ sư phần mềm huyền thoại, tác giả Clean Code và Clean Architecture.', 'https://images.unsplash.com/photo-1513956589380-bad6acb9b9d4?auto=format&fit=crop&w=400&q=80'),
(10, 'Martin Kleppmann', 'martin-kleppmann', 'Chuyên gia hệ thống phân tán, tác giả Designing Data-Intensive Applications.', 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80'),
(11, 'Andrew Ng', 'andrew-ng', 'Đồng sáng lập Coursera, giáo sư Stanford tiên phong về AI & Deep Learning.', 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80'),
(12, 'James Clear', 'james-clear', 'Chuyên gia nghiên cứu thói quen cá nhân, tác giả sách Atomic Habits.', 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=400&q=80'),
(13, 'Daniel Kahneman', 'daniel-kahneman', 'Nhà tâm lý học đoạt giải Nobel Kinh tế, tác giả Tư Duy Nhanh Và Chậm.', 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=400&q=80'),
(14, 'Paulo Coelho', 'paulo-coelho', 'Nhà văn trứ danh người Brazil, tác giả Nhà Giả Kim.', 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=400&q=80'),
(15, 'Nam Cao', 'nam-cao', 'Đại diện tiêu biểu nhất của văn học hiện thực phê phán Việt Nam.', 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=400&q=80'),
(16, 'Eric Ries', 'eric-ries', 'Người sáng lập phương pháp luận Khởi Nghiệp Tinh Gọn (The Lean Startup).', 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?auto=format&fit=crop&w=400&q=80')
ON DUPLICATE KEY UPDATE name = VALUES(name), biography = VALUES(biography);

-- 4. Danh mục đa cấp
INSERT INTO categories (id, parent_id, name, slug, description, display_order, is_active) VALUES
(1, NULL, 'Sách Kinh Tế', 'sach-kinh-te', 'Kho tàng kiến thức quản trị kinh doanh, marketing, đầu tư tài chính.', 1, 1),
(2, NULL, 'Sách Văn Học', 'sach-van-hoc', 'Những tuyệt tác văn học kinh điển Việt Nam và thế giới.', 2, 1),
(3, NULL, 'Sách Thiếu Nhi', 'sach-thieu-nhi', 'Truyện tranh, cổ tích và bách khoa tri thức cho các bạn nhỏ.', 3, 1),
(4, NULL, 'Công Nghệ Thông Tin', 'sach-cong-nghe-thong-tin', 'Tài liệu lập trình, kiến trúc hệ thống, cơ sở dữ liệu và AI.', 4, 1),
(5, NULL, 'Sách Kỹ Năng Sống', 'sach-ky-nang-song', 'Rèn luyện tư duy, quản trị cảm xúc và phát triển bản thân.', 5, 1),

(6, 1, 'Quản Trị - Lãnh Đạo', 'quan-tri-lanh-dao', 'Phương pháp điều hành doanh nghiệp và thuật lãnh đạo.', 1, 1),
(7, 1, 'Marketing - Bán Hàng', 'marketing-ban-hang', 'Nghệ thuật thấu hiểu khách hàng và tiếp thị số.', 2, 1),
(8, 1, 'Tài Chính & Đầu Tư', 'tai-chinh-dau-tu', 'Quản lý tài chính cá nhân và đầu tư sinh lời.', 3, 1),

(9, 2, 'Văn Học Việt Nam', 'van-hoc-viet-nam', 'Những trang văn bất hủ của các đại thụ văn đàn Việt Nam.', 1, 1),
(10, 2, 'Văn Học Nước Ngoài', 'van-hoc-nuoc-ngoai', 'Các tác phẩm văn chương kinh điển thế giới đạt giải thưởng lớn.', 2, 1),
(11, 2, 'Tiểu Thuyết & Trinh Thám', 'tieu-thuyet-trinh-tham', 'Truyện trinh thám ly kỳ, giật gân và phá án hóc búa.', 3, 1),

(12, 3, 'Truyện Tranh & Cổ Tích', 'truyen-tranh-co-tich', 'Những câu chuyện phiêu lưu kỳ diệu cho thiếu nhi.', 1, 1),
(13, 3, 'Bách Khoa Tri Thức Cho Bé', 'bach-khoa-tri-thuc-cho-be', 'Giải đáp vạn câu hỏi vì sao về vũ trụ và tự nhiên.', 2, 1),

(14, 4, 'Lập Trình & Thiết Kế Phần Mềm', 'lap-trinh-thiet-ke-phan-mem', 'Best practices về Clean Code, Design Patterns và DevOps.', 1, 1),
(15, 4, 'Trí Tuệ Nhân Tạo & Dữ Liệu', 'tri-tue-nhan-tao-du-lieu', 'Nền tảng Machine Learning, Deep Learning và Big Data.', 2, 1),

(16, 5, 'Phát Triển Bản Thân', 'phat-trien-ban-than', 'Xây dựng thói quen tốt và khai phóng tiềm năng cá nhân.', 1, 1),
(17, 5, 'Tâm Lý Học Ứng Dụng', 'tam-ly-hoc-ung-dung', 'Khám phá bí mật não bộ và tư duy phản biện.', 2, 1)
ON DUPLICATE KEY UPDATE name = VALUES(name), description = VALUES(description);

-- 5. 20 Đầu sách mẫu kèm giá vốn (cost_price) và link đọc thử PDF chuẩn
INSERT INTO books (id, publisher_id, title, slug, isbn, sku, description, preview_file_url, preview_content, original_price, sale_price, cost_price, stock_quantity, pages, cover_type, dimensions, weight, publication_year, status, view_count, sold_count) VALUES
(1, 3, 'Đắc Nhân Tâm (How to Win Friends and Influence People)', 'dac-nhan-tam', '9786045842881', 'BOK-DNT-01', 'Đắc Nhân Tâm là cuốn sách kinh điển về nghệ thuật đối nhân xử thế, thu phục lòng người.', 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf', 'Chương 1: Muốn lấy mật thì đừng phá tổ ong. Hãy lắng nghe và thấu hiểu người khác.', 86000.00, 68000.00, 45000.00, 150, 320, 'paperback', '14.5 x 20.5 cm', 350, 2023, 'published', 1250, 0),
(2, 3, 'Quẳng Gánh Lo Đi Và Vui Sống', 'quang-ganh-lo-di-va-vui-song', '9786045842997', 'BOK-QGL-02', 'Cuốn sách mang đến lời khuyên thực tế giúp giải tỏa lo âu trong cuộc sống.', 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf', 'Chương 1: Hãy sống trong những ngăn kín của từng ngày một.', 98000.00, 79000.00, 52000.00, 80, 336, 'paperback', '14.5 x 20.5 cm', 370, 2022, 'published', 840, 0),
(3, 1, 'Mắt Biếc', 'mat-biec', '9786041074125', 'BOK-MB-03', 'Tiểu thuyết lãng mạn buồn và đẹp nhất của nhà văn Nguyễn Nhật Ánh.', 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf', 'Tôi gửi tình yêu cho mùa hè, nhưng mùa hè không giữ nổi...', 110000.00, 88000.00, 60000.00, 120, 298, 'paperback', '13 x 20 cm', 310, 2023, 'published', 2100, 0),
(4, 1, 'Cho Tôi Xin Một Vé Đi Tuổi Thơ', 'cho-toi-xin-mot-ve-di-tuoi-tho', '9786041074132', 'BOK-VT-04', 'Chuyến tàu kỳ diệu đưa bạn quay trở về những ngày tháng ngây ngô tuổi thơ.', 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf', 'Một ngày nọ, chúng tôi quyết định đặt lại tên cho thế giới...', 85000.00, 68000.00, 46000.00, 95, 212, 'paperback', '13 x 20 cm', 250, 2022, 'published', 1650, 0),
(5, 1, 'Dạy Con Làm Giàu (Rich Dad Poor Dad - Tập 1)', 'day-con-lam-giau-tap-1', '9786041123456', 'BOK-DCLG-05', 'Cuốn sách tài chính cá nhân số một thế giới phân biệt Tiêu sản và Tài sản.', 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf', 'Bài học 1: Người giàu không làm việc vì tiền, họ bắt tiền làm việc vì họ.', 125000.00, 99000.00, 68000.00, 200, 384, 'paperback', '14 x 20.5 cm', 420, 2023, 'published', 3200, 0),
(6, 1, 'Thấu Hiểu Tiếp Thị Từ A Đến Z', 'thau-hieu-tiep-thi-tu-a-den-z', '9786041167890', 'BOK-PKTT-06', '80 khái niệm cốt lõi định hình nền tiếp thị đương đại của GS. Philip Kotler.', 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf', 'Quảng cáo là lời cam kết uy tín thương hiệu đối với tâm trí khách hàng.', 145000.00, 119000.00, 80000.00, 65, 272, 'hardcover', '15 x 23 cm', 480, 2022, 'published', 780, 0),
(7, 4, 'Nhà Giả Kim (The Alchemist)', 'nha-gia-kim', '9786045638210', 'BOK-NGK-07', 'Hành trình tìm kho báu của chàng chăn cừu Santiago qua sa mạc Sahara.', 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf', 'Khi bạn khao khát một điều gì đó, cả vũ trụ sẽ hợp lực giúp bạn đạt được.', 79000.00, 63000.00, 42000.00, 250, 228, 'paperback', '13 x 20.5 cm', 260, 2023, 'published', 4500, 0),
(8, 4, 'Rừng Na Uy (Norwegian Wood)', 'rung-na-uy', '9786045638999', 'BOK-RNU-08', 'Kiệt tác làm rung động hàng triệu trái tim tuổi trẻ của Haruki Murakami.', 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf', 'Tôi đã ba mươi bảy tuổi, và lúc ấy tôi đang ngồi trên chiếc Boeing 747...', 165000.00, 135000.00, 90000.00, 45, 550, 'paperback', '14 x 20.5 cm', 560, 2021, 'published', 1890, 0),
(9, 5, '1984 - Bản Dịch Hoàn Chỉnh', '1984-ban-dich-hoan-chinh', '9786047743210', 'BOK-1984-09', 'Tiểu thuyết phản địa đàng vĩ đại của George Orwell.', 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf', 'Đó là một ngày tháng Tư lạnh lẽo và quang đãng, đồng hồ điểm mười ba tiếng...', 120000.00, 96000.00, 65000.00, 70, 390, 'paperback', '14 x 20.5 cm', 430, 2023, 'published', 960, 0),
(10, 2, 'Hoàng Tử Bé (Bản Màu Đặc Biệt)', 'hoang-tu-be-ban-mau-dac-biet', '9786042187654', 'BOK-HTB-10', 'Bài học thuần khiết về tình yêu và trách nhiệm của Antoine de Saint-Exupéry.', 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf', 'Người ta chỉ nhìn rõ được bằng trái tim. Những gì cốt lõi nhất thì vô hình...', 65000.00, 52000.00, 35000.00, 180, 108, 'hardcover', '19 x 26 cm', 380, 2023, 'published', 2800, 0),
(11, 2, 'Doraemon - Tuyển Tập Tranh Truyện Màu (Tập 1)', 'doraemon-tuyen-tap-tranh-truyen-mau-tap-1', '9786042188999', 'BOK-DRM-11', 'Chú mèo máy thông minh đến từ tương lai cùng chiếc túi bảo bối thần kỳ.', 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf', 'Mục lục: 1. Từ tương lai. 2. Chong chóng tre. 3. Chiếc gương dối trá...', 45000.00, 39000.00, 25000.00, 300, 160, 'paperback', '13 x 18 cm', 200, 2023, 'published', 5600, 0),
(12, 2, 'Bách Khoa Tri Thức Dành Cho Trẻ Em: Vũ Trụ & Trái Đất', 'bach-khoa-tri-thuc-tre-em-vu-tru-trai-dat', '9786042189111', 'BOK-BKTT-12', 'Đại bách khoa minh họa 3D giải đáp vạn câu hỏi vì sao về vũ trụ cho trẻ nhỏ.', 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf', 'Mặt Trời - Khối plasma khổng lồ cung cấp năng lượng cho toàn hành tinh...', 180000.00, 149000.00, 98000.00, 55, 240, 'hardcover', '21 x 28.5 cm', 850, 2022, 'published', 620, 0),
(13, 6, 'Clean Code: A Handbook of Agile Software Craftsmanship', 'clean-code-ma-sach', '9780132350884', 'BOK-CC-13', 'Kinh thánh của mọi lập trình viên chuyên nghiệp do Uncle Bob chắp bút.', 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf', 'Quy tắc Trại Hướng Đạo: Luôn để lại bãi cắm trại sạch hơn lúc tìm thấy nó.', 280000.00, 235000.00, 150000.00, 85, 464, 'paperback', '16 x 24 cm', 680, 2023, 'published', 2400, 0),
(14, 6, 'Clean Architecture: Kiến Trúc Phần Mềm Chuẩn', 'clean-architecture-kien-truc-phan-mem', '9780134494166', 'BOK-CA-14', 'Cấu trúc kiến trúc phần mềm hướng tới khả năng bảo trì độc lập.', 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf', 'Kiến trúc phần mềm xoay quanh nghiệp vụ (Use Cases) của hệ thống.', 295000.00, 250000.00, 160000.00, 60, 432, 'paperback', '16 x 24 cm', 650, 2022, 'published', 1540, 0),
(15, 5, 'Designing Data-Intensive Applications: Thiết Kế Ứng Dụng Chịu Tải Cao', 'designing-data-intensive-applications', '9781449373320', 'BOK-DDIA-15', 'Tác phẩm bậc thầy về thiết kế hệ thống phân tán chịu tải hàng triệu người dùng.', 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf', 'Ba trụ cột cốt lõi: Reliability, Scalability và Maintainability.', 390000.00, 339000.00, 210000.00, 40, 616, 'hardcover', '18 x 25 cm', 950, 2023, 'published', 1980, 0),
(16, 7, 'Học Máy Cơ Bản & AI (Machine Learning Yearning)', 'hoc-may-co-ban-va-ai', '9786048891024', 'BOK-MLY-16', 'Chiến lược xây dựng và tối ưu hóa dự án Trí Tuệ Nhân Tạo của GS. Andrew Ng.', 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf', 'Chẩn đoán lỗi mô hình giúp tránh lãng phí nhiều tháng phát triển.', 220000.00, 185000.00, 120000.00, 75, 350, 'paperback', '16 x 24 cm', 520, 2023, 'published', 1120, 0),
(17, 5, 'Atomic Habits - Thay Đổi Tí Hon, Hiệu Quả Bất Ngờ', 'atomic-habits-thay-doi-ti-hon', '9786047781234', 'BOK-AH-17', 'Cuốn sách rèn luyện thói quen bán chạy nhất thế giới của James Clear.', 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf', 'Quy tắc 1%: Tiến bộ 1% mỗi ngày trong 1 năm, bạn sẽ giỏi hơn gấp 37 lần.', 189000.00, 149000.00, 105000.00, 190, 328, 'paperback', '14 x 20.5 cm', 390, 2023, 'published', 4200, 0),
(18, 5, 'Tư Duy Nhanh Và Chậm (Thinking, Fast and Slow)', 'tu-duy-nhanh-va-cham', '9786047734567', 'BOK-TFAS-18', 'Công trình nghiên cứu đoạt giải Nobel về hai hệ thống tư duy của con người.', 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf', 'Hệ thống 1 hoạt động tự động; Hệ thống 2 đòi hỏi nỗ lực có chủ ý.', 260000.00, 210000.00, 140000.00, 85, 610, 'paperback', '15 x 24 cm', 720, 2022, 'published', 1780, 0),
(19, 4, 'Chí Phèo & Những Tác Phẩm Chọn Lọc', 'chi-pheo-va-tuyen-tap-hien-thuc', '9786049543210', 'BOK-CP-19', 'Tuyển tập truyện ngắn hiện thực xuất sắc nhất của nhà văn Nam Cao.', 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf', 'Hắn vừa đi vừa chửi. Bao giờ cũng thế, cứ rượu xong là hắn chửi...', 75000.00, 59000.00, 40000.00, 110, 260, 'paperback', '13 x 20.5 cm', 280, 2021, 'published', 1450, 0),
(20, 6, 'Khởi Nghiệp Tinh Gọn (The Lean Startup)', 'khoi-nghiep-tinh-gon', '9786045849876', 'BOK-TLS-20', 'Mô hình Build - Measure - Learn và MVP thay đổi tư duy khởi nghiệp toàn cầu.', 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf', 'Khởi nghiệp là một kỷ luật quản trị khoa học có thể kiểm chứng được.', 168000.00, 135000.00, 92000.00, 90, 380, 'paperback', '14.5 x 20.5 cm', 450, 2023, 'published', 1620, 0)
ON DUPLICATE KEY UPDATE title = VALUES(title), original_price = VALUES(original_price), sale_price = VALUES(sale_price), cost_price = VALUES(cost_price), stock_quantity = VALUES(stock_quantity);

-- 6. Liên kết Sách - Tác giả
INSERT INTO book_authors (book_id, author_id, role) VALUES
(1, 1, 'Tác giả chính'), (2, 1, 'Tác giả chính'), (3, 2, 'Tác giả chính'), (4, 2, 'Tác giả chính'),
(5, 4, 'Tác giả chính'), (6, 3, 'Tác giả chính'), (7, 14, 'Tác giả chính'), (8, 5, 'Tác giả chính'),
(9, 6, 'Tác giả chính'), (10, 7, 'Tác giả chính'), (11, 8, 'Tác giả chính'), (12, 7, 'Đồng tác giả'),
(13, 9, 'Tác giả chính'), (14, 9, 'Tác giả chính'), (15, 10, 'Tác giả chính'), (16, 11, 'Tác giả chính'),
(17, 12, 'Tác giả chính'), (18, 13, 'Tác giả chính'), (19, 15, 'Tác giả chính'), (20, 16, 'Tác giả chính')
ON DUPLICATE KEY UPDATE role = VALUES(role);

-- 7. Liên kết Sách - Danh mục
INSERT INTO book_categories (book_id, category_id) VALUES
(1, 5), (1, 16), (2, 5), (2, 17), (17, 5), (17, 16), (18, 5), (18, 17),
(3, 2), (3, 9), (4, 2), (4, 9), (7, 2), (7, 10), (8, 2), (8, 10), (9, 2), (9, 11), (19, 2), (19, 9),
(5, 1), (5, 8), (6, 1), (6, 7), (20, 1), (20, 6),
(10, 3), (10, 12), (11, 3), (11, 12), (12, 3), (12, 13),
(13, 4), (13, 14), (14, 4), (14, 14), (15, 4), (15, 14), (16, 4), (16, 15)
ON DUPLICATE KEY UPDATE category_id = VALUES(category_id);

-- 8. Hình ảnh bìa thực tế
INSERT INTO book_images (book_id, image_url, is_primary, sort_order) VALUES
(1, 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=800&q=80', 1, 1),
(2, 'https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&w=800&q=80', 1, 1),
(3, 'https://images.unsplash.com/photo-1497633762265-9d179a990aa6?auto=format&fit=crop&w=800&q=80', 1, 1),
(4, 'https://images.unsplash.com/photo-1543002588-bfa74002ed7e?auto=format&fit=crop&w=800&q=80', 1, 1),
(5, 'https://images.unsplash.com/photo-1553729459-efe14ef6055d?auto=format&fit=crop&w=800&q=80', 1, 1),
(6, 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=800&q=80', 1, 1),
(7, 'https://images.unsplash.com/photo-1516979187457-637abb4f9353?auto=format&fit=crop&w=800&q=80', 1, 1),
(8, 'https://images.unsplash.com/photo-1476275466078-4007374efbbe?auto=format&fit=crop&w=800&q=80', 1, 1),
(9, 'https://images.unsplash.com/photo-1541963463532-d68292c34b19?auto=format&fit=crop&w=800&q=80', 1, 1),
(10, 'https://images.unsplash.com/photo-1518373714866-3f1478910cc0?auto=format&fit=crop&w=800&q=80', 1, 1),
(11, 'https://images.unsplash.com/photo-1578632767115-351597cf2477?auto=format&fit=crop&w=800&q=80', 1, 1),
(12, 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=800&q=80', 1, 1),
(13, 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?auto=format&fit=crop&w=800&q=80', 1, 1),
(14, 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=800&q=80', 1, 1),
(15, 'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?auto=format&fit=crop&w=800&q=80', 1, 1),
(16, 'https://images.unsplash.com/photo-1620712943543-bcc4688e7485?auto=format&fit=crop&w=800&q=80', 1, 1),
(17, 'https://images.unsplash.com/photo-1499750310107-5fef28a66643?auto=format&fit=crop&w=800&q=80', 1, 1),
(18, 'https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?auto=format&fit=crop&w=800&q=80', 1, 1),
(19, 'https://images.unsplash.com/photo-1457369804613-52c61a468e7d?auto=format&fit=crop&w=800&q=80', 1, 1),
(20, 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=800&q=80', 1, 1)
ON DUPLICATE KEY UPDATE image_url = VALUES(image_url);

-- 9. Đánh giá mẫu
INSERT INTO reviews (book_id, user_id, rating, comment, is_verified_purchase, status) VALUES
(1, 2, 5, 'Cuốn sách tuyệt vời đã thay đổi cách nhìn và tư duy giao tiếp của tôi trong công việc!', 1, 'approved'),
(3, 2, 5, 'Văn phong của chú Ánh lúc nào cũng mượt mà, sâu lắng. Cảm giác bồi hồi khôn nguôi.', 1, 'approved'),
(5, 2, 5, 'Tư duy tài chính khai sáng. Cực kỳ đáng đọc cho các bạn trẻ mới đi làm.', 1, 'approved'),
(13, 2, 5, 'Clean Code là cuốn sách bắt buộc phải đọc cho mọi dev. Giúp code chuẩn chỉ hơn rất nhiều!', 1, 'approved'),
(17, 2, 5, 'Atomic Habits quá hay! Thực sự áp dụng được ngay vào cuộc sống hàng ngày.', 1, 'approved')
ON DUPLICATE KEY UPDATE comment = VALUES(comment);

-- --------------------------------------------------------------------
-- 10. PHÂN HỆ USER TRACKING, RATE LIMITING & CHỐNG SPAM (SECURITY AUDIT)
-- --------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS ip_blacklist (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    ip_address VARCHAR(45) NOT NULL UNIQUE,
    violation_count_today INT NOT NULL DEFAULT 0,
    violation_days_count INT NOT NULL DEFAULT 0,
    ban_status ENUM('none', 'temp_banned', 'permanently_banned') NOT NULL DEFAULT 'none',
    banned_until TIMESTAMP NULL,
    reason VARCHAR(255) NULL,
    last_violation_at TIMESTAMP NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_ip_blacklist_ip (ip_address),
    INDEX idx_ip_blacklist_status (ban_status),
    INDEX idx_ip_blacklist_banned_until (banned_until)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS ip_violations (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    ip_address VARCHAR(45) NOT NULL,
    violation_type VARCHAR(100) NOT NULL DEFAULT 'RATE_LIMIT_EXCEEDED',
    request_count INT NOT NULL DEFAULT 101,
    endpoint VARCHAR(255) NULL,
    http_method VARCHAR(10) NULL,
    user_id BIGINT UNSIGNED NULL,
    user_agent VARCHAR(500) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_ip_violations_ip (ip_address),
    INDEX idx_ip_violations_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS user_activity_logs (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT UNSIGNED NULL,
    session_id VARCHAR(100) NOT NULL,
    ip_address VARCHAR(45) NOT NULL,
    user_agent VARCHAR(500) NULL,
    role ENUM('guest', 'registering', 'customer', 'staff', 'admin') NOT NULL DEFAULT 'guest',
    action_type VARCHAR(100) NOT NULL,
    target_id BIGINT UNSIGNED NULL,
    metadata JSON NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_activity_user_id (user_id),
    INDEX idx_activity_action_type (action_type),
    INDEX idx_activity_ip (ip_address),
    INDEX idx_activity_created_at (created_at),
    CONSTRAINT fk_activity_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Độ giống nhau giữa 2 cuốn sách theo hành vi mua (Jaccard): số khách mua cả A và B / số khách mua A hoặc B.
-- Được RecommendationService tính lại mỗi đêm, dùng cho khối "Người mua sách này cũng mua".
CREATE TABLE IF NOT EXISTS book_similarity (
    book_id BIGINT UNSIGNED NOT NULL,
    similar_book_id BIGINT UNSIGNED NOT NULL,
    co_count INT UNSIGNED NOT NULL,
    score DECIMAL(10, 6) NOT NULL,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (book_id, similar_book_id),
    INDEX idx_similarity_book_score (book_id, score),
    CONSTRAINT fk_similarity_book FOREIGN KEY (book_id) REFERENCES books(id) ON DELETE CASCADE,
    CONSTRAINT fk_similarity_similar FOREIGN KEY (similar_book_id) REFERENCES books(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Thông báo cho trang quản trị (chuông thông báo): đơn mới, khách hủy đơn, sự cố giao hàng,
-- thanh toán VNPay, sách sắp hết / hết hàng, đánh giá thấp. Trạng thái đã đọc dùng chung cho cả đội.
CREATE TABLE IF NOT EXISTS admin_notifications (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    type VARCHAR(30) NOT NULL,
    title VARCHAR(255) NOT NULL,
    message VARCHAR(500) NULL,
    link VARCHAR(255) NULL,
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_admin_notifications_created (created_at),
    INDEX idx_admin_notifications_unread (is_read, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Tin nhắn từ trang "Liên hệ & Góp ý" của khách. status: new / processing / resolved.
-- admin_note là ghi chú nội bộ (khách không thấy), kèm người ghi và thời điểm.
CREATE TABLE IF NOT EXISTS contact_messages (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT UNSIGNED NULL,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL,
    phone VARCHAR(20) NOT NULL,
    topic VARCHAR(50) NOT NULL,
    message TEXT NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'new',
    admin_note TEXT NULL,
    note_updated_by VARCHAR(100) NULL,
    note_updated_at DATETIME NULL,
    ip_address VARCHAR(45) NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_contact_status_created (status, created_at),
    INDEX idx_contact_ip_created (ip_address, created_at),
    CONSTRAINT fk_contact_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Email admin đã gửi trả lời khách từ hệ thống (SMTP)
CREATE TABLE IF NOT EXISTS contact_replies (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    message_id BIGINT UNSIGNED NOT NULL,
    subject VARCHAR(255) NOT NULL,
    body TEXT NOT NULL,
    sent_by VARCHAR(100) NOT NULL,
    sent_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_contact_replies_message (message_id),
    CONSTRAINT fk_contact_reply_message FOREIGN KEY (message_id) REFERENCES contact_messages(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Dữ liệu mẫu kiểm thử hệ thống bảo mật & IP Blacklist
INSERT INTO ip_blacklist (ip_address, violation_count_today, violation_days_count, ban_status, banned_until, reason, last_violation_at) VALUES
('192.168.1.150', 6, 1, 'temp_banned', DATE_ADD(NOW(), INTERVAL 1 DAY), 'Vượt quá 100 req/min quá 5 lần trong ngày', NOW()),
('203.113.152.12', 0, 3, 'permanently_banned', NULL, 'Tự động khóa vĩnh viễn do vi phạm quá 3 ngày', NOW()),
('2001:0db8:85a3:0000:0000:8a2e:0370:7334', 2, 0, 'none', NULL, 'Cảnh báo vi phạm tần suất 2 lần trong ngày', NOW())
ON DUPLICATE KEY UPDATE reason = VALUES(reason);

-- Dữ liệu log hành động mẫu: Cả Khách hàng (Recommendation) và Quản trị viên/Nhân viên (Audit Trail)
INSERT INTO user_activity_logs (user_id, session_id, ip_address, user_agent, role, action_type, target_id, metadata, created_at) VALUES
-- Thao tác của Khách hàng (Customer)
(2, 'sess_demo_001', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)', 'customer', 'VIEW_BOOK', 1, '{"path": "/books/dac-nhan-tam", "dwell_seconds": 45}', NOW() - INTERVAL 2 DAY),
(2, 'sess_demo_001', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)', 'customer', 'SEARCH', NULL, '{"keyword": "kinh tế học", "results_count": 8}', NOW() - INTERVAL 2 DAY),
(2, 'sess_demo_001', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)', 'customer', 'PREVIEW_SAMPLE', 1, '{"pages_read": 12}', NOW() - INTERVAL 2 DAY),
(2, 'sess_demo_001', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)', 'customer', 'ADD_TO_CART', 1, '{"price": 88000, "quantity": 1}', NOW() - INTERVAL 1 DAY),
(2, 'sess_demo_001', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)', 'customer', 'PURCHASE_SUCCESS', 1, '{"order_code": "ORD-20261028-01", "total": 88000}', NOW() - INTERVAL 18 HOUR),
-- Thao tác của Quản trị viên (Admin)
(1, 'sess_admin_master', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Admin/1.0', 'admin', 'LOGIN_ADMIN', NULL, '{"action": "Đăng nhập cổng quản trị hệ thống", "ip": "127.0.0.1"}', NOW() - INTERVAL 24 HOUR),
(1, 'sess_admin_master', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Admin/1.0', 'admin', 'APPROVE_PURCHASE_ORDER', 1, '{"receipt_code": "PNK-202610-0001", "supplier": "NXB Trẻ", "total_amount": 9000000, "status": "completed"}', NOW() - INTERVAL 16 HOUR),
(1, 'sess_admin_master', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Admin/1.0', 'admin', 'UNBAN_IP', NULL, '{"target_ip": "113.190.234.12", "action": "Mở khóa truy cập IP"}', NOW() - INTERVAL 10 HOUR),
(1, 'sess_admin_master', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Admin/1.0', 'admin', 'CREATE_COUPON', 1, '{"coupon_code": "SALE20K", "discount_value": 20000, "min_order": 150000}', NOW() - INTERVAL 8 HOUR),
(1, 'sess_admin_master', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Admin/1.0', 'admin', 'PERMANENT_BAN_IP', NULL, '{"target_ip": "192.168.1.99", "reason": "Tấn công spam vượt ngưỡng bảo mật"}', NOW() - INTERVAL 2 HOUR),
-- Thao tác của Nhân viên (Staff)
(2, 'sess_staff_001', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Staff/1.0', 'staff', 'APPROVE_ORDER', 1, '{"order_code": "ORD-20261028-001", "recipient": "Nguyễn Văn A", "status": "confirmed"}', NOW() - INTERVAL 6 HOUR),
(2, 'sess_staff_001', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Staff/1.0', 'staff', 'UPDATE_BOOK_STOCK', 1, '{"book_title": "Đắc Nhân Tâm", "added_quantity": 50, "new_stock": 98}', NOW() - INTERVAL 4 HOUR),
(2, 'sess_staff_001', '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Staff/1.0', 'staff', 'CREATE_PURCHASE_ORDER', 2, '{"receipt_code": "PNK-202611-0002", "supplier": "Fahasa", "total_amount": 2500000, "status": "pending_approval"}', NOW() - INTERVAL 1 HOUR);

-- --------------------------------------------------------------------
-- 11. DỮ LIỆU MẪU QUẢN LÝ NHẬP KHO & NHÀ CUNG CẤP (ENTERPRISE INVENTORY SEED)
-- --------------------------------------------------------------------

-- 11.1. Danh mục Nhà Cung Cấp
INSERT INTO suppliers (id, code, name, contact_name, phone, email, address, tax_code, status, debt_amount, note) VALUES
(1, 'SUP-TRE', 'Công Ty TNHH MTV Nhà Xuất Bản Trẻ', 'Nguyễn Thị Thu', '02839316289', 'kinhdoanh@nxbtre.com.vn', '161B Lý Chính Thắng, Phường 7, Quận 3, TP. Hồ Chí Minh', '0300527317', 'active', 28500000.00, 'Đối tác phân phối chiến lược sách văn học & kinh tế'),
(2, 'SUP-FAHASA', 'Công Ty Cổ Phần Phát Hành Sách TP.HCM (Fahasa)', 'Trần Văn Hưng', '02838225446', 'sales@fahasa.com.vn', '60-62 Lê Lợi, Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh', '0301121054', 'active', 0.00, 'Tổng kho phân phối sỉ sách quốc văn và ngoại văn lớn nhất'),
(3, 'SUP-FIRSTNEWS', 'Công Ty Văn Hóa Sáng Tạo Trí Việt (First News)', 'Lê Hữu Phúc', '02838227979', 'triviet@firstnews.com.vn', '11H Nguyễn Thị Minh Khai, Quận 1, TP. Hồ Chí Minh', '0302324901', 'active', 15400000.00, 'Độc quyền các đầu sách Đắc Nhân Tâm, Hạt Giống Tâm Hồn'),
(4, 'SUP-KIMDONG', 'Nhà Xuất Bản Kim Đồng - Chi Nhánh Miền Nam', 'Phạm Minh Trang', '02839390236', 'cskh@nxbkimdong.com.vn', '248 Cống Quỳnh, Phường Phạm Ngũ Lão, Quận 1, TP. Hồ Chí Minh', '0100110822', 'active', 0.00, 'Nhà cung cấp truyện tranh thiếu nhi và bách khoa tri thức'),
(5, 'SUP-NHANAM', 'Công Ty Cổ Phần Văn Hóa & Truyền Thông Nhã Nam', 'Hoàng Bảo Ngọc', '02435146875', 'contact@nhanam.vn', '59 Đỗ Quang, Trung Hòa, Cầu Giấy, Hà Nội', '0101684990', 'active', 8200000.00, 'Đơn vị phát hành sách văn học dịch và tiểu thuyết kinh điển')
ON DUPLICATE KEY UPDATE name = VALUES(name), debt_amount = VALUES(debt_amount);

-- 11.2. Phiếu Nhập Kho (Purchase Orders)
-- Phiếu 1: PNK-202610-0001 (Đã hoàn tất nhập kho và thanh toán)
INSERT INTO purchase_orders (id, receipt_code, supplier_id, creator_id, approver_id, status, total_products, total_items, subtotal_amount, discount_rate, discount_amount, tax_amount, total_amount, payment_status, paid_amount, payment_method, note, received_at, created_at) VALUES
(1, 'PNK-202610-0001', 3, 1, 1, 'completed', 3, 430, 26950000.00, 5.00, 1347500.00, 0.00, 25602500.00, 'paid', 25602500.00, 'bank_transfer', 'Đợt nhập bổ sung sách bán chạy Quý 4/2026 từ First News', NOW() - INTERVAL 15 DAY, NOW() - INTERVAL 16 DAY),
-- Phiếu 2: PNK-202611-0002 (Đang chờ thủ kho kiểm đếm thực tế)
(2, 'PNK-202611-0002', 1, 1, NULL, 'pending_approval', 2, 215, 12690000.00, 0.00, 0.00, 0.00, 12690000.00, 'unpaid', 0.00, 'credit_term', 'Đơn đặt hàng văn học Nguyễn Nhật Ánh bổ sung kệ sách tháng 11', NULL, NOW() - INTERVAL 1 DAY)
ON DUPLICATE KEY UPDATE status = VALUES(status), total_amount = VALUES(total_amount);

-- 11.3. Chi Tiết Phiếu Nhập Kho (Purchase Order Items)
-- Chi tiết cho PNK-202610-0001
INSERT INTO purchase_order_items (purchase_order_id, book_id, quantity, import_price, discount_rate, total_price, note) VALUES
(1, 1, 150, 45000.00, 0.00, 6750000.00, 'Đắc Nhân Tâm - 150 cuốn nguyên đai nguyên kiện'),
(1, 5, 200, 68000.00, 0.00, 13600000.00, 'Dạy Con Làm Giàu Tập 1 - 200 cuốn'),
(1, 13, 80, 150000.00, 10.00, 10800000.00, 'Clean Code - 80 cuốn (chiết khấu thêm 10% sự kiện IT)')
ON DUPLICATE KEY UPDATE quantity = VALUES(quantity), total_price = VALUES(total_price);

-- Chi tiết cho PNK-202611-0002
INSERT INTO purchase_order_items (purchase_order_id, book_id, quantity, import_price, discount_rate, total_price, note) VALUES
(2, 3, 120, 60000.00, 0.00, 7200000.00, 'Mắt Biếc - Bản in mới 2026'),
(2, 4, 95, 46000.00, 0.00, 4370000.00, 'Cho Tôi Xin Một Vé Đi Tuổi Thơ')
ON DUPLICATE KEY UPDATE quantity = VALUES(quantity), total_price = VALUES(total_price);

-- 11.4. Sổ Nhật Ký Biến Động Kho (Inventory Movements / Audit Trail)
INSERT INTO inventory_movements (book_id, movement_type, reference_type, reference_id, reference_code, quantity_change, previous_stock, remaining_stock, unit_cost, performed_by, note, created_at) VALUES
-- Nhập kho ban đầu theo PNK-202610-0001
(1, 'PURCHASE_RECEIPT', 'PURCHASE_ORDER', 1, 'PNK-202610-0001', 150, 0, 150, 45000.00, 1, 'Nhập hàng từ First News theo phiếu PNK-202610-0001', NOW() - INTERVAL 15 DAY),
(5, 'PURCHASE_RECEIPT', 'PURCHASE_ORDER', 1, 'PNK-202610-0001', 200, 0, 200, 68000.00, 1, 'Nhập hàng từ First News theo phiếu PNK-202610-0001', NOW() - INTERVAL 15 DAY),
(13, 'PURCHASE_RECEIPT', 'PURCHASE_ORDER', 1, 'PNK-202610-0001', 85, 0, 85, 150000.00, 1, 'Nhập hàng từ NXB Tổng Hợp theo phiếu PNK-202610-0001', NOW() - INTERVAL 15 DAY),
-- Xuất bán cho đơn hàng trực tuyến
(1, 'SALE_EXPORT', 'ORDER', 1, 'ORD-20261028-001', -1, 150, 149, 45000.00, NULL, 'Tự động trừ tồn kho khi đơn hàng được duyệt thanh toán', NOW() - INTERVAL 3 DAY),
-- Kiểm kê phát hiện chênh lệch được điều chỉnh
(1, 'INVENTORY_AUDIT_ADJUSTMENT', 'INVENTORY_AUDIT', NULL, 'AUDIT-20261031', +1, 149, 150, 45000.00, 1, 'Điều chỉnh cân kho sau đợt kiểm kê cuối tháng 10/2026', NOW() - INTERVAL 1 DAY);

SET FOREIGN_KEY_CHECKS = 1;
