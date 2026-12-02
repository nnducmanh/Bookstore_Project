package be.web_ban_sach.dto.response;

import lombok.*;

import java.math.BigDecimal;

/**
 * DTO cơ cấu doanh thu theo danh mục sách (root category) phục vụ biểu đồ tròn trên Dashboard.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CategoryRevenueShareResponse {

    private Long id;

    private String name;

    private String slug;

    private BigDecimal revenue;

    private Double percent;
}
