package be.web_ban_sach.service.impl;

import be.web_ban_sach.dto.response.AdminReportResponse;
import be.web_ban_sach.dto.response.CancellationReasonResponse;
import be.web_ban_sach.dto.response.CategoryRevenueShareResponse;
import be.web_ban_sach.dto.response.DailyRevenueResponse;
import be.web_ban_sach.dto.response.DashboardStatsResponse;
import be.web_ban_sach.dto.response.LowStockBookResponse;
import be.web_ban_sach.dto.response.MonthlyRevenueResponse;
import be.web_ban_sach.dto.response.PaymentMethodShareResponse;
import be.web_ban_sach.dto.response.ReportChartPointResponse;
import be.web_ban_sach.dto.response.TopSellingBookResponse;
import be.web_ban_sach.entity.Book;
import be.web_ban_sach.entity.BookImage;
import be.web_ban_sach.entity.Category;
import be.web_ban_sach.entity.Order;
import be.web_ban_sach.entity.OrderItem;
import be.web_ban_sach.entity.enums.BookStatus;
import be.web_ban_sach.entity.enums.OrderStatus;
import be.web_ban_sach.entity.enums.PaymentMethod;
import be.web_ban_sach.entity.enums.PaymentStatus;
import be.web_ban_sach.entity.enums.UserRole;
import be.web_ban_sach.repository.BookRepository;
import be.web_ban_sach.repository.OrderItemRepository;
import be.web_ban_sach.repository.OrderRepository;
import be.web_ban_sach.repository.UserRepository;
import be.web_ban_sach.service.DashboardService;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;

/**
 * Cài đặt nghiệp vụ tổng hợp thống kê báo cáo Dashboard cho Quản trị viên.
 */
@Service
@RequiredArgsConstructor
public class DashboardServiceImpl implements DashboardService {

    private static final Logger log = LoggerFactory.getLogger(DashboardServiceImpl.class);

    private final OrderRepository orderRepository;
    private final OrderItemRepository orderItemRepository;
    private final BookRepository bookRepository;
    private final UserRepository userRepository;

    @Override
    @Transactional(readOnly = true)
    public DashboardStatsResponse getDashboardStats() {
        LocalDateTime now = LocalDateTime.now();
        LocalDate today = LocalDate.now();

        // 1. DOANH THU THÁNG NÀY / THÁNG TRƯỚC & HÔM NAY / HÔM QUA
        LocalDateTime startCurrentMonth = today.withDayOfMonth(1).atStartOfDay();
        BigDecimal currentMonthRevenue = safeAmount(orderRepository.sumRevenueBetweenDates(startCurrentMonth, now));

        LocalDate firstDayPrevMonth = today.minusMonths(1).withDayOfMonth(1);
        LocalDateTime startPrevMonth = firstDayPrevMonth.atStartOfDay();
        LocalDateTime endPrevMonth = startCurrentMonth.minusNanos(1);
        BigDecimal previousMonthRevenue = safeAmount(orderRepository.sumRevenueBetweenDates(startPrevMonth, endPrevMonth));
        Double growthRate = calculateGrowthRate(currentMonthRevenue, previousMonthRevenue);

        LocalDateTime startToday = today.atStartOfDay();
        LocalDateTime startYesterday = today.minusDays(1).atStartOfDay();
        LocalDateTime endYesterday = startToday.minusNanos(1);
        BigDecimal todayRevenue = safeAmount(orderRepository.sumRevenueBetweenDates(startToday, now));
        BigDecimal yesterdayRevenue = safeAmount(orderRepository.sumRevenueBetweenDates(startYesterday, endYesterday));
        Double todayGrowthRate = calculateGrowthRate(todayRevenue, yesterdayRevenue);

        // 2. SỐ ĐƠN HÀNG MỚI CẦN XỬ LÝ & ĐƠN HÀNG TRONG THÁNG
        long pendingOrderCount = safeCount(orderRepository.countPendingOrders());
        long currentMonthOrders = safeCount(orderRepository.countOrdersBetweenDates(startCurrentMonth, now));
        long previousMonthOrders = safeCount(orderRepository.countOrdersBetweenDates(startPrevMonth, endPrevMonth));
        Double ordersGrowthRate = calculateGrowthRate(currentMonthOrders, previousMonthOrders);

        // 3. TOP 5 SÁCH BÁN CHẠY NHẤT (sold_count DESC)
        List<Book> topBooks = bookRepository.findTop5ByStatusOrderBySoldCountDesc(BookStatus.published);
        List<TopSellingBookResponse> topSellingResponses = topBooks.stream()
                .map(b -> toTopSellingBookResponse(b, b.getSoldCount(), null))
                .toList();

        // 4. TOP 5 SÁCH SẮP HẾT HÀNG (stock_quantity <= 5)
        List<Book> lowStockList = bookRepository.findTop5ByStockQuantityLessThanEqualAndStatusOrderByStockQuantityAsc(5, BookStatus.published);
        List<LowStockBookResponse> lowStockResponses = lowStockList.stream().map(b -> LowStockBookResponse.builder()
                .id(b.getId())
                .title(b.getTitle())
                .slug(b.getSlug())
                .sku(b.getSku())
                .thumbnailUrl(extractThumbnailUrl(b))
                .stockQuantity(b.getStockQuantity())
                .salePrice(b.getSalePrice())
                .categoryName(b.getCategories() != null && !b.getCategories().isEmpty()
                        ? b.getCategories().get(0).getName() : "Sách")
                .build()
        ).toList();

        // 5. THỐNG KÊ DOANH THU THEO 7 NGÀY GẦN NHẤT ĐỂ VẼ BIỂU ĐỒ
        LocalDate startDate7Days = today.minusDays(6);
        List<Object[]> rawDailyStats = orderRepository.getDailyRevenueSinceDate(startDate7Days.atStartOfDay());

        Map<String, DailyRevenueResponse> dateMap = new HashMap<>();
        for (Object[] row : rawDailyStats) {
            if (row[0] != null) {
                String dateStr = row[0].toString();
                BigDecimal rev = row[1] != null ? (BigDecimal) row[1] : BigDecimal.ZERO;
                Long count = row[2] != null ? ((Number) row[2]).longValue() : 0L;
                dateMap.put(dateStr, new DailyRevenueResponse(dateStr, rev, count));
            }
        }

        DateTimeFormatter dtf = DateTimeFormatter.ofPattern("yyyy-MM-dd");
        List<DailyRevenueResponse> dailyStats = new ArrayList<>();
        for (int i = 0; i < 7; i++) {
            LocalDate d = startDate7Days.plusDays(i);
            String dateKey = d.format(dtf);
            if (dateMap.containsKey(dateKey)) {
                dailyStats.add(dateMap.get(dateKey));
            } else {
                dailyStats.add(new DailyRevenueResponse(dateKey, BigDecimal.ZERO, 0L));
            }
        }

        // 6. THỐNG KÊ DOANH THU 12 THÁNG TRONG NĂM HIỆN TẠI & CƠ CẤU THEO THỂ LOẠI
        List<MonthlyRevenueResponse> monthlyRevenueCurrentYear = buildMonthlyRevenueCurrentYear(today);
        List<CategoryRevenueShareResponse> categoryRevenueShares = buildCategoryRevenueShares();

        // 7. CÁC CHỈ SỐ TỔNG QUAN & KHÁCH HÀNG MỚI
        long totalOrders = orderRepository.count();
        long totalBooks = bookRepository.count();
        long totalBooksSold = safeCount(orderItemRepository.sumTotalBooksSold());
        long currentMonthBooksSold = safeCount(orderItemRepository.sumBooksSoldBetweenDates(startCurrentMonth, now));
        long previousMonthBooksSold = safeCount(orderItemRepository.sumBooksSoldBetweenDates(startPrevMonth, endPrevMonth));
        Double booksSoldGrowthRate = calculateGrowthRate(currentMonthBooksSold, previousMonthBooksSold);

        long totalUsers = userRepository.count();
        long totalCustomers = userRepository.countByRole(UserRole.customer);
        long newCustomersCurrentMonth = userRepository.countByRoleAndCreatedAtBetween(UserRole.customer, startCurrentMonth, now);
        long newCustomersPreviousMonth = userRepository.countByRoleAndCreatedAtBetween(UserRole.customer, startPrevMonth, endPrevMonth);
        Double customersGrowthRate = calculateGrowthRate(newCustomersCurrentMonth, newCustomersPreviousMonth);

        log.info("Tính toán số liệu Dashboard thành công: Doanh thu tháng này: {} VNĐ (Tăng trưởng: {}%), Hôm nay: {} VNĐ, Tổng sách bán ra: {}",
                currentMonthRevenue, growthRate, todayRevenue, totalBooksSold);

        return DashboardStatsResponse.builder()
                .currentMonthRevenue(currentMonthRevenue)
                .previousMonthRevenue(previousMonthRevenue)
                .revenueGrowthRate(growthRate)
                .todayRevenue(todayRevenue)
                .yesterdayRevenue(yesterdayRevenue)
                .todayRevenueGrowthRate(todayGrowthRate)
                .pendingOrderCount(pendingOrderCount)
                .currentMonthOrders(currentMonthOrders)
                .previousMonthOrders(previousMonthOrders)
                .ordersGrowthRate(ordersGrowthRate)
                .totalOrders(totalOrders)
                .totalBooks(totalBooks)
                .totalBooksSold(totalBooksSold)
                .currentMonthBooksSold(currentMonthBooksSold)
                .previousMonthBooksSold(previousMonthBooksSold)
                .booksSoldGrowthRate(booksSoldGrowthRate)
                .totalUsers(totalUsers)
                .totalCustomers(totalCustomers)
                .newCustomersCurrentMonth(newCustomersCurrentMonth)
                .newCustomersPreviousMonth(newCustomersPreviousMonth)
                .customersGrowthRate(customersGrowthRate)
                .topSellingBooks(topSellingResponses)
                .lowStockBooks(lowStockResponses)
                .dailyRevenueLast7Days(dailyStats)
                .monthlyRevenueCurrentYear(monthlyRevenueCurrentYear)
                .categoryRevenueShares(categoryRevenueShares)
                .build();
    }

    private BigDecimal safeAmount(BigDecimal value) {
        return value != null ? value : BigDecimal.ZERO;
    }

    private long safeCount(Long value) {
        return value != null ? value : 0L;
    }

    private Double calculateGrowthRate(long current, long previous) {
        return calculateGrowthRate(BigDecimal.valueOf(current), BigDecimal.valueOf(previous));
    }

    private Double calculateGrowthRate(BigDecimal current, BigDecimal previous) {
        BigDecimal safeCurrent = safeAmount(current);
        BigDecimal safePrevious = safeAmount(previous);
        if (safePrevious.compareTo(BigDecimal.ZERO) > 0) {
            return safeCurrent.subtract(safePrevious)
                    .multiply(BigDecimal.valueOf(100))
                    .divide(safePrevious, 1, RoundingMode.HALF_UP)
                    .doubleValue();
        }
        if (safeCurrent.compareTo(BigDecimal.ZERO) > 0) {
            return 100.0;
        }
        return 0.0;
    }

    private List<MonthlyRevenueResponse> buildMonthlyRevenueCurrentYear(LocalDate today) {
        int year = today.getYear();
        LocalDateTime startOfYear = LocalDate.of(year, 1, 1).atStartOfDay();
        LocalDateTime endOfYear = LocalDate.of(year, 12, 31).atTime(23, 59, 59, 999_999_999);

        List<Object[]> rawMonthly = orderRepository.getMonthlyRevenueBetweenDates(startOfYear, endOfYear);
        Map<Integer, MonthlyRevenueResponse> monthMap = new HashMap<>();
        for (Object[] row : rawMonthly) {
            if (row[0] != null) {
                int month = ((Number) row[0]).intValue();
                BigDecimal rev = row[1] != null ? (BigDecimal) row[1] : BigDecimal.ZERO;
                long count = row[2] != null ? ((Number) row[2]).longValue() : 0L;
                monthMap.put(month, MonthlyRevenueResponse.builder()
                        .month(month)
                        .shortLabel("T" + month)
                        .label("T" + month + "/" + year)
                        .revenue(rev)
                        .orderCount(count)
                        .build());
            }
        }

        List<MonthlyRevenueResponse> result = new ArrayList<>();
        for (int m = 1; m <= 12; m++) {
            result.add(monthMap.getOrDefault(m, MonthlyRevenueResponse.builder()
                    .month(m)
                    .shortLabel("T" + m)
                    .label("T" + m + "/" + year)
                    .revenue(BigDecimal.ZERO)
                    .orderCount(0L)
                    .build()));
        }
        return result;
    }

    private List<CategoryRevenueShareResponse> buildCategoryRevenueShares() {
        List<Object[]> bookRevenues = orderItemRepository.sumRevenueByBook();
        if (bookRevenues == null || bookRevenues.isEmpty()) {
            return Collections.emptyList();
        }

        List<Long> bookIds = new ArrayList<>();
        for (Object[] row : bookRevenues) {
            if (row[0] != null) {
                bookIds.add(((Number) row[0]).longValue());
            }
        }

        Map<Long, Book> bookMap = new HashMap<>();
        if (!bookIds.isEmpty()) {
            for (Book b : bookRepository.findAllById(bookIds)) {
                bookMap.put(b.getId(), b);
            }
        }

        Map<String, CategoryRevenueShareResponse> grouped = new LinkedHashMap<>();
        BigDecimal totalRevenue = BigDecimal.ZERO;

        for (Object[] row : bookRevenues) {
            BigDecimal itemRev = row[1] != null ? (BigDecimal) row[1] : BigDecimal.ZERO;
            if (itemRev.compareTo(BigDecimal.ZERO) <= 0) {
                continue;
            }
            totalRevenue = totalRevenue.add(itemRev);

            Book book = row[0] != null ? bookMap.get(((Number) row[0]).longValue()) : null;
            Category rootCat = resolveRootCategory(book);

            String key = rootCat != null ? "cat-" + rootCat.getId() : "other";
            Long catId = rootCat != null ? rootCat.getId() : null;
            String catName = rootCat != null ? rootCat.getName() : "Khác";
            String catSlug = rootCat != null ? rootCat.getSlug() : "khac";

            CategoryRevenueShareResponse existing = grouped.get(key);
            if (existing == null) {
                grouped.put(key, CategoryRevenueShareResponse.builder()
                        .id(catId)
                        .name(catName)
                        .slug(catSlug)
                        .revenue(itemRev)
                        .percent(0.0)
                        .build());
            } else {
                existing.setRevenue(existing.getRevenue().add(itemRev));
            }
        }

        if (totalRevenue.compareTo(BigDecimal.ZERO) <= 0 || grouped.isEmpty()) {
            return Collections.emptyList();
        }

        List<CategoryRevenueShareResponse> sorted = new ArrayList<>(grouped.values());
        sorted.sort((a, b) -> b.getRevenue().compareTo(a.getRevenue()));

        // Giới hạn tối đa 5 nhóm nổi bật + gộp phần còn lại thành "Danh mục khác" để biểu đồ gọn
        if (sorted.size() > 5) {
            List<CategoryRevenueShareResponse> top5 = new ArrayList<>(sorted.subList(0, 5));
            BigDecimal otherRev = BigDecimal.ZERO;
            for (int i = 5; i < sorted.size(); i++) {
                otherRev = otherRev.add(sorted.get(i).getRevenue());
            }
            if (otherRev.compareTo(BigDecimal.ZERO) > 0) {
                top5.add(CategoryRevenueShareResponse.builder()
                        .id(null)
                        .name("Danh mục khác")
                        .slug("khac")
                        .revenue(otherRev)
                        .percent(0.0)
                        .build());
            }
            sorted = top5;
        }

        for (CategoryRevenueShareResponse item : sorted) {
            double pct = item.getRevenue()
                    .multiply(BigDecimal.valueOf(100))
                    .divide(totalRevenue, 1, RoundingMode.HALF_UP)
                    .doubleValue();
            item.setPercent(pct);
        }
        return sorted;
    }

    private Category resolveRootCategory(Book book) {
        if (book == null || book.getCategories() == null || book.getCategories().isEmpty()) {
            return null;
        }
        Category chosen = book.getCategories().stream()
                .filter(c -> c.getParent() == null)
                .findFirst()
                .orElse(book.getCategories().get(0));

        Set<Long> visited = new HashSet<>();
        while (chosen.getParent() != null && (chosen.getId() == null || visited.add(chosen.getId()))) {
            chosen = chosen.getParent();
        }
        return chosen;
    }

    @Override
    @Transactional(readOnly = true)
    public AdminReportResponse getReportStats(String period) {
        LocalDate today = LocalDate.now();
        LocalDateTime now = LocalDateTime.now();

        String normalizedPeriod = period != null ? period.trim().toLowerCase() : "this_month";
        if (!normalizedPeriod.equals("7days") && !normalizedPeriod.equals("this_quarter")) {
            normalizedPeriod = "this_month";
        }

        LocalDateTime start;
        LocalDateTime end = now;
        LocalDateTime prevStart;
        LocalDateTime prevEnd;
        String label;

        if ("7days".equals(normalizedPeriod)) {
            start = today.minusDays(6).atStartOfDay();
            prevStart = today.minusDays(13).atStartOfDay();
            prevEnd = start.minusNanos(1);
            label = "7 Ngày Gần Nhất";
        } else if ("this_quarter".equals(normalizedPeriod)) {
            int quarter = (today.getMonthValue() - 1) / 3 + 1;
            int firstMonthOfQuarter = (quarter - 1) * 3 + 1;
            LocalDate startOfQuarter = LocalDate.of(today.getYear(), firstMonthOfQuarter, 1);
            start = startOfQuarter.atStartOfDay();
            prevStart = startOfQuarter.minusMonths(3).atStartOfDay();
            prevEnd = start.minusNanos(1);
            label = "Quý " + quarter + "/" + today.getYear();
        } else {
            LocalDate startOfMonth = today.withDayOfMonth(1);
            start = startOfMonth.atStartOfDay();
            prevStart = startOfMonth.minusMonths(1).atStartOfDay();
            prevEnd = start.minusNanos(1);
            label = "Tháng " + today.getMonthValue() + "/" + today.getYear();
        }

        List<Order> periodOrders = orderRepository.findOrdersWithItemsBetweenDates(start, end);
        List<Order> validOrders = new ArrayList<>();
        List<Order> cancelledOrdersList = new ArrayList<>();

        for (Order o : periodOrders) {
            if (isRevenueEligible(o)) {
                validOrders.add(o);
            }
            if (o.getOrderStatus() == OrderStatus.cancelled) {
                cancelledOrdersList.add(o);
            }
        }

        BigDecimal totalRevenue = BigDecimal.ZERO;
        BigDecimal estimatedProfit = BigDecimal.ZERO;
        for (Order o : validOrders) {
            totalRevenue = totalRevenue.add(calculateOrderNetRevenue(o));
            estimatedProfit = estimatedProfit.add(calculateOrderGrossProfit(o));
        }

        BigDecimal previousRevenue = safeAmount(orderRepository.sumRevenueBetweenDates(prevStart, prevEnd));
        Double revenueGrowth = calculateGrowthRate(totalRevenue, previousRevenue);

        Double profitMargin = totalRevenue.compareTo(BigDecimal.ZERO) > 0
                ? estimatedProfit.multiply(BigDecimal.valueOf(100))
                        .divide(totalRevenue, 1, RoundingMode.HALF_UP)
                        .doubleValue()
                : 0.0;

        long completedOrders = validOrders.size();
        long previousOrders = safeCount(orderRepository.countValidOrdersBetweenDates(prevStart, prevEnd));
        Double ordersGrowth = calculateGrowthRate(completedOrders, previousOrders);

        BigDecimal avgOrderValue = completedOrders > 0
                ? totalRevenue.divide(BigDecimal.valueOf(completedOrders), 0, RoundingMode.HALF_UP)
                : BigDecimal.ZERO;

        long cancelledCount = cancelledOrdersList.size();
        long totalOrdersInPeriod = periodOrders.size();
        Double cancelRate = totalOrdersInPeriod > 0
                ? BigDecimal.valueOf(cancelledCount * 100.0 / totalOrdersInPeriod)
                        .setScale(1, RoundingMode.HALF_UP)
                        .doubleValue()
                : 0.0;

        List<ReportChartPointResponse> chartData = buildReportChartData(normalizedPeriod, today, validOrders);
        List<PaymentMethodShareResponse> paymentShares = buildPaymentMethodShares(validOrders, totalRevenue);
        double onlinePaymentPercent = calculateOnlinePaymentPercent(validOrders, totalRevenue);
        List<CancellationReasonResponse> cancellationReasons = buildCancellationReasons(cancelledOrdersList);
        List<TopSellingBookResponse> topSellingBooks = buildTopSellingBookReport(10);

        return AdminReportResponse.builder()
                .period(normalizedPeriod)
                .label(label)
                .totalRevenue(totalRevenue)
                .revenueGrowth(revenueGrowth)
                .estimatedProfit(estimatedProfit)
                .profitMargin(profitMargin)
                .completedOrders(completedOrders)
                .ordersGrowth(ordersGrowth)
                .avgOrderValue(avgOrderValue)
                .cancelledOrders(cancelledCount)
                .totalOrdersInPeriod(totalOrdersInPeriod)
                .cancelRate(cancelRate)
                .onlinePaymentPercent(onlinePaymentPercent)
                .chartData(chartData)
                .paymentMethodShares(paymentShares)
                .topSellingBooks(topSellingBooks)
                .cancellationReasons(cancellationReasons)
                .build();
    }

    private boolean isRevenueEligible(Order o) {
        return o.getOrderStatus() != OrderStatus.cancelled
                && o.getPaymentStatus() != PaymentStatus.refunded
                && (o.getPaymentStatus() == PaymentStatus.paid || o.getOrderStatus() == OrderStatus.completed);
    }

    /**
     * Doanh thu thuần của đơn hàng = tiền hàng sau giảm giá voucher (không bao gồm phí ship thu hộ).
     */
    private BigDecimal calculateOrderNetRevenue(Order o) {
        BigDecimal grossGoods = o.getSubtotal();
        if (grossGoods == null) {
            if (o.getItems() != null && !o.getItems().isEmpty()) {
                grossGoods = o.getItems().stream()
                        .map(it -> safeAmount(it.getTotalPrice()))
                        .reduce(BigDecimal.ZERO, BigDecimal::add);
            } else {
                grossGoods = safeAmount(o.getTotalAmount()).subtract(safeAmount(o.getShippingFee()));
            }
        }
        BigDecimal net = grossGoods.subtract(safeAmount(o.getDiscountAmount()));
        return net.compareTo(BigDecimal.ZERO) > 0 ? net : BigDecimal.ZERO;
    }

    /**
     * Lợi nhuận gộp = Doanh thu thuần (đã trừ voucher, không gồm ship) - Tổng giá vốn (ưu tiên snapshot cost_price trên order_items).
     */
    private BigDecimal calculateOrderGrossProfit(Order o) {
        BigDecimal netGoodsRevenue = calculateOrderNetRevenue(o);
        if (o.getItems() == null || o.getItems().isEmpty()) {
            return netGoodsRevenue;
        }
        BigDecimal totalCogs = BigDecimal.ZERO;
        for (OrderItem item : o.getItems()) {
            BigDecimal costPrice = item.getCostPrice() != null
                    ? item.getCostPrice()
                    : (item.getBook() != null && item.getBook().getCostPrice() != null
                            ? item.getBook().getCostPrice()
                            : BigDecimal.ZERO);
            long qty = item.getQuantity() != null ? item.getQuantity() : 0L;
            totalCogs = totalCogs.add(costPrice.multiply(BigDecimal.valueOf(qty)));
        }
        return netGoodsRevenue.subtract(totalCogs);
    }

    private List<ReportChartPointResponse> buildReportChartData(String period, LocalDate today, List<Order> validOrders) {
        if ("7days".equals(period)) {
            LocalDate startDay = today.minusDays(6);
            DateTimeFormatter ddMM = DateTimeFormatter.ofPattern("dd/MM");
            Map<LocalDate, ReportChartPointResponse> buckets = new LinkedHashMap<>();
            for (int i = 0; i < 7; i++) {
                LocalDate d = startDay.plusDays(i);
                String bucketLabel = d.equals(today)
                        ? "Hôm nay"
                        : formatVietnameseDayShort(d.getDayOfWeek()) + " (" + d.format(ddMM) + ")";
                buckets.put(d, new ReportChartPointResponse(bucketLabel, BigDecimal.ZERO, BigDecimal.ZERO, 0L));
            }
            for (Order o : validOrders) {
                if (o.getCreatedAt() == null) continue;
                LocalDate d = o.getCreatedAt().toLocalDate();
                ReportChartPointResponse point = buckets.get(d);
                if (point != null) {
                    point.setRevenue(point.getRevenue().add(calculateOrderNetRevenue(o)));
                    point.setProfit(point.getProfit().add(calculateOrderGrossProfit(o)));
                    point.setOrderCount(point.getOrderCount() + 1);
                }
            }
            return new ArrayList<>(buckets.values());
        }

        if ("this_quarter".equals(period)) {
            int quarter = (today.getMonthValue() - 1) / 3 + 1;
            int firstMonth = (quarter - 1) * 3 + 1;
            List<ReportChartPointResponse> buckets = new ArrayList<>();
            for (int i = 0; i < 3; i++) {
                buckets.add(new ReportChartPointResponse("Tháng " + (firstMonth + i), BigDecimal.ZERO, BigDecimal.ZERO, 0L));
            }
            for (Order o : validOrders) {
                if (o.getCreatedAt() == null) continue;
                int idx = o.getCreatedAt().getMonthValue() - firstMonth;
                if (idx >= 0 && idx < 3) {
                    ReportChartPointResponse point = buckets.get(idx);
                    point.setRevenue(point.getRevenue().add(calculateOrderNetRevenue(o)));
                    point.setProfit(point.getProfit().add(calculateOrderGrossProfit(o)));
                    point.setOrderCount(point.getOrderCount() + 1);
                }
            }
            return buckets;
        }

        // Mặc định: theo 4 tuần trong tháng hiện tại
        List<ReportChartPointResponse> weeks = new ArrayList<>();
        for (int i = 1; i <= 4; i++) {
            weeks.add(new ReportChartPointResponse("Tuần " + i, BigDecimal.ZERO, BigDecimal.ZERO, 0L));
        }
        for (Order o : validOrders) {
            if (o.getCreatedAt() == null) continue;
            int day = o.getCreatedAt().getDayOfMonth();
            int weekIdx = Math.min(3, (day - 1) / 7);
            ReportChartPointResponse point = weeks.get(weekIdx);
            point.setRevenue(point.getRevenue().add(calculateOrderNetRevenue(o)));
            point.setProfit(point.getProfit().add(calculateOrderGrossProfit(o)));
            point.setOrderCount(point.getOrderCount() + 1);
        }
        return weeks;
    }

    private String formatVietnameseDayShort(DayOfWeek dayOfWeek) {
        return switch (dayOfWeek) {
            case MONDAY -> "T2";
            case TUESDAY -> "T3";
            case WEDNESDAY -> "T4";
            case THURSDAY -> "T5";
            case FRIDAY -> "T6";
            case SATURDAY -> "T7";
            case SUNDAY -> "CN";
        };
    }

    private List<PaymentMethodShareResponse> buildPaymentMethodShares(List<Order> validOrders, BigDecimal totalRevenue) {
        if (validOrders.isEmpty() || totalRevenue.compareTo(BigDecimal.ZERO) <= 0) {
            return Collections.emptyList();
        }
        Map<PaymentMethod, BigDecimal> revenueByMethod = new EnumMap<>(PaymentMethod.class);
        Map<PaymentMethod, Long> countByMethod = new EnumMap<>(PaymentMethod.class);

        for (Order o : validOrders) {
            PaymentMethod method = o.getPaymentMethod() != null ? o.getPaymentMethod() : PaymentMethod.cod;
            revenueByMethod.merge(method, calculateOrderNetRevenue(o), BigDecimal::add);
            countByMethod.merge(method, 1L, Long::sum);
        }

        List<PaymentMethodShareResponse> result = new ArrayList<>();
        for (Map.Entry<PaymentMethod, BigDecimal> entry : revenueByMethod.entrySet()) {
            PaymentMethod method = entry.getKey();
            BigDecimal rev = entry.getValue();
            double pct = rev.multiply(BigDecimal.valueOf(100))
                    .divide(totalRevenue, 1, RoundingMode.HALF_UP)
                    .doubleValue();
            result.add(PaymentMethodShareResponse.builder()
                    .code(method.name())
                    .name(formatPaymentMethodLabel(method))
                    .revenue(rev)
                    .orderCount(countByMethod.getOrDefault(method, 0L))
                    .percent(pct)
                    .build());
        }
        result.sort((a, b) -> b.getRevenue().compareTo(a.getRevenue()));
        return result;
    }

    private String formatPaymentMethodLabel(PaymentMethod method) {
        return switch (method) {
            case vnpay -> "Cổng VNPAY (ATM/QR)";
            case momo -> "Ví Điện Tử MoMo";
            case zalopay -> "Ví Điện Tử ZaloPay";
            case manual_bank -> "Chuyển Khoản (VietQR)";
            case cod -> "Tiền Mặt (COD)";
        };
    }

    private double calculateOnlinePaymentPercent(List<Order> validOrders, BigDecimal totalRevenue) {
        if (validOrders.isEmpty() || totalRevenue.compareTo(BigDecimal.ZERO) <= 0) {
            return 0.0;
        }
        BigDecimal onlineRevenue = BigDecimal.ZERO;
        for (Order o : validOrders) {
            if (o.getPaymentMethod() != null && o.getPaymentMethod() != PaymentMethod.cod) {
                onlineRevenue = onlineRevenue.add(calculateOrderNetRevenue(o));
            }
        }
        return onlineRevenue.multiply(BigDecimal.valueOf(100))
                .divide(totalRevenue, 1, RoundingMode.HALF_UP)
                .doubleValue();
    }

    private List<CancellationReasonResponse> buildCancellationReasons(List<Order> cancelledOrders) {
        if (cancelledOrders.isEmpty()) {
            return Collections.emptyList();
        }
        Map<String, Long> counts = new LinkedHashMap<>();
        for (Order o : cancelledOrders) {
            String reason = (o.getCancelledReason() != null && !o.getCancelledReason().isBlank())
                    ? o.getCancelledReason().trim()
                    : "Không ghi rõ lý do";
            counts.merge(reason, 1L, Long::sum);
        }

        long totalCancelled = cancelledOrders.size();
        List<CancellationReasonResponse> result = new ArrayList<>();
        for (Map.Entry<String, Long> entry : counts.entrySet()) {
            double pct = BigDecimal.valueOf(entry.getValue() * 100.0 / totalCancelled)
                    .setScale(1, RoundingMode.HALF_UP)
                    .doubleValue();
            result.add(CancellationReasonResponse.builder()
                    .reason(entry.getKey())
                    .count(entry.getValue())
                    .percent(pct)
                    .build());
        }
        result.sort((a, b) -> Long.compare(b.getCount(), a.getCount()));
        return result;
    }

    private List<TopSellingBookResponse> buildTopSellingBookReport(int limit) {
        List<Object[]> rows = orderItemRepository.findTopSellingBookAggregates(PageRequest.of(0, limit));
        if (rows == null || rows.isEmpty()) {
            return Collections.emptyList();
        }

        List<Long> bookIds = new ArrayList<>();
        for (Object[] row : rows) {
            if (row[0] != null) {
                bookIds.add(((Number) row[0]).longValue());
            }
        }

        Map<Long, Book> bookMap = new HashMap<>();
        for (Book b : bookRepository.findAllById(bookIds)) {
            bookMap.put(b.getId(), b);
        }

        List<TopSellingBookResponse> result = new ArrayList<>();
        for (Object[] row : rows) {
            if (row[0] == null) continue;
            Long bookId = ((Number) row[0]).longValue();
            Book book = bookMap.get(bookId);
            if (book == null) continue;
            long soldCount = row[1] != null ? ((Number) row[1]).longValue() : 0L;
            BigDecimal totalRev = row[2] != null ? (BigDecimal) row[2] : BigDecimal.ZERO;
            result.add(toTopSellingBookResponse(book, soldCount, totalRev));
        }
        return result;
    }

    private TopSellingBookResponse toTopSellingBookResponse(Book b, Long soldCount, BigDecimal totalRevenue) {
        return TopSellingBookResponse.builder()
                .id(b.getId())
                .title(b.getTitle())
                .slug(b.getSlug())
                .sku(b.getSku())
                .authorName(b.getBookAuthors() != null && !b.getBookAuthors().isEmpty() && b.getBookAuthors().get(0).getAuthor() != null
                        ? b.getBookAuthors().get(0).getAuthor().getName() : "Nhiều tác giả")
                .categoryName(b.getCategories() != null && !b.getCategories().isEmpty()
                        ? b.getCategories().get(0).getName() : "Sách")
                .thumbnailUrl(extractThumbnailUrl(b))
                .originalPrice(b.getOriginalPrice())
                .salePrice(b.getSalePrice())
                .soldCount(soldCount)
                .totalRevenue(totalRevenue)
                .stockQuantity(b.getStockQuantity())
                .build();
    }

    private String extractThumbnailUrl(Book book) {
        if (book.getImages() != null && !book.getImages().isEmpty()) {
            return book.getImages().stream()
                    .filter(img -> Boolean.TRUE.equals(img.getIsPrimary()))
                    .findFirst()
                    .map(BookImage::getImageUrl)
                    .orElseGet(() -> book.getImages().get(0).getImageUrl());
        }
        return null;
    }
}
