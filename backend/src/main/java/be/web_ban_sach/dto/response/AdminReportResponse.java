package be.web_ban_sach.dto.response;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.*;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

/**
 * DTO tổng hợp dữ liệu báo cáo & phân tích doanh thu theo kỳ (7 ngày, tháng này, quý này).
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AdminReportResponse {

    private String period;

    private String label;

    @JsonProperty("total_revenue")
    private BigDecimal totalRevenue;

    @JsonProperty("revenue_growth")
    private Double revenueGrowth;

    @JsonProperty("estimated_profit")
    private BigDecimal estimatedProfit;

    @JsonProperty("profit_margin")
    private Double profitMargin;

    @JsonProperty("completed_orders")
    private Long completedOrders;

    @JsonProperty("orders_growth")
    private Double ordersGrowth;

    @JsonProperty("avg_order_value")
    private BigDecimal avgOrderValue;

    @JsonProperty("cancelled_orders")
    private Long cancelledOrders;

    @JsonProperty("total_orders_in_period")
    private Long totalOrdersInPeriod;

    @JsonProperty("cancel_rate")
    private Double cancelRate;

    @JsonProperty("online_payment_percent")
    private Double onlinePaymentPercent;

    @Builder.Default
    @JsonProperty("chart_data")
    private List<ReportChartPointResponse> chartData = new ArrayList<>();

    @Builder.Default
    @JsonProperty("payment_method_shares")
    private List<PaymentMethodShareResponse> paymentMethodShares = new ArrayList<>();

    @Builder.Default
    @JsonProperty("top_selling_books")
    private List<TopSellingBookResponse> topSellingBooks = new ArrayList<>();

    @Builder.Default
    @JsonProperty("cancellation_reasons")
    private List<CancellationReasonResponse> cancellationReasons = new ArrayList<>();
}
