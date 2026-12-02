package be.web_ban_sach.dto.response;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.*;

import java.math.BigDecimal;

/**
 * DTO top sách bán chạy nhất hiển thị trên Dashboard.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TopSellingBookResponse {

    private Long id;

    private String title;

    private String slug;

    private String sku;

    @JsonProperty("author_name")
    private String authorName;

    @JsonProperty("category_name")
    private String categoryName;

    @JsonProperty("thumbnail_url")
    private String thumbnailUrl;

    @JsonProperty("original_price")
    private BigDecimal originalPrice;

    @JsonProperty("sale_price")
    private BigDecimal salePrice;

    @JsonProperty("sold_count")
    private Long soldCount;

    @JsonProperty("total_revenue")
    private BigDecimal totalRevenue;

    @JsonProperty("stock_quantity")
    private Integer stockQuantity;
}
