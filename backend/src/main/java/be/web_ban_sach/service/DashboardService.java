package be.web_ban_sach.service;

import be.web_ban_sach.dto.response.AdminReportResponse;
import be.web_ban_sach.dto.response.DashboardStatsResponse;

/**
 * Interface nghiệp vụ thống kê báo cáo Bảng điều khiển Quản trị (Admin Dashboard).
 */
public interface DashboardService {

    /**
     * Thống kê tổng hợp: Doanh thu tháng, % tăng trưởng, đơn cần xử lý, top bán chạy, top sắp hết hàng và biểu đồ 7 ngày.
     */
    DashboardStatsResponse getDashboardStats();

    /**
     * Thống kê báo cáo tài chính, phương thức thanh toán, top sách và lý do hủy đơn theo kỳ (7days | this_month | this_quarter).
     */
    AdminReportResponse getReportStats(String period);
}
