package be.web_ban_sach.seeder;

import be.web_ban_sach.entity.*;
import be.web_ban_sach.entity.enums.BookStatus;
import be.web_ban_sach.entity.enums.CoverType;
import be.web_ban_sach.entity.enums.UserRole;
import be.web_ban_sach.entity.enums.UserStatus;
import be.web_ban_sach.repository.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.*;

/**
 * Component khởi tạo dữ liệu mẫu (Seed Data) tự động khi khởi động ứng dụng Spring Boot.
 * Tự động tạo:
 * 1. Tài khoản Admin (admin@bookstore.com / 123456) & Customer (customer@gmail.com / 123456)
 * 2. Danh mục đa cấp 5 ngành chính (Kinh tế, Văn học, Thiếu nhi, CNTT, Kỹ năng sống)
 * 3. Danh sách Nhà xuất bản & Tác giả hàng đầu
 * 4. 20 đầu sách chi tiết với bìa Unsplash HD và link đọc thử PDF mẫu hợp lệ
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class DatabaseSeeder implements CommandLineRunner {

    private final UserRepository userRepository;
    private final PublisherRepository publisherRepository;
    private final AuthorRepository authorRepository;
    private final CategoryRepository categoryRepository;
    private final BookRepository bookRepository;
    private final ReviewRepository reviewRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${app.seed-data:true}")
    private boolean seedDataEnabled;

    private static final String SAMPLE_PDF_URL = "https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf";

    @Override
    @Transactional
    public void run(String... args) {
        if (!seedDataEnabled) {
            log.info("[DatabaseSeeder] Seed data feature is disabled in application config.");
            return;
        }

        seedUsers();

        if (bookRepository.count() == 0) {
            log.info("[DatabaseSeeder] Cơ sở dữ liệu sách đang trống. Đang tiến hành nạp 20 cuốn sách mẫu...");
            seedCatalog();
            log.info("[DatabaseSeeder] Hoàn tất nạp dữ liệu mẫu thành công!");
        } else {
            log.info("[DatabaseSeeder] Đã tồn tại {} cuốn sách trong DB. Bỏ qua bước nạp sách mẫu.", bookRepository.count());
        }
    }

    /**
     * 1. Khởi tạo tài khoản Quản trị viên và Khách hàng
     */
    private void seedUsers() {
        userRepository.findByEmail("admin@bookstore.com").ifPresentOrElse(
                admin -> {
                    if (!passwordEncoder.matches("123456", admin.getPasswordHash())) {
                        admin.setPasswordHash(passwordEncoder.encode("123456"));
                        userRepository.save(admin);
                        log.info("[DatabaseSeeder] Đã đồng bộ mật khẩu chuẩn BCrypt cho Admin: admin@bookstore.com / 123456");
                    }
                },
                () -> {
                    User admin = User.builder()
                            .fullName("Hệ Thống Quản Trị Viên")
                            .email("admin@bookstore.com")
                            .phone("0901234567")
                            .passwordHash(passwordEncoder.encode("123456"))
                            .role(UserRole.admin)
                            .status(UserStatus.active)
                            .avatarUrl("https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80")
                            .emailVerifiedAt(LocalDateTime.now())
                            .build();
                    userRepository.save(admin);
                    log.info("[DatabaseSeeder] Đã tạo tài khoản Admin: admin@bookstore.com / 123456");
                }
        );

        userRepository.findByEmail("customer@gmail.com").ifPresentOrElse(
                customer -> {
                    if (!passwordEncoder.matches("123456", customer.getPasswordHash())) {
                        customer.setPasswordHash(passwordEncoder.encode("123456"));
                        userRepository.save(customer);
                        log.info("[DatabaseSeeder] Đã đồng bộ mật khẩu chuẩn BCrypt cho Customer: customer@gmail.com / 123456");
                    }
                },
                () -> {
                    User customer = User.builder()
                            .fullName("Nguyễn Văn Khách Hàng")
                            .email("customer@gmail.com")
                            .phone("0987654321")
                            .passwordHash(passwordEncoder.encode("123456"))
                            .role(UserRole.customer)
                            .status(UserStatus.active)
                            .avatarUrl("https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=400&q=80")
                            .emailVerifiedAt(LocalDateTime.now())
                            .build();
                    userRepository.save(customer);
                    log.info("[DatabaseSeeder] Đã tạo tài khoản Customer: customer@gmail.com / 123456");
                }
        );
    }

    /**
     * 2. Khởi tạo toàn bộ danh mục, tác giả, NXB và 20 cuốn sách
     */
    private void seedCatalog() {
        // --- A. Nhà xuất bản ---
        Map<String, Publisher> publishers = new HashMap<>();
        publishers.put("NXBTRE", savePublisherIfAbsent("NXB Trẻ", "NXBTRE", "Nhà xuất bản Trẻ chuyên sách văn học, kinh tế, tuổi trẻ.", "https://nxbtre.com.vn"));
        publishers.put("NXBKD", savePublisherIfAbsent("NXB Kim Đồng", "NXBKD", "Nhà xuất bản chuyên truyện tranh, thiếu nhi trực thuộc TW Đoàn.", "https://nxbkimdong.com.vn"));
        publishers.put("FIRSTNEWS", savePublisherIfAbsent("First News - Trí Việt", "FIRSTNEWS", "Đơn vị hàng đầu về sách phát triển bản thân và kỹ năng sống.", "https://firstnews.com.vn"));
        publishers.put("NXBHNV", savePublisherIfAbsent("NXB Phụ Nữ Việt Nam", "NXBHNV", "Nhà xuất bản văn học và tiểu thuyết lãng mạn kinh điển.", "https://nxbphunu.com.vn"));
        publishers.put("NXBTHEGIOI", savePublisherIfAbsent("NXB Thế Giới", "NXBTHEGIOI", "Chuyên ấn phẩm tri thức nhân loại, khoa học và kinh tế quốc tế.", "https://thegioipublishers.vn"));
        publishers.put("NXBTGH", savePublisherIfAbsent("NXB Tổng Hợp TP.HCM", "NXBTGH", "Nhà xuất bản uy tín về công nghệ thông tin và khoa học kỹ thuật.", "https://nxbhcm.com.vn"));
        publishers.put("NXBDANTRI", savePublisherIfAbsent("NXB Dân Trí", "NXBDANTRI", "Xuất bản sách văn hóa, giáo dục và trí tuệ nhân tạo.", "https://nxb-dantri.com.vn"));

        // --- B. Tác giả ---
        Map<String, Author> authors = new HashMap<>();
        authors.put("dale", saveAuthorIfAbsent("Dale Carnegie", "dale-carnegie", "Tác giả Đắc Nhân Tâm, bậc thầy nghệ thuật giao tiếp.", "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=400&q=80"));
        authors.put("nha", saveAuthorIfAbsent("Nguyễn Nhật Ánh", "nguyen-nhat-anh", "Nhà văn hàng đầu Việt Nam về đề tài thanh xuân tuổi học trò.", "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80"));
        authors.put("kotler", saveAuthorIfAbsent("Philip Kotler", "philip-kotler", "Cha đẻ của tiếp thị hiện đại thế giới.", "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=400&q=80"));
        authors.put("kiyosaki", saveAuthorIfAbsent("Robert T. Kiyosaki", "robert-kiyosaki", "Tác giả bộ sách bán chạy toàn cầu Dạy Con Làm Giàu.", "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=400&q=80"));
        authors.put("murakami", saveAuthorIfAbsent("Haruki Murakami", "haruki-murakami", "Đại văn hào Nhật Bản, tác giả Rừng Na Uy.", "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=400&q=80"));
        authors.put("orwell", saveAuthorIfAbsent("George Orwell", "george-orwell", "Nhà văn lỗi lạc người Anh, tác giả của 1984.", "https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?auto=format&fit=crop&w=400&q=80"));
        authors.put("exupery", saveAuthorIfAbsent("Antoine de Saint-Exupéry", "antoine-de-saint-exupery", "Tác giả kiệt tác bất hủ Hoàng Tử Bé.", "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&w=400&q=80"));
        authors.put("fujio", saveAuthorIfAbsent("Fujiko F. Fujio", "fujiko-f-fujio", "Tác giả bộ truyện tranh huyền thoại Doraemon.", "https://images.unsplash.com/photo-1501196354995-cbb51c65aaea?auto=format&fit=crop&w=400&q=80"));
        authors.put("unclebob", saveAuthorIfAbsent("Robert C. Martin (Uncle Bob)", "robert-c-martin", "Tác giả cuốn Clean Code, Clean Architecture.", "https://images.unsplash.com/photo-1513956589380-bad6acb9b9d4?auto=format&fit=crop&w=400&q=80"));
        authors.put("kleppmann", saveAuthorIfAbsent("Martin Kleppmann", "martin-kleppmann", "Tác giả Designing Data-Intensive Applications, chuyên gia hệ thống phân tán.", "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80"));
        authors.put("andrewng", saveAuthorIfAbsent("Andrew Ng", "andrew-ng", "Đồng sáng lập Coursera, giáo sư Stanford tiên phong về AI & Deep Learning.", "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80"));
        authors.put("clear", saveAuthorIfAbsent("James Clear", "james-clear", "Tác giả cuốn sách bán chạy toàn cầu Atomic Habits.", "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=400&q=80"));
        authors.put("kahneman", saveAuthorIfAbsent("Daniel Kahneman", "daniel-kahneman", "Nhà tâm lý học đoạt giải Nobel, tác giả Tư Duy Nhanh Và Chậm.", "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=400&q=80"));
        authors.put("coelho", saveAuthorIfAbsent("Paulo Coelho", "paulo-coelho", "Nhà văn Brazil, tác giả tiểu thuyết Nhà Giả Kim.", "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=400&q=80"));
        authors.put("namcao", saveAuthorIfAbsent("Nam Cao", "nam-cao", "Đại diện kiệt xuất của văn học hiện thực phê phán Việt Nam.", "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=400&q=80"));
        authors.put("ries", saveAuthorIfAbsent("Eric Ries", "eric-ries", "Người khởi xướng phong trào Khởi Nghiệp Tinh Gọn (The Lean Startup).", "https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?auto=format&fit=crop&w=400&q=80"));

        // --- C. Danh mục đa cấp ---
        Category catKinhTe = saveCategoryIfAbsent("Sách Kinh Tế", "sach-kinh-te", null, 1);
        Category catVanHoc = saveCategoryIfAbsent("Sách Văn Học", "sach-van-hoc", null, 2);
        Category catThieuNhi = saveCategoryIfAbsent("Sách Thiếu Nhi", "sach-thieu-nhi", null, 3);
        Category catCntt = saveCategoryIfAbsent("Công Nghệ Thông Tin", "sach-cong-nghe-thong-tin", null, 4);
        Category catKyNang = saveCategoryIfAbsent("Sách Kỹ Năng Sống", "sach-ky-nang-song", null, 5);

        Category subQuanTri = saveCategoryIfAbsent("Quản Trị - Lãnh Đạo", "quan-tri-lanh-dao", catKinhTe, 1);
        Category subMarketing = saveCategoryIfAbsent("Marketing - Bán Hàng", "marketing-ban-hang", catKinhTe, 2);
        Category subTaiChinh = saveCategoryIfAbsent("Tài Chính & Đầu Tư", "tai-chinh-dau-tu", catKinhTe, 3);

        Category subVHVN = saveCategoryIfAbsent("Văn Học Việt Nam", "van-hoc-viet-nam", catVanHoc, 1);
        Category subVHNN = saveCategoryIfAbsent("Văn Học Nước Ngoài", "van-hoc-nuoc-ngoai", catVanHoc, 2);
        Category subTrinhTham = saveCategoryIfAbsent("Tiểu Thuyết & Trinh Thám", "tieu-thuyet-trinh-tham", catVanHoc, 3);

        Category subTruyenTranh = saveCategoryIfAbsent("Truyện Tranh & Cổ Tích", "truyen-tranh-co-tich", catThieuNhi, 1);
        Category subBachKhoa = saveCategoryIfAbsent("Bách Khoa Tri Thức Cho Bé", "bach-khoa-tri-thuc-cho-be", catThieuNhi, 2);

        Category subLapTrinh = saveCategoryIfAbsent("Lập Trình & Thiết Kế Phần Mềm", "lap-trinh-thiet-ke-phan-mem", catCntt, 1);
        Category subAiData = saveCategoryIfAbsent("Trí Tuệ Nhân Tạo & Dữ Liệu", "tri-tue-nhan-tao-du-lieu", catCntt, 2);

        Category subPhatTrien = saveCategoryIfAbsent("Phát Triển Bản Thân", "phat-trien-ban-than", catKyNang, 1);
        Category subTamLy = saveCategoryIfAbsent("Tâm Lý Học Ứng Dụng", "tam-ly-hoc-ung-dung", catKyNang, 2);

        // --- D. 20 Đầu sách ---
        // Sách 1
        createBook("Đắc Nhân Tâm (How to Win Friends and Influence People)", "dac-nhan-tam", "9786045842881", "BOK-DNT-01",
                "Đắc Nhân Tâm là cuốn sách kinh điển về nghệ thuật đối nhân xử thế, thu phục lòng người và dẫn lối đến thành công.",
                "Chương 1: Muốn lấy mật thì đừng phá tổ ong. Chỉ trích là vô bổ vì nó khiến người ta phải tự vệ. Hãy học cách lắng nghe và bao dung.",
                86000, 68000, 150, 320, CoverType.paperback, "14.5 x 20.5 cm", 350, 2023,
                publishers.get("FIRSTNEWS"), authors.get("dale"),
                List.of(catKyNang, subPhatTrien),
                "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=800&q=80");

        // Sách 2
        createBook("Quẳng Gánh Lo Đi Và Vui Sống", "quang-ganh-lo-di-va-vui-song", "9786045842997", "BOK-QGL-02",
                "Cuốn sách mang đến những lời khuyên thực tế giúp bạn giải tỏa những âu lo, căng thẳng trong cuộc sống bộn bề.",
                "Chương 1: Đóng chặt quá khứ và tương lai lại. Hãy sống trong những ngăn kín của từng ngày một.",
                98000, 79000, 80, 336, CoverType.paperback, "14.5 x 20.5 cm", 370, 2022,
                publishers.get("FIRSTNEWS"), authors.get("dale"),
                List.of(catKyNang, subTamLy),
                "https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&w=800&q=80");

        // Sách 3
        createBook("Mắt Biếc", "mat-biec", "9786041074125", "BOK-MB-03",
                "Mắt Biếc là tiểu thuyết lãng mạn buồn và đẹp nhất của nhà văn Nguyễn Nhật Ánh về mối tình Ngạn và Hà Lan.",
                "Tôi gửi tình yêu cho mùa hè, nhưng mùa hè không giữ nổi. Mùa hè chỉ biết hát lên những khúc ca chia ly...",
                110000, 88000, 120, 298, CoverType.paperback, "13 x 20 cm", 310, 2023,
                publishers.get("NXBTRE"), authors.get("nha"),
                List.of(catVanHoc, subVHVN),
                "https://images.unsplash.com/photo-1497633762265-9d179a990aa6?auto=format&fit=crop&w=800&q=80");

        // Sách 4
        createBook("Cho Tôi Xin Một Vé Đi Tuổi Thơ", "cho-toi-xin-mot-ve-di-tuoi-tho", "9786041074132", "BOK-VT-04",
                "Chuyến tàu kỳ diệu đưa bạn quay trở về những ngày tháng ngây ngô, nghịch ngợm bên bạn bè tuổi thơ.",
                "Được viết cho những ai từng là trẻ con. Một ngày nọ, chúng tôi quyết định đặt lại tên cho thế giới...",
                85000, 68000, 95, 212, CoverType.paperback, "13 x 20 cm", 250, 2022,
                publishers.get("NXBTRE"), authors.get("nha"),
                List.of(catVanHoc, subVHVN),
                "https://images.unsplash.com/photo-1543002588-bfa74002ed7e?auto=format&fit=crop&w=800&q=80");

        // Sách 5
        createBook("Dạy Con Làm Giàu (Rich Dad Poor Dad - Tập 1)", "day-con-lam-giau-tap-1", "9786041123456", "BOK-DCLG-05",
                "Cuốn sách tài chính cá nhân kinh điển giúp bạn làm chủ tiền bạc, phân biệt Tiêu sản và Tài sản.",
                "Bài học 1: Người giàu không làm việc vì tiền, họ bắt tiền làm việc vì họ.",
                125000, 99000, 200, 384, CoverType.paperback, "14 x 20.5 cm", 420, 2023,
                publishers.get("NXBTRE"), authors.get("kiyosaki"),
                List.of(catKinhTe, subTaiChinh),
                "https://images.unsplash.com/photo-1553729459-efe14ef6055d?auto=format&fit=crop&w=800&q=80");

        // Sách 6
        createBook("Thấu Hiểu Tiếp Thị Từ A Đến Z", "thau-hieu-tiep-thi-tu-a-den-z", "9786041167890", "BOK-PKTT-06",
                "80 khái niệm cốt lõi định hình nền tiếp thị đương đại được đúc kết súc tích bởi GS. Philip Kotler.",
                "Quảng cáo không chỉ là truyền bá thông điệp mà là lời cam kết uy tín thương hiệu đối với tâm trí khách hàng.",
                145000, 119000, 65, 272, CoverType.hardcover, "15 x 23 cm", 480, 2022,
                publishers.get("NXBTRE"), authors.get("kotler"),
                List.of(catKinhTe, subMarketing),
                "https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=800&q=80");

        // Sách 7
        createBook("Nhà Giả Kim (The Alchemist)", "nha-gia-kim", "9786045638210", "BOK-NGK-07",
                "Hành trình theo đuổi vận mệnh của chàng chăn cừu Santiago qua sa mạc Sahara đến Kim Tự Tháp Ai Cập.",
                "Khi bạn khao khát một điều gì đó, cả vũ trụ sẽ hợp lực giúp bạn đạt được điều đó.",
                79000, 63000, 250, 228, CoverType.paperback, "13 x 20.5 cm", 260, 2023,
                publishers.get("NXBHNV"), authors.get("coelho"),
                List.of(catVanHoc, subVHNN),
                "https://images.unsplash.com/photo-1516979187457-637abb4f9353?auto=format&fit=crop&w=800&q=80");

        // Sách 8
        createBook("Rừng Na Uy (Norwegian Wood)", "rung-na-uy", "9786045638999", "BOK-RNU-08",
                "Kiệt tác làm rung động hàng triệu trái tim tuổi trẻ khắp thế giới của Haruki Murakami.",
                "Tôi đã ba mươi bảy tuổi, và lúc ấy tôi đang ngồi trên chiếc Boeing 747 chuẩn bị hạ cánh xuống sân bay Hamburg...",
                165000, 135000, 45, 550, CoverType.paperback, "14 x 20.5 cm", 560, 2021,
                publishers.get("NXBHNV"), authors.get("murakami"),
                List.of(catVanHoc, subVHNN),
                "https://images.unsplash.com/photo-1476275466078-4007374efbbe?auto=format&fit=crop&w=800&q=80");

        // Sách 9
        createBook("1984 - Bản Dịch Hoàn Chỉnh", "1984-ban-dich-hoan-chinh", "9786047743210", "BOK-1984-09",
                "Tiểu thuyết phản địa đàng kinh điển về sự kiểm duyệt tư tưởng và quyền lực của George Orwell.",
                "Đó là một ngày tháng Tư lạnh lẽo và quang đãng, đồng hồ điểm mười ba tiếng...",
                120000, 96000, 70, 390, CoverType.paperback, "14 x 20.5 cm", 430, 2023,
                publishers.get("NXBTHEGIOI"), authors.get("orwell"),
                List.of(catVanHoc, subTrinhTham),
                "https://images.unsplash.com/photo-1541963463532-d68292c34b19?auto=format&fit=crop&w=800&q=80");

        // Sách 10
        createBook("Hoàng Tử Bé (Bản Màu Đặc Biệt)", "hoang-tu-be-ban-mau-dac-biet", "9786042187654", "BOK-HTB-10",
                "Tác phẩm văn học bất hủ được dịch nhiều nhất sau Kinh Thánh, bài học cảm động về tình yêu thương.",
                "Người ta chỉ nhìn rõ được bằng trái tim. Những gì cốt lõi nhất thì vô hình trong mắt trần.",
                65000, 52000, 180, 108, CoverType.hardcover, "19 x 26 cm", 380, 2023,
                publishers.get("NXBKD"), authors.get("exupery"),
                List.of(catThieuNhi, subTruyenTranh),
                "https://images.unsplash.com/photo-1518373714866-3f1478910cc0?auto=format&fit=crop&w=800&q=80");

        // Sách 11
        createBook("Doraemon - Tuyển Tập Tranh Truyện Màu (Tập 1)", "doraemon-tuyen-tap-tranh-truyen-mau-tap-1", "9786042188999", "BOK-DRM-11",
                "Chú mèo máy thông minh đến từ tương lai cùng chiếc túi thần kỳ và người bạn hậu đậu Nobita.",
                "Mục lục: 1. Từ vùng đất tương lai xa xôi. 2. Chong chóng tre. 3. Chiếc gương dối trá...",
                45000, 39000, 300, 160, CoverType.paperback, "13 x 18 cm", 200, 2023,
                publishers.get("NXBKD"), authors.get("fujio"),
                List.of(catThieuNhi, subTruyenTranh),
                "https://images.unsplash.com/photo-1578632767115-351597cf2477?auto=format&fit=crop&w=800&q=80");

        // Sách 12
        createBook("Bách Khoa Tri Thức Dành Cho Trẻ Em: Vũ Trụ & Trái Đất", "bach-khoa-tri-thuc-tre-em-vu-tru-trai-dat", "9786042189111", "BOK-BKTT-12",
                "Cuốn đại bách khoa minh họa 3D trực quan sinh động giải đáp vạn câu hỏi vì sao về vũ trụ.",
                "Chương 1: Mặt Trời - Trái tim rực lửa của Hệ Mặt Trời cung cấp nguồn sống bất tận cho hành tinh...",
                180000, 149000, 55, 240, CoverType.hardcover, "21 x 28.5 cm", 850, 2022,
                publishers.get("NXBKD"), authors.get("exupery"),
                List.of(catThieuNhi, subBachKhoa),
                "https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=800&q=80");

        // Sách 13
        createBook("Clean Code: A Handbook of Agile Software Craftsmanship", "clean-code-ma-sach", "9780132350884", "BOK-CC-13",
                "Kinh thánh gối đầu giường của mọi kỹ sư phần mềm, các nguyên tắc viết code sạch, dễ đọc và bảo trì.",
                "Quy tắc Trại Hướng Đạo: Luôn để lại bãi cắm trại sạch hơn lúc bạn tìm thấy nó. Giữ code sạch sẽ mỗi ngày.",
                280000, 235000, 85, 464, CoverType.paperback, "16 x 24 cm", 680, 2023,
                publishers.get("NXBTGH"), authors.get("unclebob"),
                List.of(catCntt, subLapTrinh),
                "https://images.unsplash.com/photo-1517694712202-14dd9538aa97?auto=format&fit=crop&w=800&q=80");

        // Sách 14
        createBook("Clean Architecture: Kiến Trúc Phần Mềm Chuẩn", "clean-architecture-kien-truc-phan-mem", "9780134494166", "BOK-CA-14",
                "Giải mã cấu trúc kiến trúc phần mềm hướng tới khả năng bảo trì độc lập với Framework và Database.",
                "Kiến trúc phần mềm không xoay quanh công nghệ; nó xoay quanh nghiệp vụ (Use Cases) của hệ thống.",
                295000, 250000, 60, 432, CoverType.paperback, "16 x 24 cm", 650, 2022,
                publishers.get("NXBTGH"), authors.get("unclebob"),
                List.of(catCntt, subLapTrinh),
                "https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=800&q=80");

        // Sách 15
        createBook("Designing Data-Intensive Applications: Thiết Kế Ứng Dụng Chịu Tải Cao", "designing-data-intensive-applications", "9781449373320", "BOK-DDIA-15",
                "Cuốn sách kinh điển của Martin Kleppmann về hệ thống phân tán, replication, partitioning và stream processing.",
                "Ba trụ cột cốt lõi của hệ thống dữ liệu: Đáng tin cậy (Reliability), Khả năng mở rộng (Scalability), Dễ bảo trì.",
                390000, 339000, 40, 616, CoverType.hardcover, "18 x 25 cm", 950, 2023,
                publishers.get("NXBTHEGIOI"), authors.get("kleppmann"),
                List.of(catCntt, subLapTrinh),
                "https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?auto=format&fit=crop&w=800&q=80");

        // Sách 16
        createBook("Học Máy Cơ Bản & AI (Machine Learning Yearning)", "hoc-may-co-ban-va-ai", "9786048891024", "BOK-MLY-16",
                "Chiến lược xây dựng và chẩn đoán lỗi mô hình Trí Tuệ Nhân Tạo thực tế của GS. Andrew Ng.",
                "Chẩn đoán lỗi mô hình (Error Analysis) giúp tiết kiệm nhiều tháng thử nghiệm sai hướng.",
                220000, 185000, 75, 350, CoverType.paperback, "16 x 24 cm", 520, 2023,
                publishers.get("NXBDANTRI"), authors.get("andrewng"),
                List.of(catCntt, subAiData),
                "https://images.unsplash.com/photo-1620712943543-bcc4688e7485?auto=format&fit=crop&w=800&q=80");

        // Sách 17
        createBook("Atomic Habits - Thay Đổi Tí Hon, Hiệu Quả Bất Ngờ", "atomic-habits-thay-doi-ti-hon", "9786047781234", "BOK-AH-17",
                "Cuốn sách rèn luyện thói quen bán chạy nhất thế giới qua 4 định luật thay đổi hành vi khoa học.",
                "Quy tắc 1%: Tiến bộ 1% mỗi ngày trong 1 năm, bạn sẽ giỏi hơn gấp 37 lần.",
                189000, 149000, 190, 328, CoverType.paperback, "14 x 20.5 cm", 390, 2023,
                publishers.get("NXBTHEGIOI"), authors.get("clear"),
                List.of(catKyNang, subPhatTrien),
                "https://images.unsplash.com/photo-1499750310107-5fef28a66643?auto=format&fit=crop&w=800&q=80");

        // Sách 18
        createBook("Tư Duy Nhanh Và Chậm (Thinking, Fast and Slow)", "tu-duy-nhanh-va-cham", "9786047734567", "BOK-TFAS-18",
                "Công trình nghiên cứu đột phá về tâm lý học nhận thức và hai hệ thống tư duy của Daniel Kahneman.",
                "Hệ thống 1: Phản xạ nhanh, cảm tính. Hệ thống 2: Tư duy logic, thận trọng đòi hỏi nỗ lực nhận thức.",
                260000, 210000, 85, 610, CoverType.paperback, "15 x 24 cm", 720, 2022,
                publishers.get("NXBTHEGIOI"), authors.get("kahneman"),
                List.of(catKyNang, subTamLy),
                "https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?auto=format&fit=crop&w=800&q=80");

        // Sách 19
        createBook("Chí Phèo & Những Tác Phẩm Chọn Lọc", "chi-pheo-va-tuyen-tap-hien-thuc", "9786049543210", "BOK-CP-19",
                "Tuyển tập những truyện ngắn hiện thực xuất sắc nhất của Nam Cao: Chí Phèo, Lão Hạc, Đời Thừa.",
                "Hắn vừa đi vừa chửi. Bao giờ cũng thế, cứ rượu xong là hắn chửi. Bắt đầu chửi trời, rồi chửi đời...",
                75000, 59000, 110, 260, CoverType.paperback, "13 x 20.5 cm", 280, 2021,
                publishers.get("NXBHNV"), authors.get("namcao"),
                List.of(catVanHoc, subVHVN),
                "https://images.unsplash.com/photo-1457369804613-52c61a468e7d?auto=format&fit=crop&w=800&q=80");

        // Sách 20
        createBook("Khởi Nghiệp Tinh Gọn (The Lean Startup)", "khoi-nghiep-tinh-gon", "9786045849876", "BOK-TLS-20",
                "Phương pháp luận kinh doanh làm thay đổi tư duy khởi nghiệp toàn cầu qua mô hình MVP.",
                "Khởi nghiệp không phải may rủi; khởi nghiệp là một kỷ luật quản trị khoa học có thể kiểm chứng.",
                168000, 135000, 90, 380, CoverType.paperback, "14.5 x 20.5 cm", 450, 2023,
                publishers.get("NXBTGH"), authors.get("ries"),
                List.of(catKinhTe, subQuanTri),
                "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=800&q=80");

        // --- E. Tạo vài đánh giá mẫu của Customer ---
        userRepository.findByEmail("customer@gmail.com").ifPresent(customer -> {
            bookRepository.findBySlug("dac-nhan-tam").ifPresent(b -> {
                reviewRepository.save(Review.builder().book(b).user(customer).rating(5).comment("Cuốn sách tuyệt vời đã thay đổi cách nhìn và tư duy giao tiếp của tôi!").isVerifiedPurchase(true).build());
            });
            bookRepository.findBySlug("clean-code-ma-sach").ifPresent(b -> {
                reviewRepository.save(Review.builder().book(b).user(customer).rating(5).comment("Clean Code là cuốn sách bắt buộc phải đọc cho mọi dev. Giúp code chuẩn chỉ hơn!").isVerifiedPurchase(true).build());
            });
            bookRepository.findBySlug("atomic-habits-thay-doi-ti-hon").ifPresent(b -> {
                reviewRepository.save(Review.builder().book(b).user(customer).rating(5).comment("Atomic Habits quá hay! Thực sự áp dụng được ngay vào cuộc sống hàng ngày.").isVerifiedPurchase(true).build());
            });
        });
    }

    private Publisher savePublisherIfAbsent(String name, String code, String description, String website) {
        return publisherRepository.findByCode(code).orElseGet(() -> {
            Publisher p = Publisher.builder()
                    .name(name)
                    .code(code)
                    .description(description)
                    .website(website)
                    .build();
            return publisherRepository.save(p);
        });
    }

    private Author saveAuthorIfAbsent(String name, String slug, String bio, String avatarUrl) {
        return authorRepository.findBySlug(slug).orElseGet(() -> {
            Author a = Author.builder()
                    .name(name)
                    .slug(slug)
                    .biography(bio)
                    .avatarUrl(avatarUrl)
                    .build();
            return authorRepository.save(a);
        });
    }

    private Category saveCategoryIfAbsent(String name, String slug, Category parent, int order) {
        return categoryRepository.findBySlug(slug).orElseGet(() -> {
            Category c = Category.builder()
                    .name(name)
                    .slug(slug)
                    .parent(parent)
                    .displayOrder(order)
                    .isActive(true)
                    .build();
            return categoryRepository.save(c);
        });
    }

    private void createBook(
            String title, String slug, String isbn, String sku, String description, String previewContent,
            double originalPrice, double salePrice, int stock, int pages, CoverType coverType,
            String dimensions, int weight, int pubYear, Publisher publisher, Author author,
            List<Category> categories, String imageUrl
    ) {
        if (bookRepository.existsBySlug(slug)) {
            return;
        }

        Book book = Book.builder()
                .title(title)
                .slug(slug)
                .isbn(isbn)
                .sku(sku)
                .description(description)
                .previewContent(previewContent)
                .previewFileUrl(SAMPLE_PDF_URL)
                .originalPrice(BigDecimal.valueOf(originalPrice))
                .salePrice(BigDecimal.valueOf(salePrice))
                .stockQuantity(stock)
                .pages(pages)
                .coverType(coverType)
                .dimensions(dimensions)
                .weight(weight)
                .publicationYear(pubYear)
                .status(BookStatus.published)
                .viewCount((long) (new Random().nextInt(500) + 100))
                .soldCount(0L)
                .publisher(publisher)
                .build();

        // Thêm danh mục
        book.setCategories(new ArrayList<>(categories));

        // Thêm ảnh bìa
        BookImage image = BookImage.builder()
                .book(book)
                .imageUrl(imageUrl)
                .isPrimary(true)
                .sortOrder(1)
                .build();
        book.getImages().add(image);

        // Thêm tác giả
        BookAuthor bookAuthor = BookAuthor.builder()
                .book(book)
                .author(author)
                .role("Tác giả chính")
                .build();
        book.getBookAuthors().add(bookAuthor);

        bookRepository.save(book);
    }
}
