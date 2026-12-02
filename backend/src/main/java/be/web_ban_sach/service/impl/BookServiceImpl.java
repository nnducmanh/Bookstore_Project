package be.web_ban_sach.service.impl;

import be.web_ban_sach.dto.request.*;
import be.web_ban_sach.dto.response.*;
import be.web_ban_sach.entity.*;
import be.web_ban_sach.entity.enums.BookStatus;
import be.web_ban_sach.entity.enums.ReviewStatus;
import be.web_ban_sach.exception.BadRequestException;
import be.web_ban_sach.exception.ResourceNotFoundException;
import be.web_ban_sach.repository.*;
import be.web_ban_sach.service.BookService;
import be.web_ban_sach.service.CategoryService;
import be.web_ban_sach.service.GeminiEmbeddingService; // <-- Thêm import này
import be.web_ban_sach.util.SlugUtils;
import com.fasterxml.jackson.databind.ObjectMapper; // <-- Thêm import này
import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.JoinType;
import jakarta.persistence.criteria.Predicate;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.*;

@Service
@RequiredArgsConstructor
public class BookServiceImpl implements BookService {

    private static final Logger log = LoggerFactory.getLogger(BookServiceImpl.class);

    private final BookRepository bookRepository;
    private final CategoryRepository categoryRepository;
    private final AuthorRepository authorRepository;
    private final PublisherRepository publisherRepository;
    private final ReviewRepository reviewRepository;
    private final CategoryService categoryService;

    // 👇 Thêm 2 bean này cho Vector Embedding
    private final GeminiEmbeddingService geminiEmbeddingService;
    private final ObjectMapper objectMapper;

    @Override
    @Transactional(readOnly = true)
    public PageResponse<BookSummaryResponse> getBooks(BookFilterRequest filterRequest) {
        // ... (giữ nguyên code cũ của getBooks)
        Specification<Book> spec = (root, query, cb) -> {
            query.distinct(true);
            List<Predicate> predicates = new ArrayList<>();

            if (filterRequest.getStatus() != null) {
                predicates.add(cb.equal(root.get("status"), filterRequest.getStatus()));
            }

            Set<Long> targetCategoryIds = Collections.emptySet();
            if (StringUtils.hasText(filterRequest.getCategorySlug())) {
                targetCategoryIds = categoryService.getAllDescendantCategoryIdsBySlug(filterRequest.getCategorySlug().trim());
            } else if (filterRequest.getCategoryId() != null) {
                targetCategoryIds = categoryService.getAllDescendantCategoryIds(filterRequest.getCategoryId());
            }

            if (!targetCategoryIds.isEmpty()) {
                Join<Book, Category> categoryJoin = root.join("categories", JoinType.INNER);
                predicates.add(categoryJoin.get("id").in(targetCategoryIds));
            }

            if (StringUtils.hasText(filterRequest.getAuthorSlug())) {
                Join<Book, BookAuthor> bookAuthorJoin = root.join("bookAuthors", JoinType.INNER);
                Join<BookAuthor, Author> authorJoin = bookAuthorJoin.join("author", JoinType.INNER);
                predicates.add(cb.equal(authorJoin.get("slug"), filterRequest.getAuthorSlug().trim()));
            } else if (filterRequest.getAuthorId() != null) {
                Join<Book, BookAuthor> bookAuthorJoin = root.join("bookAuthors", JoinType.INNER);
                predicates.add(cb.equal(bookAuthorJoin.get("author").get("id"), filterRequest.getAuthorId()));
            }

            if (filterRequest.getPublisherId() != null) {
                predicates.add(cb.equal(root.get("publisher").get("id"), filterRequest.getPublisherId()));
            }

            if (filterRequest.getMinPrice() != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("salePrice"), filterRequest.getMinPrice()));
            }
            if (filterRequest.getMaxPrice() != null) {
                predicates.add(cb.lessThanOrEqualTo(root.get("salePrice"), filterRequest.getMaxPrice()));
            }

            if (filterRequest.getCoverType() != null) {
                predicates.add(cb.equal(root.get("coverType"), filterRequest.getCoverType()));
            }

            if (StringUtils.hasText(filterRequest.getKeyword())) {
                String pattern = "%" + filterRequest.getKeyword().trim().toLowerCase() + "%";
                Predicate titleMatch = cb.like(cb.lower(root.get("title")), pattern);
                Predicate descMatch = cb.like(cb.lower(root.get("description")), pattern);
                predicates.add(cb.or(titleMatch, descMatch));
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        };

        Sort sort;
        String sortOption = filterRequest.getSort() != null ? filterRequest.getSort().toLowerCase() : "newest";
        switch (sortOption) {
            case "price_asc" -> sort = Sort.by(Sort.Direction.ASC, "salePrice");
            case "price_desc" -> sort = Sort.by(Sort.Direction.DESC, "salePrice");
            case "best_seller", "sold" -> sort = Sort.by(Sort.Direction.DESC, "soldCount");
            case "rating" -> sort = Sort.by(Sort.Direction.DESC, "viewCount");
            default -> sort = Sort.by(Sort.Direction.DESC, "createdAt");
        }

        int pageIndex = Math.max(0, filterRequest.getPage() != null ? filterRequest.getPage() : 0);
        int pageSize = (filterRequest.getSize() != null && filterRequest.getSize() > 0) ? filterRequest.getSize() : 12;
        Pageable pageable = PageRequest.of(pageIndex, pageSize, sort);

        Page<Book> bookPage = bookRepository.findAll(spec, pageable);
        Page<BookSummaryResponse> responsePage = bookPage.map(this::mapToSummaryResponse);
        return PageResponse.fromPage(responsePage);
    }

    @Override
    @Transactional
    public BookDetailResponse getBookBySlug(String slug) {
        Book book = bookRepository.findBySlug(slug)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy sách với đường dẫn: " + slug));
        bookRepository.incrementViewCount(book.getId());
        return mapToDetailResponse(book);
    }

    @Override
    @Transactional(readOnly = true)
    public BookDetailResponse getBookById(Long id) {
        Book book = bookRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy sách với ID: " + id));
        return mapToDetailResponse(book);
    }

    @Override
    @Transactional
    public BookDetailResponse createBook(BookCreateRequest request) {
        Publisher publisher = publisherRepository.findById(request.getPublisherId())
                .orElseThrow(() -> new BadRequestException("Không tìm thấy Nhà xuất bản với ID: " + request.getPublisherId()));

        String slug = StringUtils.hasText(request.getSlug()) ? SlugUtils.toSlug(request.getSlug()) : SlugUtils.toSlug(request.getTitle());
        if (bookRepository.existsBySlug(slug)) {
            slug = slug + "-" + System.currentTimeMillis() % 100000;
        }

        String sku = StringUtils.hasText(request.getSku()) ? request.getSku().trim() : "SKU-" + System.currentTimeMillis();
        if (bookRepository.existsBySku(sku)) {
            throw new BadRequestException("Mã SKU '" + sku + "' đã tồn tại!");
        }

        if (StringUtils.hasText(request.getIsbn()) && bookRepository.existsByIsbn(request.getIsbn().trim())) {
            throw new BadRequestException("Mã ISBN '" + request.getIsbn() + "' đã tồn tại!");
        }

        List<Category> categories = categoryRepository.findAllById(request.getCategoryIds());
        if (categories.isEmpty()) {
            throw new BadRequestException("Vui lòng chọn ít nhất một danh mục hợp lệ!");
        }

        // 👇 Tự động tạo Vector Embedding từ Tiêu đề và Mô tả sách
        String embeddingJson = generateBookEmbedding(request.getTitle(), request.getDescription());

        Book book = Book.builder()
                .publisher(publisher)
                .title(request.getTitle().trim())
                .slug(slug)
                .isbn(StringUtils.hasText(request.getIsbn()) ? request.getIsbn().trim() : null)
                .sku(sku)
                .description(request.getDescription())
                .previewFileUrl(request.getPreviewFileUrl())
                .previewContent(request.getPreviewContent())
                .originalPrice(request.getOriginalPrice())
                .salePrice(request.getSalePrice())
                .costPrice(request.getCostPrice() != null ? request.getCostPrice() : BigDecimal.ZERO)
                .stockQuantity(request.getStockQuantity() != null ? request.getStockQuantity() : 0)
                .pages(request.getPages())
                .coverType(request.getCoverType() != null ? request.getCoverType() : be.web_ban_sach.entity.enums.CoverType.paperback)
                .dimensions(request.getDimensions())
                .weight(request.getWeight())
                .publicationYear(request.getPublicationYear())
                .status(request.getStatus() != null ? request.getStatus() : BookStatus.published)
                .categories(categories)
                .embedding(embeddingJson) // 👇 Lưu vector vào entity
                .build();

        Book savedBook = bookRepository.save(book);

        syncBookAuthors(savedBook, request.getAuthors(), request.getAuthorIds());
        syncBookImages(savedBook, request.getImages());

        Book reloadedBook = bookRepository.findById(savedBook.getId()).orElse(savedBook);
        log.info("Tạo mới sách thành công: ID [{}], Tiêu đề [{}]", reloadedBook.getId(), reloadedBook.getTitle());
        return mapToDetailResponse(reloadedBook);
    }

    @Override
    @Transactional
    public BookDetailResponse updateBook(Long id, BookUpdateRequest request) {
        Book book = bookRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy sách với ID: " + id));

        Publisher publisher = publisherRepository.findById(request.getPublisherId())
                .orElseThrow(() -> new BadRequestException("Không tìm thấy Nhà xuất bản với ID: " + request.getPublisherId()));
        book.setPublisher(publisher);

        if (StringUtils.hasText(request.getSlug())) {
            String newSlug = SlugUtils.toSlug(request.getSlug());
            if (!newSlug.equals(book.getSlug()) && bookRepository.existsBySlug(newSlug)) {
                throw new BadRequestException("Đường dẫn (slug) '" + newSlug + "' đã tồn tại!");
            }
            book.setSlug(newSlug);
        }

        if (StringUtils.hasText(request.getSku())) {
            String newSku = request.getSku().trim();
            if (!newSku.equals(book.getSku()) && bookRepository.existsBySku(newSku)) {
                throw new BadRequestException("Mã SKU '" + newSku + "' đã tồn tại!");
            }
            book.setSku(newSku);
        }

        if (StringUtils.hasText(request.getIsbn())) {
            String newIsbn = request.getIsbn().trim();
            if (!newIsbn.equals(book.getIsbn()) && bookRepository.existsByIsbn(newIsbn)) {
                throw new BadRequestException("Mã ISBN '" + newIsbn + "' đã tồn tại!");
            }
            book.setIsbn(newIsbn);
        }

        book.setTitle(request.getTitle().trim());
        book.setDescription(request.getDescription());
        book.setPreviewFileUrl(request.getPreviewFileUrl());
        book.setPreviewContent(request.getPreviewContent());
        book.setOriginalPrice(request.getOriginalPrice());
        book.setSalePrice(request.getSalePrice());
        if (request.getCostPrice() != null) {
            book.setCostPrice(request.getCostPrice());
        }
        if (request.getStockQuantity() != null) {
            book.setStockQuantity(request.getStockQuantity());
        }
        book.setPages(request.getPages());
        if (request.getCoverType() != null) {
            book.setCoverType(request.getCoverType());
        }
        book.setDimensions(request.getDimensions());
        book.setWeight(request.getWeight());
        book.setPublicationYear(request.getPublicationYear());
        if (request.getStatus() != null) {
            book.setStatus(request.getStatus());
        }

        // 👇 Cập nhật lại Vector Embedding khi thông tin sách thay đổi
        String embeddingJson = generateBookEmbedding(request.getTitle(), request.getDescription());
        if (embeddingJson != null) {
            book.setEmbedding(embeddingJson);
        }

        List<Category> categories = categoryRepository.findAllById(request.getCategoryIds());
        if (categories.isEmpty()) {
            throw new BadRequestException("Vui lòng chọn ít nhất một danh mục hợp lệ!");
        }
        book.setCategories(categories);

        book.getBookAuthors().clear();
        syncBookAuthors(book, request.getAuthors(), request.getAuthorIds());

        if (request.getImages() != null && !request.getImages().isEmpty()) {
            book.getImages().clear();
            syncBookImages(book, request.getImages());
        }

        Book updatedBook = bookRepository.save(book);
        log.info("Cập nhật sách thành công: ID [{}]", updatedBook.getId());
        return mapToDetailResponse(updatedBook);
    }

    @Override
    @Transactional
    public void deleteBook(Long id) {
        Book book = bookRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy sách với ID: " + id));
        book.setStatus(BookStatus.hidden);
        bookRepository.save(book);
        log.info("Đã ẩn sách với ID: [{}]", id);
    }

    @Override
    @Transactional
    public BookDetailResponse updateBookStock(Long id, Integer addedQuantity, Integer stockQuantity) {
        Book book = bookRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy sách với ID: " + id));
        if (stockQuantity != null) {
            book.setStockQuantity(Math.max(0, stockQuantity));
        } else if (addedQuantity != null) {
            int current = book.getStockQuantity() != null ? book.getStockQuantity() : 0;
            book.setStockQuantity(Math.max(0, current + addedQuantity));
        }
        Book saved = bookRepository.save(book);
        return mapToDetailResponse(saved);
    }

    @Override
    @Transactional
    public BookDetailResponse updateBookStatus(Long id, String statusStr) {
        Book book = bookRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy sách với ID: " + id));

        BookStatus status = BookStatus.published;
        if (statusStr != null) {
            try {
                status = BookStatus.valueOf(statusStr.toLowerCase());
            } catch (Exception e) {
                status = "hidden".equalsIgnoreCase(statusStr) ? BookStatus.hidden : BookStatus.published;
            }
        }
        book.setStatus(status);
        Book saved = bookRepository.save(book);
        log.info("Đã cập nhật trạng thái sách ID [{}] sang [{}]", id, status);
        return mapToDetailResponse(saved);
    }

    // 👇 Hàm phụ trợ tạo embedding JSON
    private String generateBookEmbedding(String title, String description) {
        try {
            String textToEmbed = title + " " + (description != null ? description : "");
            List<Double> vectorList = geminiEmbeddingService.getEmbedding(textToEmbed);
            if (vectorList != null && !vectorList.isEmpty()) {
                return objectMapper.writeValueAsString(vectorList);
            }
        } catch (Exception e) {
            log.error("Lỗi khi tạo embedding cho sách: {}", e.getMessage());
        }
        return null;
    }

    private void syncBookAuthors(Book book, List<BookAuthorRequest> authorsReq, List<Long> authorIds) {
        List<BookAuthor> list = book.getBookAuthors();
        if (authorsReq != null && !authorsReq.isEmpty()) {
            for (BookAuthorRequest req : authorsReq) {
                Author author = authorRepository.findById(req.getAuthorId())
                        .orElseThrow(() -> new BadRequestException("Không tìm thấy tác giả với ID: " + req.getAuthorId()));
                BookAuthor ba = BookAuthor.builder()
                        .id(new BookAuthorId(book.getId(), author.getId()))
                        .book(book)
                        .author(author)
                        .role(StringUtils.hasText(req.getRole()) ? req.getRole().trim() : "Tác giả")
                        .build();
                list.add(ba);
            }
        } else if (authorIds != null && !authorIds.isEmpty()) {
            for (Long authorId : authorIds) {
                Author author = authorRepository.findById(authorId)
                        .orElseThrow(() -> new BadRequestException("Không tìm thấy tác giả với ID: " + authorId));
                BookAuthor ba = BookAuthor.builder()
                        .id(new BookAuthorId(book.getId(), author.getId()))
                        .book(book)
                        .author(author)
                        .role("Tác giả")
                        .build();
                list.add(ba);
            }
        }
    }

    private void syncBookImages(Book book, List<BookImageRequest> imagesReq) {
        if (imagesReq == null || imagesReq.isEmpty()) {
            return;
        }
        List<BookImage> list = book.getImages();
        boolean hasPrimary = imagesReq.stream().anyMatch(img -> Boolean.TRUE.equals(img.getIsPrimary()));

        for (int i = 0; i < imagesReq.size(); i++) {
            BookImageRequest req = imagesReq.get(i);
            boolean isPrimary = Boolean.TRUE.equals(req.getIsPrimary()) || (!hasPrimary && i == 0);

            BookImage image = BookImage.builder()
                    .book(book)
                    .imageUrl(req.getImageUrl().trim())
                    .isPrimary(isPrimary)
                    .sortOrder(req.getSortOrder() != null ? req.getSortOrder() : i)
                    .build();
            list.add(image);
        }
    }

    @Override
    @Transactional(readOnly = true)
    public List<BookSummaryResponse> getPublishedSummariesByIds(List<Long> ids) {
        if (ids == null || ids.isEmpty()) return Collections.emptyList();
        Map<Long, Book> byId = new HashMap<>();
        for (Book book : bookRepository.findAllById(ids)) {
            if (book.getStatus() == BookStatus.published) byId.put(book.getId(), book);
        }
        List<BookSummaryResponse> result = new ArrayList<>();
        for (Long id : ids) {
            Book book = byId.get(id);
            if (book != null) result.add(mapToSummaryResponse(book));
        }
        return result;
    }

    private BookSummaryResponse mapToSummaryResponse(Book book) {
        RatingData ratingData = getRatingData(book.getId());

        String thumbnailUrl = null;
        if (book.getImages() != null && !book.getImages().isEmpty()) {
            thumbnailUrl = book.getImages().stream()
                    .filter(img -> Boolean.TRUE.equals(img.getIsPrimary()))
                    .findFirst()
                    .map(BookImage::getImageUrl)
                    .orElseGet(() -> book.getImages().get(0).getImageUrl());
        }

        List<AuthorSummaryResponse> authorList = Collections.emptyList();
        if (book.getBookAuthors() != null) {
            authorList = book.getBookAuthors().stream()
                    .map(ba -> AuthorSummaryResponse.fromEntity(ba.getAuthor(), ba.getRole()))
                    .toList();
        }

        List<CategorySummaryResponse> categoryList = Collections.emptyList();
        if (book.getCategories() != null) {
            categoryList = book.getCategories().stream()
                    .map(CategorySummaryResponse::fromEntity)
                    .toList();
        }

        return BookSummaryResponse.builder()
                .id(book.getId())
                .title(book.getTitle())
                .slug(book.getSlug())
                .sku(book.getSku())
                .isbn(book.getIsbn())
                .originalPrice(book.getOriginalPrice())
                .salePrice(book.getSalePrice())
                .costPrice(book.getCostPrice() != null ? book.getCostPrice() : BigDecimal.ZERO)
                .discountPercent(calculateDiscountPercent(book.getOriginalPrice(), book.getSalePrice()))
                .stockQuantity(book.getStockQuantity())
                .coverType(book.getCoverType())
                .status(book.getStatus())
                .thumbnailUrl(thumbnailUrl)
                .publisher(PublisherSummaryResponse.fromEntity(book.getPublisher()))
                .authors(authorList)
                .categories(categoryList)
                .soldCount(book.getSoldCount())
                .viewCount(book.getViewCount())
                .averageRating(ratingData.averageRating)
                .reviewCount(ratingData.reviewCount)
                .hasPreview(StringUtils.hasText(book.getPreviewFileUrl()))
                .build();
    }

    private BookDetailResponse mapToDetailResponse(Book book) {
        RatingData ratingData = getRatingData(book.getId());

        List<AuthorSummaryResponse> authorList = Collections.emptyList();
        if (book.getBookAuthors() != null) {
            authorList = book.getBookAuthors().stream()
                    .map(ba -> AuthorSummaryResponse.fromEntity(ba.getAuthor(), ba.getRole()))
                    .toList();
        }

        List<CategorySummaryResponse> categoryList = Collections.emptyList();
        if (book.getCategories() != null) {
            categoryList = book.getCategories().stream()
                    .map(CategorySummaryResponse::fromEntity)
                    .toList();
        }

        List<BookImageResponse> imageList = Collections.emptyList();
        if (book.getImages() != null) {
            imageList = book.getImages().stream()
                    .sorted(Comparator.comparing(BookImage::getIsPrimary).reversed().thenComparing(BookImage::getSortOrder))
                    .map(BookImageResponse::fromEntity)
                    .toList();
        }

        return BookDetailResponse.builder()
                .id(book.getId())
                .title(book.getTitle())
                .slug(book.getSlug())
                .isbn(book.getIsbn())
                .sku(book.getSku())
                .description(book.getDescription())
                .originalPrice(book.getOriginalPrice())
                .salePrice(book.getSalePrice())
                .costPrice(book.getCostPrice() != null ? book.getCostPrice() : BigDecimal.ZERO)
                .discountPercent(calculateDiscountPercent(book.getOriginalPrice(), book.getSalePrice()))
                .stockQuantity(book.getStockQuantity())
                .pages(book.getPages())
                .coverType(book.getCoverType())
                .dimensions(book.getDimensions())
                .weight(book.getWeight())
                .publicationYear(book.getPublicationYear())
                .status(book.getStatus())
                .viewCount(book.getViewCount())
                .soldCount(book.getSoldCount())
                .previewFileUrl(book.getPreviewFileUrl())
                .previewContent(book.getPreviewContent())
                .hasPreview(StringUtils.hasText(book.getPreviewFileUrl()))
                .averageRating(ratingData.averageRating)
                .reviewCount(ratingData.reviewCount)
                .publisher(PublisherSummaryResponse.fromEntity(book.getPublisher()))
                .authors(authorList)
                .categories(categoryList)
                .images(imageList)
                .createdAt(book.getCreatedAt())
                .updatedAt(book.getUpdatedAt())
                .build();
    }

    private RatingData getRatingData(Long bookId) {
        List<Object[]> rows = reviewRepository.getRatingSummaryByBookIdAndStatus(bookId, ReviewStatus.approved);
        if (!rows.isEmpty() && rows.get(0) != null) {
            Object[] row = rows.get(0);
            double avg = row[0] != null ? ((Number) row[0]).doubleValue() : 0.0;
            long count = row[1] != null ? ((Number) row[1]).longValue() : 0L;
            double roundedAvg = Math.round(avg * 10.0) / 10.0;
            return new RatingData(roundedAvg, count);
        }
        return new RatingData(0.0, 0L);
    }

    private Integer calculateDiscountPercent(BigDecimal original, BigDecimal sale) {
        if (original == null || sale == null || original.compareTo(BigDecimal.ZERO) <= 0) {
            return 0;
        }
        if (original.compareTo(sale) <= 0) {
            return 0;
        }
        BigDecimal diff = original.subtract(sale);
        return diff.multiply(BigDecimal.valueOf(100)).divide(original, 0, RoundingMode.HALF_UP).intValue();
    }

    private record RatingData(Double averageRating, Long reviewCount) {}
}