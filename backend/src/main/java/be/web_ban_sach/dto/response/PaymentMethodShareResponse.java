package be.web_ban_sach.dto.response;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.*;

import java.math.BigDecimal;

/**
 * Thống kê cơ cấu doanh thu theo từng phương thức thanh toán.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PaymentMethodShareResponse {

    private String code;

    private String name;

    private BigDecimal revenue;

    @JsonProperty("order_count")
    private Long orderCount;

    private Double percent;
}
