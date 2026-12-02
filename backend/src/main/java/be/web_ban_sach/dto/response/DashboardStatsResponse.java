package be.web_ban_sach.dto.response;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.*;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

/**
 * DTO dữ liệu tổng hợp cho trang Thống kê Bảng điều khiển Quản trị (Admin Dashboard).
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DashboardStatsResponse {

    @JsonProperty("current_month_revenue")
    private BigDecimal currentMonthRevenue;

    @JsonProperty("previous_month_revenue")
    private BigDecimal previousMonthRevenue;

    @JsonProperty("revenue_growth_rate")
    private Double revenueGrowthRate; // % tăng trưởng so với tháng trước (+15.5%)

    @JsonProperty("today_revenue")
    private BigDecimal todayRevenue;

    @JsonProperty("yesterday_revenue")
    private BigDecimal yesterdayRevenue;

    @JsonProperty("today_revenue_growth_rate")
    private Double todayRevenueGrowthRate;

    @JsonProperty("pending_order_count")
    private Long pendingOrderCount;

    @JsonProperty("current_month_orders")
    private Long currentMonthOrders;

    @JsonProperty("previous_month_orders")
    private Long previousMonthOrders;

    @JsonProperty("orders_growth_rate")
    private Double ordersGrowthRate;

    @JsonProperty("total_orders")
    private Long totalOrders;

    @JsonProperty("total_books")
    private Long totalBooks;

    @JsonProperty("total_books_sold")
    private Long totalBooksSold;

    @JsonProperty("current_month_books_sold")
    private Long currentMonthBooksSold;

    @JsonProperty("previous_month_books_sold")
    private Long previousMonthBooksSold;

    @JsonProperty("books_sold_growth_rate")
    private Double booksSoldGrowthRate;

    @JsonProperty("total_users")
    private Long totalUsers;

    @JsonProperty("total_customers")
    private Long totalCustomers;

    @JsonProperty("new_customers_current_month")
    private Long newCustomersCurrentMonth;

    @JsonProperty("new_customers_previous_month")
    private Long newCustomersPreviousMonth;

    @JsonProperty("customers_growth_rate")
    private Double customersGrowthRate;

    @Builder.Default
    @JsonProperty("top_selling_books")
    private List<TopSellingBookResponse> topSellingBooks = new ArrayList<>();

    @Builder.Default
    @JsonProperty("low_stock_books")
    private List<LowStockBookResponse> lowStockBooks = new ArrayList<>();

    @Builder.Default
    @JsonProperty("daily_revenue_last_7_days")
    private List<DailyRevenueResponse> dailyRevenueLast7Days = new ArrayList<>();

    @Builder.Default
    @JsonProperty("monthly_revenue_current_year")
    private List<MonthlyRevenueResponse> monthlyRevenueCurrentYear = new ArrayList<>();

    @Builder.Default
    @JsonProperty("category_revenue_shares")
    private List<CategoryRevenueShareResponse> categoryRevenueShares = new ArrayList<>();
}
