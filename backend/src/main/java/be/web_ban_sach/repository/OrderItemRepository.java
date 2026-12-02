package be.web_ban_sach.repository;

import be.web_ban_sach.entity.Order;
import be.web_ban_sach.entity.OrderItem;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface OrderItemRepository extends JpaRepository<OrderItem, Long> {

    List<OrderItem> findByOrderId(Long orderId);

    /**
     * Tìm danh sách đơn hàng đã mua thành công của một người dùng có chứa cuốn sách này.
     * Dùng để xác thực cờ 'is_verified_purchase = true' khi gửi bài đánh giá.
     */
    @Query("SELECT oi.order FROM OrderItem oi WHERE oi.book.id = :bookId AND oi.order.user.id = :userId AND oi.order.orderStatus IN ('completed', 'shipping', 'processing', 'confirmed')")
    List<Order> findPurchasedOrders(@Param("userId") Long userId, @Param("bookId") Long bookId);

    /**
     * Tính tổng số lượng cuốn sách đã bán ra từ các đơn hàng đã thanh toán hoặc đã hoàn thành (loại trừ đơn hủy/hoàn tiền).
     */
    @Query("SELECT COALESCE(SUM(oi.quantity), 0) FROM OrderItem oi " +
           "WHERE oi.order.orderStatus != be.web_ban_sach.entity.enums.OrderStatus.cancelled " +
           "AND (oi.order.paymentStatus IS NULL OR oi.order.paymentStatus != be.web_ban_sach.entity.enums.PaymentStatus.refunded) " +
           "AND (oi.order.paymentStatus = be.web_ban_sach.entity.enums.PaymentStatus.paid OR oi.order.orderStatus = be.web_ban_sach.entity.enums.OrderStatus.completed)")
    Long sumTotalBooksSold();

    /**
     * Tính số lượng sách đã bán ra trong khoảng thời gian (đơn đã thanh toán hoặc đã hoàn thành).
     */
    @Query("SELECT COALESCE(SUM(oi.quantity), 0) FROM OrderItem oi " +
           "WHERE oi.order.createdAt >= :startDate AND oi.order.createdAt <= :endDate " +
           "AND oi.order.orderStatus != be.web_ban_sach.entity.enums.OrderStatus.cancelled " +
           "AND (oi.order.paymentStatus IS NULL OR oi.order.paymentStatus != be.web_ban_sach.entity.enums.PaymentStatus.refunded) " +
           "AND (oi.order.paymentStatus = be.web_ban_sach.entity.enums.PaymentStatus.paid OR oi.order.orderStatus = be.web_ban_sach.entity.enums.OrderStatus.completed)")
    Long sumBooksSoldBetweenDates(@Param("startDate") LocalDateTime startDate, @Param("endDate") LocalDateTime endDate);

    /**
     * Tổng hợp doanh số bán hàng theo từng đầu sách (từ các đơn hợp lệ đã thanh toán hoặc hoàn thành).
     */
    @Query("SELECT b.id, COALESCE(SUM(oi.totalPrice), 0) FROM OrderItem oi " +
           "LEFT JOIN oi.book b " +
           "WHERE oi.order.orderStatus != be.web_ban_sach.entity.enums.OrderStatus.cancelled " +
           "AND (oi.order.paymentStatus IS NULL OR oi.order.paymentStatus != be.web_ban_sach.entity.enums.PaymentStatus.refunded) " +
           "AND (oi.order.paymentStatus = be.web_ban_sach.entity.enums.PaymentStatus.paid OR oi.order.orderStatus = be.web_ban_sach.entity.enums.OrderStatus.completed) " +
           "GROUP BY b.id")
    List<Object[]> sumRevenueByBook();

    /**
     * Thống kê Top sách bán chạy kèm tổng số lượng đã bán và tổng doanh số thực tế từ chi tiết đơn hàng.
     */
    @Query("SELECT b.id, COALESCE(SUM(oi.quantity), 0), COALESCE(SUM(oi.totalPrice), 0) FROM OrderItem oi " +
           "JOIN oi.book b " +
           "WHERE oi.order.orderStatus != be.web_ban_sach.entity.enums.OrderStatus.cancelled " +
           "AND (oi.order.paymentStatus IS NULL OR oi.order.paymentStatus != be.web_ban_sach.entity.enums.PaymentStatus.refunded) " +
           "AND (oi.order.paymentStatus = be.web_ban_sach.entity.enums.PaymentStatus.paid OR oi.order.orderStatus = be.web_ban_sach.entity.enums.OrderStatus.completed) " +
           "GROUP BY b.id ORDER BY SUM(oi.quantity) DESC, SUM(oi.totalPrice) DESC")
    List<Object[]> findTopSellingBookAggregates(Pageable pageable);
}
