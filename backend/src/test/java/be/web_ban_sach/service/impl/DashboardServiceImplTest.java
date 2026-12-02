package be.web_ban_sach.service.impl;

import be.web_ban_sach.dto.response.AdminReportResponse;
import be.web_ban_sach.dto.response.DashboardStatsResponse;
import be.web_ban_sach.entity.Book;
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
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Pageable;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Collections;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class DashboardServiceImplTest {

    @Mock
    private OrderRepository orderRepository;

    @Mock
    private OrderItemRepository orderItemRepository;

    @Mock
    private BookRepository bookRepository;

    @Mock
    private UserRepository userRepository;

    @InjectMocks
    private DashboardServiceImpl dashboardService;

    @Test
    void getDashboardStats_computesRealMetricsAndRootCategorySharesWithoutMockFallbacks() {
        // Revenue sequence: currentMonth, previousMonth, today, yesterday
        when(orderRepository.sumRevenueBetweenDates(any(LocalDateTime.class), any(LocalDateTime.class)))
                .thenReturn(
                        new BigDecimal("1500000"),
                        new BigDecimal("1000000"),
                        new BigDecimal("300000"),
                        new BigDecimal("200000")
                );

        when(orderRepository.countPendingOrders()).thenReturn(2L);
        when(orderRepository.countOrdersBetweenDates(any(LocalDateTime.class), any(LocalDateTime.class)))
                .thenReturn(12L, 8L);
        when(orderRepository.count()).thenReturn(50L);

        when(bookRepository.findTop5ByStatusOrderBySoldCountDesc(BookStatus.published)).thenReturn(Collections.emptyList());
        when(bookRepository.findTop5ByStockQuantityLessThanEqualAndStatusOrderByStockQuantityAsc(5, BookStatus.published))
                .thenReturn(Collections.emptyList());

        when(orderRepository.getDailyRevenueSinceDate(any(LocalDateTime.class))).thenReturn(Collections.emptyList());
        when(orderRepository.getMonthlyRevenueBetweenDates(any(LocalDateTime.class), any(LocalDateTime.class)))
                .thenReturn(List.of(
                        new Object[]{3, new BigDecimal("400000"), 3L},
                        new Object[]{12, new BigDecimal("1500000"), 12L}
                ));

        when(bookRepository.count()).thenReturn(20L);
        when(orderItemRepository.sumTotalBooksSold()).thenReturn(45L);
        when(orderItemRepository.sumBooksSoldBetweenDates(any(LocalDateTime.class), any(LocalDateTime.class)))
                .thenReturn(15L, 10L);

        when(userRepository.count()).thenReturn(10L);
        when(userRepository.countByRole(UserRole.customer)).thenReturn(7L);
        when(userRepository.countByRoleAndCreatedAtBetween(eq(UserRole.customer), any(LocalDateTime.class), any(LocalDateTime.class)))
                .thenReturn(4L, 2L);

        Category rootLit = Category.builder().id(2L).name("Sách Văn Học").slug("sach-van-hoc").parent(null).build();
        Category childLit = Category.builder().id(9L).name("Tiểu Thuyết").slug("tieu-thuyet").parent(rootLit).build();
        Category rootEcon = Category.builder().id(1L).name("Sách Kinh Tế").slug("sach-kinh-te").parent(null).build();

        Book book1 = Book.builder().id(1L).title("Book 1").categories(List.of(rootLit, childLit)).build();
        Book book2 = Book.builder().id(2L).title("Book 2").categories(List.of(rootEcon)).build();

        when(orderItemRepository.sumRevenueByBook()).thenReturn(List.of(
                new Object[]{1L, new BigDecimal("750000")},
                new Object[]{2L, new BigDecimal("250000")}
        ));
        when(bookRepository.findAllById(List.of(1L, 2L))).thenReturn(List.of(book1, book2));

        DashboardStatsResponse stats = dashboardService.getDashboardStats();

        assertThat(stats.getCurrentMonthRevenue()).isEqualByComparingTo("1500000");
        assertThat(stats.getRevenueGrowthRate()).isEqualTo(50.0);
        assertThat(stats.getTodayRevenue()).isEqualByComparingTo("300000");
        assertThat(stats.getTodayRevenueGrowthRate()).isEqualTo(50.0);

        assertThat(stats.getPendingOrderCount()).isEqualTo(2L);
        assertThat(stats.getCurrentMonthOrders()).isEqualTo(12L);
        assertThat(stats.getOrdersGrowthRate()).isEqualTo(50.0);

        assertThat(stats.getTotalBooksSold()).isEqualTo(45L);
        assertThat(stats.getCurrentMonthBooksSold()).isEqualTo(15L);
        assertThat(stats.getBooksSoldGrowthRate()).isEqualTo(50.0);

        assertThat(stats.getTotalCustomers()).isEqualTo(7L);
        assertThat(stats.getNewCustomersCurrentMonth()).isEqualTo(4L);
        assertThat(stats.getCustomersGrowthRate()).isEqualTo(100.0);

        assertThat(stats.getLowStockBooks()).isEmpty();
        assertThat(stats.getMonthlyRevenueCurrentYear()).hasSize(12);
        assertThat(stats.getMonthlyRevenueCurrentYear().get(2).getRevenue()).isEqualByComparingTo("400000");
        assertThat(stats.getMonthlyRevenueCurrentYear().get(11).getRevenue()).isEqualByComparingTo("1500000");

        // Ensure book1 belonging to both rootLit and childLit is NOT double-counted
        assertThat(stats.getCategoryRevenueShares()).hasSize(2);
        assertThat(stats.getCategoryRevenueShares().get(0).getName()).isEqualTo("Sách Văn Học");
        assertThat(stats.getCategoryRevenueShares().get(0).getPercent()).isEqualTo(75.0);
        assertThat(stats.getCategoryRevenueShares().get(1).getName()).isEqualTo("Sách Kinh Tế");
        assertThat(stats.getCategoryRevenueShares().get(1).getPercent()).isEqualTo(25.0);
    }

    @Test
    void getReportStats_computesFinancialsPaymentSharesTopBooksAndCancelReasons() {
        LocalDateTime now = LocalDateTime.now();

        // Book costPrice hiện tại đã tăng lên 90k sau đợt nhập mới,
        // nhưng order cũ phải giữ nguyên snapshot costPrice = 60k lúc bán.
        Book book1 = Book.builder()
                .id(1L)
                .title("Đắc Nhân Tâm")
                .slug("dac-nhan-tam")
                .sku("BOK-DNT-01")
                .salePrice(new BigDecimal("100000"))
                .costPrice(new BigDecimal("90000"))
                .stockQuantity(50)
                .build();

        // Đơn 1: 200k sách + 30k ship - 20k voucher = 210k totalAmount -> doanh thu thuần = 180k, giá vốn = 2*60k = 120k, lãi = 60k
        Order paidVnpay = Order.builder()
                .id(1L)
                .subtotal(new BigDecimal("200000"))
                .shippingFee(new BigDecimal("30000"))
                .discountAmount(new BigDecimal("20000"))
                .totalAmount(new BigDecimal("210000"))
                .paymentMethod(PaymentMethod.vnpay)
                .paymentStatus(PaymentStatus.paid)
                .orderStatus(OrderStatus.completed)
                .createdAt(now)
                .build();
        paidVnpay.setItems(List.of(
                OrderItem.builder()
                        .book(book1)
                        .quantity(2)
                        .costPrice(new BigDecimal("60000"))
                        .totalPrice(new BigDecimal("200000"))
                        .build()
        ));

        // Đơn 2: 100k sách + 30k ship - 0 voucher = 130k totalAmount -> doanh thu thuần = 100k, giá vốn = 1*60k = 60k, lãi = 40k
        Order paidCod = Order.builder()
                .id(2L)
                .subtotal(new BigDecimal("100000"))
                .shippingFee(new BigDecimal("30000"))
                .discountAmount(BigDecimal.ZERO)
                .totalAmount(new BigDecimal("130000"))
                .paymentMethod(PaymentMethod.cod)
                .paymentStatus(PaymentStatus.paid)
                .orderStatus(OrderStatus.completed)
                .createdAt(now)
                .build();
        paidCod.setItems(List.of(
                OrderItem.builder()
                        .book(book1)
                        .quantity(1)
                        .costPrice(new BigDecimal("60000"))
                        .totalPrice(new BigDecimal("100000"))
                        .build()
        ));

        Order cancelledOrder = Order.builder()
                .id(3L)
                .subtotal(new BigDecimal("100000"))
                .shippingFee(new BigDecimal("30000"))
                .discountAmount(BigDecimal.ZERO)
                .totalAmount(new BigDecimal("130000"))
                .paymentMethod(PaymentMethod.cod)
                .paymentStatus(PaymentStatus.unpaid)
                .orderStatus(OrderStatus.cancelled)
                .cancelledReason("Khách hàng đổi ý")
                .createdAt(now)
                .build();

        when(orderRepository.findOrdersWithItemsBetweenDates(any(LocalDateTime.class), any(LocalDateTime.class)))
                .thenReturn(List.of(paidVnpay, paidCod, cancelledOrder));
        when(orderRepository.sumRevenueBetweenDates(any(LocalDateTime.class), any(LocalDateTime.class)))
                .thenReturn(new BigDecimal("140000"));
        when(orderRepository.countValidOrdersBetweenDates(any(LocalDateTime.class), any(LocalDateTime.class)))
                .thenReturn(1L);

        when(orderItemRepository.findTopSellingBookAggregates(any(Pageable.class)))
                .thenReturn(Collections.singletonList(new Object[]{1L, 3L, new BigDecimal("300000")}));
        when(bookRepository.findAllById(List.of(1L))).thenReturn(List.of(book1));

        AdminReportResponse report = dashboardService.getReportStats("this_month");

        assertThat(report.getTotalRevenue()).isEqualByComparingTo("280000"); // (200k - 20k) + 100k, không gồm 60k ship
        assertThat(report.getRevenueGrowth()).isEqualTo(100.0);
        assertThat(report.getEstimatedProfit()).isEqualByComparingTo("100000"); // 280k - (3 * 60k) = 100k
        assertThat(report.getProfitMargin()).isEqualTo(35.7);
        assertThat(report.getCompletedOrders()).isEqualTo(2L);
        assertThat(report.getAvgOrderValue()).isEqualByComparingTo("140000");
        assertThat(report.getCancelledOrders()).isEqualTo(1L);
        assertThat(report.getCancelRate()).isEqualTo(33.3);
        assertThat(report.getOnlinePaymentPercent()).isEqualTo(64.3);

        assertThat(report.getChartData()).hasSize(4);
        assertThat(report.getPaymentMethodShares()).hasSize(2);
        assertThat(report.getPaymentMethodShares().get(0).getCode()).isEqualTo("vnpay");
        assertThat(report.getTopSellingBooks()).hasSize(1);
        assertThat(report.getTopSellingBooks().get(0).getTotalRevenue()).isEqualByComparingTo("300000");
        assertThat(report.getCancellationReasons()).hasSize(1);
        assertThat(report.getCancellationReasons().get(0).getReason()).isEqualTo("Khách hàng đổi ý");
        assertThat(report.getCancellationReasons().get(0).getPercent()).isEqualTo(100.0);
    }
}
