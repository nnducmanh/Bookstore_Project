package be.web_ban_sach.controller;

import be.web_ban_sach.dto.response.ApiResponse;
import be.web_ban_sach.dto.response.AuthorSummaryResponse;
import be.web_ban_sach.entity.Author;
import be.web_ban_sach.exception.BadRequestException;
import be.web_ban_sach.exception.ResourceNotFoundException;
import be.web_ban_sach.repository.AuthorRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.text.Normalizer;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping({"/api/authors", "/api/v1/authors", "/api/admin/authors", "/api/v1/admin/authors"})
@RequiredArgsConstructor
public class AuthorController {

    private final AuthorRepository authorRepository;

    @GetMapping
    @Transactional(readOnly = true)
    public ResponseEntity<ApiResponse<List<AuthorSummaryResponse>>> getAllAuthors() {
        List<Author> authors = authorRepository.findAll();
        List<AuthorSummaryResponse> list = authors.stream()
                .map(a -> AuthorSummaryResponse.fromEntity(a, "Tác giả"))
                .toList();
        return ResponseEntity.ok(ApiResponse.success("Lấy danh sách tác giả thành công!", list));
    }

    @GetMapping("/{slug}")
    @Transactional(readOnly = true)
    public ResponseEntity<ApiResponse<AuthorSummaryResponse>> getAuthorBySlug(@PathVariable String slug) {
        return authorRepository.findBySlug(slug)
                .map(a -> ResponseEntity.ok(ApiResponse.success("Lấy thông tin tác giả thành công!", AuthorSummaryResponse.fromEntity(a, "Tác giả"))))
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'STAFF')")
    @Transactional
    public ResponseEntity<ApiResponse<AuthorSummaryResponse>> createAuthor(@RequestBody Map<String, Object> body) {
        String name = body.get("name") != null ? body.get("name").toString().trim() : "";
        String rawSlug = body.get("slug") != null ? body.get("slug").toString().trim().replaceAll("^/+", "") : "";
        String biography = body.get("biography") != null ? body.get("biography").toString().trim() : "";
        String avatarUrl = body.get("avatarUrl") != null ? body.get("avatarUrl").toString().trim()
                : (body.get("avatar") != null ? body.get("avatar").toString().trim() : null);

        if (name.isEmpty()) {
            throw new BadRequestException("Tên tác giả không được để trống!");
        }

        boolean slugProvided = !rawSlug.isEmpty();
        String slug = slugProvided ? toSlug(rawSlug) : toSlug(name);
        if (slug.isEmpty()) {
            slug = "tac-gia-" + System.currentTimeMillis();
        }

        if (slugProvided) {
            if (authorRepository.existsBySlug(slug)) {
                throw new BadRequestException("Slug tác giả '" + slug + "' đã tồn tại!");
            }
        } else {
            String baseSlug = slug;
            int suffix = 2;
            while (authorRepository.existsBySlug(slug)) {
                slug = baseSlug + "-" + suffix++;
            }
        }

        Author author = Author.builder()
                .name(name)
                .slug(slug)
                .biography(biography)
                .avatarUrl(avatarUrl)
                .build();

        Author saved = authorRepository.save(author);
        return ResponseEntity.ok(ApiResponse.success("Thêm mới tác giả thành công!", AuthorSummaryResponse.fromEntity(saved, "Tác giả")));
    }

    private String toSlug(String input) {
        if (input == null) return "";
        String normalized = Normalizer.normalize(input, Normalizer.Form.NFD)
                .replaceAll("\\p{InCombiningDiacriticalMarks}+", "")
                .replace('đ', 'd')
                .replace('Đ', 'D')
                .toLowerCase()
                .replaceAll("[^a-z0-9]+", "-")
                .replaceAll("^-+|-+$", "");
        return normalized;
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'STAFF')")
    @Transactional
    public ResponseEntity<ApiResponse<AuthorSummaryResponse>> updateAuthor(
            @PathVariable Long id,
            @RequestBody Map<String, Object> body) {
        Author author = authorRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy tác giả với ID: " + id));

        if (body.get("name") != null) {
            author.setName(body.get("name").toString().trim());
        }
        if (body.get("slug") != null) {
            String newSlug = body.get("slug").toString().trim().replaceAll("^/+", "");
            if (!newSlug.equals(author.getSlug()) && authorRepository.existsBySlug(newSlug)) {
                throw new BadRequestException("Slug tác giả '" + newSlug + "' đã tồn tại!");
            }
            author.setSlug(newSlug);
        }
        if (body.get("biography") != null) {
            author.setBiography(body.get("biography").toString().trim());
        }
        if (body.get("avatarUrl") != null || body.get("avatar") != null) {
            Object av = body.get("avatarUrl") != null ? body.get("avatarUrl") : body.get("avatar");
            author.setAvatarUrl(av != null ? av.toString().trim() : null);
        }

        Author saved = authorRepository.save(author);
        return ResponseEntity.ok(ApiResponse.success("Cập nhật tác giả thành công!", AuthorSummaryResponse.fromEntity(saved, "Tác giả")));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    @Transactional
    public ResponseEntity<ApiResponse<Void>> deleteAuthor(@PathVariable Long id) {
        Author author = authorRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy tác giả với ID: " + id));
        authorRepository.delete(author);
        return ResponseEntity.ok(ApiResponse.successMessage("Đã xóa tác giả thành công!"));
    }
}
