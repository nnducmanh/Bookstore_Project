package be.web_ban_sach.dto.response;

import be.web_ban_sach.entity.enums.BookStatus;
import be.web_ban_sach.entity.enums.CoverType;
import com.fasterxml.jackson.annotation.JsonFormat;
import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

/**
 * DTO chi tiết toàn diện của một cuốn sách phục vụ trang chi tiết sản phẩm (/api/books/{slug}).
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BookDetailResponse {

    private Long id;
    private String title;
    private String slug;
    private String isbn;
    private String sku;
    private String description;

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

    private Integer pages;

    @JsonProperty("cover_type")
    private CoverType coverType;

    private String dimensions;
    private Integer weight;

    @JsonProperty("publication_year")
    private Integer publicationYear;

    private BookStatus status;

    @JsonProperty("view_count")
    private Long viewCount;

    @JsonProperty("sold_count")
    private Long soldCount;

    @JsonProperty("preview_file_url")
    private String previewFileUrl;

    @JsonProperty("preview_content")
    private String previewContent;

    @JsonProperty("has_preview")
    private Boolean hasPreview;

    @JsonProperty("average_rating")
    private Double averageRating;

    @JsonProperty("review_count")
    private Long reviewCount;

    private PublisherSummaryResponse publisher;

    @Builder.Default
    private List<AuthorSummaryResponse> authors = new ArrayList<>();

    @Builder.Default
    private List<CategorySummaryResponse> categories = new ArrayList<>();

    @Builder.Default
    private List<BookImageResponse> images = new ArrayList<>();

    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    @JsonProperty("created_at")
    private LocalDateTime createdAt;

    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    @JsonProperty("updated_at")
    private LocalDateTime updatedAt;
}
