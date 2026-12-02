package be.web_ban_sach.controller;

import be.web_ban_sach.dto.response.AdminReportResponse;
import be.web_ban_sach.dto.response.ApiResponse;
import be.web_ban_sach.service.DashboardService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * Controller cung cấp dữ liệu Báo cáo & Phân tích Doanh thu cho Quản trị viên.
 */
@RestController
@RequestMapping({"/api/admin/reports", "/api/v1/admin/reports"})
@RequiredArgsConstructor
@PreAuthorize("hasAnyRole('ADMIN', 'STAFF')")
public class AdminReportController {

    private final DashboardService dashboardService;

    @GetMapping
    public ResponseEntity<ApiResponse<AdminReportResponse>> getReportStats(
            @RequestParam(defaultValue = "this_month") String period) {
        AdminReportResponse report = dashboardService.getReportStats(period);
        return ResponseEntity.ok(ApiResponse.success("Lấy dữ liệu báo cáo doanh thu thành công!", report));
    }
}
