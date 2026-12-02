package be.web_ban_sach.dto.response;

import be.web_ban_sach.entity.enums.BookStatus;
import be.web_ban_sach.entity.enums.CoverType;
import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.*;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

/**
 * DTO tóm tắt dữ liệu sách phục vụ hiển thị danh sách (Listing, Tìm kiếm, Trang chủ).
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BookSummaryResponse {

    private Long id;
    private String title;
    private String slug;
    private String sku;
    private String isbn;

    @JsonProperty("original_price")
    private BigDecimal originalPrice;

    @JsonProperty("sale_price")
    private BigDecimal salePrice;

    @JsonProperty("cost_price")
    private BigDecimal costPrice;

    @JsonProperty("discount_percent")
    private Integer discountPercent;

    @JsonProperty("stock_quantity")
    private Integer stockQuantity;

    @JsonProperty("cover_type")
    private CoverType coverType;

    private BookStatus status;

    @JsonProperty("thumbnail_url")
    private String thumbnailUrl;

    private PublisherSummaryResponse publisher;

    @Builder.Default
    private List<AuthorSummaryResponse> authors = new ArrayList<>();

    @Builder.Default
    private List<CategorySummaryResponse> categories = new ArrayList<>();

    @JsonProperty("sold_count")
    private Long soldCount;

    @JsonProperty("view_count")
    private Long viewCount;

    @JsonProperty("average_rating")
    private Double averageRating;

    @JsonProperty("review_count")
    private Long reviewCount;

    @JsonProperty("has_preview")
    private Boolean hasPreview;
}
