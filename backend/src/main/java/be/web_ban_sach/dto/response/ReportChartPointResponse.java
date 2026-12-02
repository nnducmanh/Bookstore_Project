package be.web_ban_sach.dto.response;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.*;

import java.math.BigDecimal;

/**
 * Điểm dữ liệu biểu đồ doanh thu và lợi nhuận gộp ước tính theo kỳ báo cáo.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ReportChartPointResponse {

    private String label;

    private BigDecimal revenue;

    private BigDecimal profit;

    @JsonProperty("order_count")
    private Long orderCount;
}
