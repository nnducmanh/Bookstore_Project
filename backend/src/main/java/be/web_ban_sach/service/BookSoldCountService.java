package be.web_ban_sach.service;

import be.web_ban_sach.entity.Book;
import be.web_ban_sach.entity.Order;
import be.web_ban_sach.entity.OrderItem;
import be.web_ban_sach.entity.enums.OrderStatus;
import be.web_ban_sach.entity.enums.PaymentStatus;
import be.web_ban_sach.repository.BookRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

/**
 * Đồng bộ cột books.sold_count theo đúng trạng thái thực tế của đơn hàng:
 * Chỉ tính đơn hàng đã thanh toán (paid) hoặc đã hoàn thành (completed),
 * loại trừ đơn đã hủy (cancelled) hoặc đã hoàn tiền (refunded).
 */
@Service
@RequiredArgsConstructor
public class BookSoldCountService {

    private final BookRepository bookRepository;

    public boolean isOrderCountedAsSold(Order order) {
        if (order == null) return false;
        return order.getOrderStatus() != OrderStatus.cancelled
                && order.getPaymentStatus() != PaymentStatus.refunded
                && (order.getPaymentStatus() == PaymentStatus.paid
                    || order.getOrderStatus() == OrderStatus.completed);
    }

    public void syncOnTransition(Order order, boolean wasCountedBefore) {
        boolean isCountedAfter = isOrderCountedAsSold(order);
        if (wasCountedBefore == isCountedAfter || order.getItems() == null) {
            return;
        }
        int deltaSign = isCountedAfter ? 1 : -1;
        for (OrderItem item : order.getItems()) {
            Book book = item.getBook();
            if (book != null && item.getQuantity() != null) {
                long currentSold = book.getSoldCount() != null ? book.getSoldCount() : 0L;
                long nextSold = Math.max(0L, currentSold + (long) deltaSign * item.getQuantity());
                book.setSoldCount(nextSold);
                bookRepository.save(book);
            }
        }
    }
}
