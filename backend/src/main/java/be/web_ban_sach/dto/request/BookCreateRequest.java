package be.web_ban_sach.dto.request;

import be.web_ban_sach.entity.enums.BookStatus;
import be.web_ban_sach.entity.enums.CoverType;
import jakarta.validation.constraints.*;
import lombok.*;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

/**
 * DTO yêu cầu tạo mới sách (Dành cho Quản trị viên/Nhân viên).
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BookCreateRequest {

    @NotBlank(message = "Tiêu đề sách không được để trống")
    @Size(max = 255, message = "Tiêu đề sách không được vượt quá 255 ký tự")
    private String title;

    private String slug;

    @Size(max = 20, message = "Mã ISBN không được vượt quá 20 ký tự")
    private String isbn;

    @Size(max = 64, message = "Mã SKU không được vượt quá 64 ký tự")
    private String sku;

    @NotNull(message = "Vui lòng chọn nhà xuất bản")
    private Long publisherId;

    @NotNull(message = "Giá gốc không được để trống")
    @DecimalMin(value = "0.0", inclusive = true, message = "Giá gốc phải lớn hơn hoặc bằng 0")
    private BigDecimal originalPrice;

    @NotNull(message = "Giá bán không được để trống")
    @DecimalMin(value = "0.0", inclusive = true, message = "Giá bán phải lớn hơn hoặc bằng 0")
    private BigDecimal salePrice;

    @DecimalMin(value = "0.0", inclusive = true, message = "Giá vốn phải lớn hơn hoặc bằng 0")
    private BigDecimal costPrice;

    @NotNull(message = "Số lượng tồn kho không được để trống")
    @Min(value = 0, message = "Số lượng tồn kho phải lớn hơn hoặc bằng 0")
    @Builder.Default
    private Integer stockQuantity = 0;

    private Integer pages;

    @Builder.Default
    private CoverType coverType = CoverType.paperback;

    private String dimensions;

    private Integer weight;

    private Integer publicationYear;

    private String description;

    private String previewFileUrl;

    private String previewContent;

    @Builder.Default
    private BookStatus status = BookStatus.published;

    @NotEmpty(message = "Sách phải thuộc về ít nhất một danh mục")
    @Builder.Default
    private List<Long> categoryIds = new ArrayList<>();

    @Builder.Default
    private List<BookAuthorRequest> authors = new ArrayList<>();

    @Builder.Default
    private List<Long> authorIds = new ArrayList<>();

    @Builder.Default
    private List<BookImageRequest> images = new ArrayList<>();
}
