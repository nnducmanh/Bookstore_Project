package be.web_ban_sach.repository;

import be.web_ban_sach.entity.Order;
import be.web_ban_sach.entity.enums.OrderStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface OrderRepository extends JpaRepository<Order, Long>, JpaSpecificationExecutor<Order> {

    Optional<Order> findByOrderCode(String orderCode);

    boolean existsByOrderCode(String orderCode);

    Page<Order> findByUserIdOrderByCreatedAtDesc(Long userId, Pageable pageable);

    Page<Order> findByUserIdAndOrderStatusOrderByCreatedAtDesc(Long userId, OrderStatus orderStatus, Pageable pageable);

    /**
     * Tính tổng doanh thu thuần (tiền sách sau giảm giá, KHÔNG bao gồm phí ship thu hộ) từ các đơn đã thanh toán hoặc hoàn tất.
     */
    @Query("SELECT COALESCE(SUM(CASE WHEN (o.subtotal - COALESCE(o.discountAmount, 0)) > 0 THEN (o.subtotal - COALESCE(o.discountAmount, 0)) ELSE 0 END), 0) FROM Order o " +
           "WHERE o.createdAt >= :startDate AND o.createdAt <= :endDate " +
           "AND o.orderStatus != be.web_ban_sach.entity.enums.OrderStatus.cancelled " +
           "AND (o.paymentStatus IS NULL OR o.paymentStatus != be.web_ban_sach.entity.enums.PaymentStatus.refunded) " +
           "AND (o.paymentStatus = be.web_ban_sach.entity.enums.PaymentStatus.paid OR o.orderStatus = be.web_ban_sach.entity.enums.OrderStatus.completed)")
    BigDecimal sumRevenueBetweenDates(@Param("startDate") LocalDateTime startDate, @Param("endDate") LocalDateTime endDate);

    /**
     * Đếm số lượng đơn hàng mới cần xử lý (trạng thái pending hoặc confirmed).
     */
    @Query("SELECT COUNT(o.id) FROM Order o WHERE o.orderStatus IN (be.web_ban_sach.entity.enums.OrderStatus.pending, be.web_ban_sach.entity.enums.OrderStatus.confirmed)")
    Long countPendingOrders();

    /**
     * Thống kê doanh thu thuần (không gồm phí ship) và số lượng đơn hàng theo từng ngày từ startDate đến nay.
     */
    @Query("SELECT FUNCTION('DATE', o.createdAt), COALESCE(SUM(CASE WHEN (o.subtotal - COALESCE(o.discountAmount, 0)) > 0 THEN (o.subtotal - COALESCE(o.discountAmount, 0)) ELSE 0 END), 0), COUNT(o.id) " +
           "FROM Order o " +
           "WHERE o.createdAt >= :startDate " +
           "AND o.orderStatus != be.web_ban_sach.entity.enums.OrderStatus.cancelled " +
           "AND (o.paymentStatus IS NULL OR o.paymentStatus != be.web_ban_sach.entity.enums.PaymentStatus.refunded) " +
           "AND (o.paymentStatus = be.web_ban_sach.entity.enums.PaymentStatus.paid OR o.orderStatus = be.web_ban_sach.entity.enums.OrderStatus.completed) " +
           "GROUP BY FUNCTION('DATE', o.createdAt) ORDER BY FUNCTION('DATE', o.createdAt) ASC")
    List<Object[]> getDailyRevenueSinceDate(@Param("startDate") LocalDateTime startDate);

    /**
     * Đếm tổng số đơn hàng được tạo trong khoảng thời gian.
     */
    @Query("SELECT COUNT(o.id) FROM Order o WHERE o.createdAt >= :startDate AND o.createdAt <= :endDate")
    Long countOrdersBetweenDates(@Param("startDate") LocalDateTime startDate, @Param("endDate") LocalDateTime endDate);

    /**
     * Đếm số đơn hàng hợp lệ (đã thanh toán hoặc hoàn thành, loại trừ hủy/hoàn tiền) trong khoảng thời gian.
     */
    @Query("SELECT COUNT(o.id) FROM Order o " +
           "WHERE o.createdAt >= :startDate AND o.createdAt <= :endDate " +
           "AND o.orderStatus != be.web_ban_sach.entity.enums.OrderStatus.cancelled " +
           "AND (o.paymentStatus IS NULL OR o.paymentStatus != be.web_ban_sach.entity.enums.PaymentStatus.refunded) " +
           "AND (o.paymentStatus = be.web_ban_sach.entity.enums.PaymentStatus.paid OR o.orderStatus = be.web_ban_sach.entity.enums.OrderStatus.completed)")
    Long countValidOrdersBetweenDates(@Param("startDate") LocalDateTime startDate, @Param("endDate") LocalDateTime endDate);

    /**
     * Tải toàn bộ đơn hàng kèm chi tiết sách trong khoảng thời gian phục vụ tổng hợp báo cáo.
     */
    @Query("SELECT DISTINCT o FROM Order o LEFT JOIN FETCH o.items i LEFT JOIN FETCH i.book " +
           "WHERE o.createdAt >= :startDate AND o.createdAt <= :endDate")
    List<Order> findOrdersWithItemsBetweenDates(@Param("startDate") LocalDateTime startDate, @Param("endDate") LocalDateTime endDate);

    /**
     * Thống kê doanh thu thuần (không gồm phí ship) và số lượng đơn hàng theo từng tháng trong khoảng thời gian.
     */
    @Query("SELECT FUNCTION('MONTH', o.createdAt), COALESCE(SUM(CASE WHEN (o.subtotal - COALESCE(o.discountAmount, 0)) > 0 THEN (o.subtotal - COALESCE(o.discountAmount, 0)) ELSE 0 END), 0), COUNT(o.id) " +
           "FROM Order o " +
           "WHERE o.createdAt >= :startDate AND o.createdAt <= :endDate " +
           "AND o.orderStatus != be.web_ban_sach.entity.enums.OrderStatus.cancelled " +
           "AND (o.paymentStatus IS NULL OR o.paymentStatus != be.web_ban_sach.entity.enums.PaymentStatus.refunded) " +
           "AND (o.paymentStatus = be.web_ban_sach.entity.enums.PaymentStatus.paid OR o.orderStatus = be.web_ban_sach.entity.enums.OrderStatus.completed) " +
           "GROUP BY FUNCTION('MONTH', o.createdAt) ORDER BY FUNCTION('MONTH', o.createdAt) ASC")
    List<Object[]> getMonthlyRevenueBetweenDates(@Param("startDate") LocalDateTime startDate, @Param("endDate") LocalDateTime endDate);

    /**
     * Tìm các đơn hàng đang giao (shipping) quá hạn 7 ngày và không có khiếu nại để tự động hoàn tất.
     */
    @Query("SELECT o FROM Order o WHERE o.orderStatus = be.web_ban_sach.entity.enums.OrderStatus.shipping " +
           "AND (o.deliveryIssueReported IS NULL OR o.deliveryIssueReported = false) " +
           "AND COALESCE(o.shippedAt, o.updatedAt) <= :cutoffTime")
    List<Order> findOrdersForAutoCompletion(@Param("cutoffTime") LocalDateTime cutoffTime);
}
