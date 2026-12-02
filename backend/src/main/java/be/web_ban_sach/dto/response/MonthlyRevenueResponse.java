package be.web_ban_sach.dto.response;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.*;

import java.math.BigDecimal;

/**
 * DTO doanh thu và số đơn hàng theo từng tháng trong năm phục vụ vẽ biểu đồ Dashboard.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class MonthlyRevenueResponse {

    private Integer month; // 1..12

    private String label; // Ví dụ: "T1/2026"

    @JsonProperty("short_label")
    private String shortLabel; // Ví dụ: "T1"

    private BigDecimal revenue;

    @JsonProperty("order_count")
    private Long orderCount;
}
