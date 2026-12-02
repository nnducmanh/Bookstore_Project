package be.web_ban_sach.service.impl;

import be.web_ban_sach.dto.request.AdminOrderFilterRequest;
import be.web_ban_sach.dto.request.CancelOrderRequest;
import be.web_ban_sach.dto.request.CheckoutItemRequest;
import be.web_ban_sach.dto.request.CheckoutRequest;
import be.web_ban_sach.dto.request.UpdateOrderStatusRequest;
import be.web_ban_sach.dto.response.OrderDetailResponse;
import be.web_ban_sach.dto.response.OrderSummaryResponse;
import be.web_ban_sach.dto.response.PageResponse;
import be.web_ban_sach.dto.response.VnPayResponse;
import be.web_ban_sach.entity.*;
import be.web_ban_sach.entity.enums.OrderStatus;
import be.web_ban_sach.entity.enums.PaymentMethod;
import be.web_ban_sach.entity.enums.PaymentStatus;
import be.web_ban_sach.exception.BadRequestException;
import be.web_ban_sach.exception.ForbiddenException;
import be.web_ban_sach.exception.ResourceNotFoundException;
import be.web_ban_sach.repository.*;
import be.web_ban_sach.service.AdminNotificationService;
import be.web_ban_sach.service.OrderService;
import be.web_ban_sach.service.PaymentService;
import jakarta.persistence.criteria.Predicate;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.math.BigDecimal;
import java.text.SimpleDateFormat;
import java.time.LocalDateTime;
import java.util.*;

/**
 * Cài đặt nghiệp vụ xử lý đặt hàng, thanh toán trực tuyến, hoàn kho và quản trị vòng đời đơn hàng.
 */
@Service
@RequiredArgsConstructor
public class OrderServiceImpl implements OrderService {

    private static final Logger log = LoggerFactory.getLogger(OrderServiceImpl.class);

    /** Giao hỏa tốc 2 giờ: phụ phí và khu vực áp dụng (khớp với trang thanh toán) */
    private static final String EXPRESS_DELIVERY = "express";
    private static final BigDecimal EXPRESS_DELIVERY_FEE = BigDecimal.valueOf(25000);
    private static final String EXPRESS_NOTE_TAG = "[GIAO HỎA TỐC 2H]";

    /** Địa chỉ thuộc Hà Nội hoặc TP.HCM (so khớp không dấu, chấp nhận "TP.HCM", "Sài Gòn") */
    private static boolean isExpressDeliveryArea(String address) {
        if (!StringUtils.hasText(address)) return false;
        String a = java.text.Normalizer.normalize(address.toLowerCase(), java.text.Normalizer.Form.NFD)
                .replaceAll("\\p{M}+", "")
                .replace('đ', 'd')
                .replaceAll("[^a-z0-9]+", " ");
        return a.contains("ha noi") || a.contains("ho chi minh") || a.contains("hcm") || a.contains("sai gon");
    }

    private final OrderRepository orderRepository;
    private final OrderItemRepository orderItemRepository;
    private final BookRepository bookRepository;
    private final UserRepository userRepository;
    private final CartRepository cartRepository;
    private final CouponRepository couponRepository;
    private final PaymentService paymentService;
    private final AdminNotificationService adminNotificationService;
    private final be.web_ban_sach.service.BookSoldCountService bookSoldCountService;

    @Override
    @Transactional
    public OrderDetailResponse checkout(Long userId, CheckoutRequest request, HttpServletRequest httpRequest) {
        if (userId == null) {
            throw new be.web_ban_sach.exception.UnauthorizedException("Vui lòng đăng nhập tài khoản trước khi đặt mua hàng!");
        }
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new be.web_ban_sach.exception.UnauthorizedException("Tài khoản không hợp lệ. Vui lòng đăng nhập lại!"));

        // 1. Thu thập danh sách sản phẩm cần đặt hàng
        List<CheckoutItemRequest> itemsToBuy = new ArrayList<>();
        if (request.getItems() != null && !request.getItems().isEmpty()) {
            itemsToBuy.addAll(request.getItems());
        } else if (user != null) {
            // Lấy từ giỏ hàng của user
            Optional<Cart> cartOpt = cartRepository.findByUserId(user.getId());
            if (cartOpt.isPresent() && cartOpt.get().getItems() != null && !cartOpt.get().getItems().isEmpty()) {
                for (CartItem ci : cartOpt.get().getItems()) {
                    itemsToBuy.add(CheckoutItemRequest.builder()
                            .bookId(ci.getBook().getId())
                            .quantity(ci.getQuantity())
                            .build());
                }
            }
        }

        if (itemsToBuy.isEmpty()) {
            throw new BadRequestException("Không có sản phẩm nào trong đơn hàng. Vui lòng chọn sản phẩm trước khi thanh toán!");
        }

        // Giao hỏa tốc: kiểm tra khu vực trước khi trừ tồn kho
        boolean isExpressDelivery = EXPRESS_DELIVERY.equalsIgnoreCase(request.getDeliveryMethod());
        if (isExpressDelivery && !isExpressDeliveryArea(request.getShippingAddress())) {
            throw new BadRequestException("Giao hỏa tốc 2 giờ chỉ áp dụng cho địa chỉ nội thành Hà Nội và TP.HCM!");
        }

        // 2. Kiểm tra tồn kho và chuẩn bị danh sách OrderItem
        BigDecimal subtotal = BigDecimal.ZERO;
        List<OrderItem> orderItems = new ArrayList<>();

        for (CheckoutItemRequest itemReq : itemsToBuy) {
            Book book = bookRepository.findById(itemReq.getBookId())
                    .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy sách với ID: " + itemReq.getBookId()));

            if (book.getStockQuantity() < itemReq.getQuantity()) {
                throw new BadRequestException("Sách '" + book.getTitle() + "' chỉ còn lại " + book.getStockQuantity() + " cuốn trong kho, không đủ số lượng bạn yêu cầu!");
            }

            // Trừ số lượng tồn kho để giữ hàng (soldCount chỉ tăng khi đơn được paid hoặc completed)
            int stockBefore = book.getStockQuantity();
            book.setStockQuantity(book.getStockQuantity() - itemReq.getQuantity());
            bookRepository.save(book);
            adminNotificationService.notifyStockDropped(book.getId(), book.getTitle(), stockBefore, book.getStockQuantity());

            BigDecimal lineTotal = book.getSalePrice().multiply(BigDecimal.valueOf(itemReq.getQuantity()));
            subtotal = subtotal.add(lineTotal);

            OrderItem orderItem = OrderItem.builder()
                    .book(book)
                    .bookTitle(book.getTitle())
                    .sku(book.getSku())
                    .price(book.getSalePrice())
                    .costPrice(book.getCostPrice() != null ? book.getCostPrice() : BigDecimal.ZERO)
                    .quantity(itemReq.getQuantity())
                    .totalPrice(lineTotal)
                    .build();
            orderItems.add(orderItem);
        }

        // 3. Tính phí vận chuyển (Đơn >= 250.000đ được FreeShip đồng bộ với FE, ngược lại tính phí 30.000đ)
        BigDecimal shippingFee = subtotal.compareTo(BigDecimal.valueOf(250000)) >= 0 ? BigDecimal.ZERO : BigDecimal.valueOf(30000);
        // Giao hỏa tốc cộng thêm phụ phí (kể cả khi đơn được miễn phí giao tiêu chuẩn), khớp với trang thanh toán
        if (isExpressDelivery) {
            shippingFee = shippingFee.add(EXPRESS_DELIVERY_FEE);
        }

        // 4. Kiểm tra và tính toán chính xác mã giảm giá (Coupon) nếu có
        BigDecimal discountAmount = BigDecimal.ZERO;
        Coupon appliedCoupon = null;
        if (StringUtils.hasText(request.getCouponCode())) {
            Coupon coupon = couponRepository.findByCode(request.getCouponCode().trim().toUpperCase())
                    .orElseThrow(() -> new BadRequestException("Mã giảm giá '" + request.getCouponCode() + "' không tồn tại!"));

            java.time.LocalDateTime now = java.time.LocalDateTime.now();
            if (!Boolean.TRUE.equals(coupon.getIsActive())) {
                throw new BadRequestException("Mã giảm giá '" + coupon.getCode() + "' hiện đang tạm khóa!");
            }
            if (coupon.getStartDate() != null && now.isBefore(coupon.getStartDate())) {
                throw new BadRequestException("Mã giảm giá '" + coupon.getCode() + "' chưa đến thời gian áp dụng!");
            }
            if (coupon.getEndDate() != null && now.isAfter(coupon.getEndDate())) {
                throw new BadRequestException("Mã giảm giá '" + coupon.getCode() + "' đã hết hạn sử dụng!");
            }
            if (coupon.getUsageLimit() != null && coupon.getUsedCount() != null && coupon.getUsedCount() >= coupon.getUsageLimit()) {
                throw new BadRequestException("Mã giảm giá '" + coupon.getCode() + "' đã hết lượt sử dụng!");
            }
            if (coupon.getMinOrderValue() != null && subtotal.compareTo(coupon.getMinOrderValue()) < 0) {
                throw new BadRequestException("Đơn hàng chưa đạt giá trị tối thiểu để áp dụng mã '" + coupon.getCode() + "'!");
            }

            appliedCoupon = coupon;
            if (coupon.getDiscountType() == be.web_ban_sach.entity.enums.DiscountType.percentage) {
                discountAmount = subtotal.multiply(coupon.getDiscountValue())
                        .divide(BigDecimal.valueOf(100), 0, java.math.RoundingMode.HALF_UP);
                if (coupon.getMaxDiscountAmount() != null && discountAmount.compareTo(coupon.getMaxDiscountAmount()) > 0) {
                    discountAmount = coupon.getMaxDiscountAmount();
                }
            } else {
                discountAmount = coupon.getDiscountValue();
            }

            coupon.setUsedCount((coupon.getUsedCount() != null ? coupon.getUsedCount() : 0) + 1);
            couponRepository.save(coupon);
        }

        BigDecimal totalAmount = subtotal.add(shippingFee).subtract(discountAmount);
        if (totalAmount.compareTo(BigDecimal.ZERO) < 0) {
            totalAmount = BigDecimal.ZERO;
        }

        // 5. Sinh mã đơn hàng duy nhất (Ví dụ: ORD-20261028-12345)
        String datePart = new SimpleDateFormat("yyyyMMdd").format(new Date());
        String randomPart = String.format("%05d", new Random().nextInt(100000));
        String orderCode = "ORD-" + datePart + "-" + randomPart;

        // 6. Lưu thực thể Order
        Order order = Order.builder()
                .orderCode(orderCode)
                .user(user)
                .coupon(appliedCoupon)
                .recipientName(request.getRecipientName().trim())
                .recipientPhone(request.getRecipientPhone().trim())
                .shippingAddress(request.getShippingAddress().trim())
                .subtotal(subtotal)
                .shippingFee(shippingFee)
                .discountAmount(discountAmount)
                .totalAmount(totalAmount)
                .paymentMethod(request.getPaymentMethod())
                .paymentStatus(PaymentStatus.unpaid)
                .orderStatus(OrderStatus.pending)
                // Ghi rõ đơn giao hỏa tốc để nhân viên ưu tiên xử lý (bảng orders chưa có cột riêng cho phương thức giao)
                .customerNotes(isExpressDelivery
                        ? EXPRESS_NOTE_TAG + (StringUtils.hasText(request.getCustomerNotes()) ? " " + request.getCustomerNotes().trim() : "")
                        : request.getCustomerNotes())
                .build();

        for (OrderItem oi : orderItems) {
            oi.setOrder(order);
        }
        order.setItems(orderItems);

        Order savedOrder = orderRepository.save(order);

        // 7. Xóa sạch giỏ hàng của user sau khi đặt hàng thành công
        if (user != null) {
            cartRepository.findByUserId(user.getId()).ifPresent(cart -> {
                cart.getItems().clear();
                cartRepository.save(cart);
            });
        }

        log.info("Đặt hàng thành công: Mã đơn [{}] - Tổng tiền: {} VNĐ", savedOrder.getOrderCode(), savedOrder.getTotalAmount());
        adminNotificationService.notifyAfterCommit(AdminNotificationService.TYPE_ORDER,
                "Đơn hàng mới " + savedOrder.getOrderCode(),
                savedOrder.getRecipientName() + " vừa đặt " + orderItems.size() + " sản phẩm, tổng "
                        + formatVnd(savedOrder.getTotalAmount()) + " (" + paymentLabel(savedOrder.getPaymentMethod()) + ").",
                "/admin/orders/" + savedOrder.getOrderCode());

        OrderDetailResponse response = OrderDetailResponse.fromEntity(savedOrder);

        // 8. Nếu phương thức thanh toán là VNPay, sinh URL thanh toán kèm theo phản hồi
        if (savedOrder.getPaymentMethod() == PaymentMethod.vnpay) {
            VnPayResponse vnpayResp = paymentService.createVnPayPaymentUrl(savedOrder, httpRequest);
            response.setPaymentUrl(vnpayResp.getPaymentUrl());
        }

        return response;
    }

    @Override
    @Transactional(readOnly = true)
    public PageResponse<OrderSummaryResponse> getMyOrders(Long userId, OrderStatus status, int page, int size) {
        Pageable pageable = PageRequest.of(Math.max(0, page), (size > 0 ? size : 10), Sort.by(Sort.Direction.DESC, "createdAt"));
        Page<Order> orderPage;

        if (status != null) {
            orderPage = orderRepository.findByUserIdAndOrderStatusOrderByCreatedAtDesc(userId, status, pageable);
        } else {
            orderPage = orderRepository.findByUserIdOrderByCreatedAtDesc(userId, pageable);
        }

        Page<OrderSummaryResponse> summaryPage = orderPage.map(OrderSummaryResponse::fromEntity);
        return PageResponse.fromPage(summaryPage);
    }

    @Override
    @Transactional(readOnly = true)
    public OrderDetailResponse getOrderDetail(Long userId, Long orderId, boolean isAdminOrStaff) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn hàng với ID: " + orderId));

        // Kiểm tra quyền: Người dùng chỉ được xem đơn hàng của chính mình (trừ khi là Admin/Staff)
        if (!isAdminOrStaff) {
            if (order.getUser() == null || !order.getUser().getId().equals(userId)) {
                throw new ForbiddenException("Bạn không có quyền truy cập vào thông tin đơn hàng này!");
            }
        }

        return OrderDetailResponse.fromEntity(order);
    }

    @Override
    @Transactional(readOnly = true)
    public OrderDetailResponse getOrderDetailByIdOrCode(Long userId, String idOrCode, boolean isAdminOrStaff) {
        Order order = resolveOrderByIdOrCode(idOrCode);
        if (!isAdminOrStaff) {
            if (order.getUser() == null || !order.getUser().getId().equals(userId)) {
                throw new ForbiddenException("Bạn không có quyền truy cập vào thông tin đơn hàng này!");
            }
        }
        return OrderDetailResponse.fromEntity(order);
    }

    @Override
    @Transactional(readOnly = true)
    public OrderDetailResponse trackOrder(String orderCode, String phone) {
        if (!StringUtils.hasText(orderCode)) {
            throw new BadRequestException("Vui lòng nhập mã đơn hàng cần tra cứu!");
        }
        Order order = orderRepository.findByOrderCode(orderCode.trim().toUpperCase())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn hàng với mã: " + orderCode));
        if (StringUtils.hasText(phone) && order.getRecipientPhone() != null) {
            String normalizedInputPhone = phone.replaceAll("\\s+", "");
            String normalizedOrderPhone = order.getRecipientPhone().replaceAll("\\s+", "");
            if (!normalizedOrderPhone.equals(normalizedInputPhone) && !normalizedOrderPhone.endsWith(normalizedInputPhone)) {
                throw new BadRequestException("Số điện thoại không khớp với mã đơn hàng này!");
            }
        }
        return OrderDetailResponse.fromEntity(order);
    }

    @Override
    @Transactional
    public OrderDetailResponse cancelOrderByIdOrCode(Long userId, String idOrCode, CancelOrderRequest request, boolean isAdminOrStaff) {
        Order order = resolveOrderByIdOrCode(idOrCode);
        return cancelOrder(userId, order.getId(), request, isAdminOrStaff);
    }

    private Order resolveOrderByIdOrCode(String idOrCode) {
        if (idOrCode != null && idOrCode.matches("^\\d+$")) {
            Long id = Long.parseLong(idOrCode);
            return orderRepository.findById(id)
                    .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn hàng với ID: " + id));
        }
        return orderRepository.findByOrderCode(idOrCode != null ? idOrCode.trim().toUpperCase() : "")
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn hàng với mã: " + idOrCode));
    }

    @Override
    @Transactional
    public OrderDetailResponse cancelOrder(Long userId, Long orderId, CancelOrderRequest request, boolean isAdminOrStaff) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn hàng với ID: " + orderId));

        // Kiểm tra quyền sở hữu
        if (!isAdminOrStaff) {
            if (order.getUser() == null || !order.getUser().getId().equals(userId)) {
                throw new ForbiddenException("Bạn không có quyền hủy đơn hàng này!");
            }
        }

        // Khách hàng chỉ có thể tự hủy đơn khi đơn còn ở trạng thái PENDING
        if (order.getOrderStatus() != OrderStatus.pending) {
            throw new BadRequestException("Chỉ có thể hủy đơn hàng khi đơn còn ở trạng thái Chờ xử lý (Pending). Đơn hàng hiện tại đang ở trạng thái: " + order.getOrderStatus());
        }

        // 1. Đổi trạng thái đơn sang CANCELLED và ghi nhận lý do
        boolean wasCounted = bookSoldCountService.isOrderCountedAsSold(order);
        order.setOrderStatus(OrderStatus.cancelled);
        if (order.getPaymentStatus() == PaymentStatus.paid) {
            order.setPaymentStatus(PaymentStatus.refunded);
        }
        String reason = (request != null && StringUtils.hasText(request.getReason())) ? request.getReason().trim() : "Khách hàng yêu cầu hủy đơn";
        order.setCancelledReason(reason);

        // 2. HOÀN TRẢ SỐ LƯỢNG TỒN KHO (stock_quantity) CHO TỪNG CUỐN SÁCH VÀ LƯỢT DÙNG COUPON
        if (order.getCoupon() != null) {
            Coupon cp = order.getCoupon();
            cp.setUsedCount(Math.max(0, (cp.getUsedCount() != null ? cp.getUsedCount() : 1) - 1));
            couponRepository.save(cp);
        }
        if (order.getItems() != null) {
            for (OrderItem item : order.getItems()) {
                Book book = item.getBook();
                if (book != null) {
                    book.setStockQuantity(book.getStockQuantity() + item.getQuantity());
                    bookRepository.save(book);
                    log.info("Hoàn trả tồn kho cho sách [{}]: +{} cuốn (Tồn kho mới: {})", book.getTitle(), item.getQuantity(), book.getStockQuantity());
                }
            }
        }
        bookSoldCountService.syncOnTransition(order, wasCounted);

        Order updatedOrder = orderRepository.save(order);
        log.info("Hủy đơn hàng thành công: Mã đơn [{}], Lý do: [{}]", updatedOrder.getOrderCode(), reason);
        if (!isAdminOrStaff) {
            adminNotificationService.notifyAfterCommit(AdminNotificationService.TYPE_ORDER_CANCELLED,
                    "Khách hủy đơn " + updatedOrder.getOrderCode(),
                    updatedOrder.getRecipientName() + " đã hủy đơn. Lý do: " + reason + ".",
                    "/admin/orders/" + updatedOrder.getOrderCode());
        }

        return OrderDetailResponse.fromEntity(updatedOrder);
    }

    @Override
    @Transactional(readOnly = true)
    public VnPayResponse retryVnPayPayment(Long userId, Long orderId, HttpServletRequest httpRequest) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn hàng với ID: " + orderId));

        if (order.getUser() == null || !order.getUser().getId().equals(userId)) {
            throw new ForbiddenException("Bạn không có quyền thanh toán cho đơn hàng này!");
        }

        if (order.getPaymentStatus() == PaymentStatus.paid) {
            throw new BadRequestException("Đơn hàng này đã được thanh toán thành công trước đó!");
        }

        if (order.getOrderStatus() == OrderStatus.cancelled) {
            throw new BadRequestException("Đơn hàng này đã bị hủy, không thể tiếp tục thanh toán!");
        }

        order.setPaymentMethod(PaymentMethod.vnpay);
        orderRepository.save(order);

        return paymentService.createVnPayPaymentUrl(order, httpRequest);
    }

    @Override
    @Transactional(readOnly = true)
    public PageResponse<OrderSummaryResponse> getAdminOrders(AdminOrderFilterRequest filterRequest) {
        Specification<Order> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();

            if (StringUtils.hasText(filterRequest.getOrderCode())) {
                predicates.add(cb.like(cb.lower(root.get("orderCode")), "%" + filterRequest.getOrderCode().trim().toLowerCase() + "%"));
            }
            if (StringUtils.hasText(filterRequest.getCustomerName())) {
                predicates.add(cb.like(cb.lower(root.get("recipientName")), "%" + filterRequest.getCustomerName().trim().toLowerCase() + "%"));
            }
            if (StringUtils.hasText(filterRequest.getCustomerPhone())) {
                predicates.add(cb.like(root.get("recipientPhone"), "%" + filterRequest.getCustomerPhone().trim() + "%"));
            }
            if (filterRequest.getOrderStatus() != null) {
                predicates.add(cb.equal(root.get("orderStatus"), filterRequest.getOrderStatus()));
            }
            if (filterRequest.getPaymentStatus() != null) {
                predicates.add(cb.equal(root.get("paymentStatus"), filterRequest.getPaymentStatus()));
            }
            if (filterRequest.getPaymentMethod() != null) {
                predicates.add(cb.equal(root.get("paymentMethod"), filterRequest.getPaymentMethod()));
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        };

        Pageable pageable = PageRequest.of(
                Math.max(0, filterRequest.getPage() != null ? filterRequest.getPage() : 0),
                (filterRequest.getSize() != null && filterRequest.getSize() > 0) ? filterRequest.getSize() : 10,
                Sort.by(Sort.Direction.DESC, "createdAt")
        );

        Page<Order> page = orderRepository.findAll(spec, pageable);
        return PageResponse.fromPage(page.map(OrderSummaryResponse::fromEntity));
    }

    @Override
    @Transactional
    public OrderDetailResponse updateOrderStatus(Long orderId, UpdateOrderStatusRequest request) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn hàng với ID: " + orderId));

        OrderStatus currentStatus = order.getOrderStatus();
        OrderStatus newStatus = request.getOrderStatus();

        if (currentStatus == newStatus) {
            return OrderDetailResponse.fromEntity(order);
        }

        if (currentStatus == OrderStatus.completed || currentStatus == OrderStatus.cancelled) {
            throw new BadRequestException("Đơn hàng đã ở trạng thái kết thúc (" + currentStatus + "), không thể thay đổi trạng thái!");
        }

        // Chặn Admin tự ấn hoàn thành trực tiếp: trạng thái completed phải do khách hàng xác nhận hoặc tự động sau 7 ngày
        if (newStatus == OrderStatus.completed) {
            throw new BadRequestException("Admin không thể tự ấn Hoàn thành đơn hàng. Đơn hàng sẽ hoàn thành khi Khách hàng xác nhận 'Đã nhận được hàng' hoặc hệ thống tự động hoàn tất sau 7 ngày giao hàng!");
        }

        // Nếu chuyển sang SHIPPING: lưu mốc thời gian bắt đầu giao hàng để tính 7 ngày tự động hoàn tất
        if (newStatus == OrderStatus.shipping) {
            order.setShippedAt(LocalDateTime.now());
            order.setDeliveryIssueReported(false);
        }

        // Nếu chuyển sang CANCELLED: hoàn kho, lượt dùng coupon và ghi nhận hoàn tiền nếu đã từng thanh toán
        boolean wasCounted = bookSoldCountService.isOrderCountedAsSold(order);
        if (newStatus == OrderStatus.cancelled) {
            refundAndRestoreStock(order, StringUtils.hasText(request.getNote()) ? request.getNote() : "Quản trị viên hủy đơn hàng");
        }

        order.setOrderStatus(newStatus);
        Order updated = orderRepository.save(order);
        bookSoldCountService.syncOnTransition(updated, wasCounted);
        log.info("Admin cập nhật trạng thái đơn [{}] từ [{}] sang [{}]", order.getOrderCode(), currentStatus, newStatus);

        return OrderDetailResponse.fromEntity(updated);
    }

    @Override
    @Transactional
    public OrderDetailResponse confirmOrderReceived(Long userId, String idOrCode) {
        Order order = resolveOrderByIdOrCode(idOrCode);
        if (order.getUser() == null || !order.getUser().getId().equals(userId)) {
            throw new ForbiddenException("Bạn không có quyền xác nhận đơn hàng này!");
        }
        if (order.getOrderStatus() != OrderStatus.shipping) {
            throw new BadRequestException("Chỉ có thể xác nhận nhận hàng khi đơn đang ở trạng thái Đang giao hàng (shipping)!");
        }

        boolean wasCounted = bookSoldCountService.isOrderCountedAsSold(order);
        order.setOrderStatus(OrderStatus.completed);
        order.setDeliveryIssueReported(false);
        if (order.getPaymentMethod() == PaymentMethod.cod && order.getPaymentStatus() == PaymentStatus.unpaid) {
            order.setPaymentStatus(PaymentStatus.paid);
        }

        Order updated = orderRepository.save(order);
        bookSoldCountService.syncOnTransition(updated, wasCounted);
        log.info("Khách hàng [{}] đã xác nhận nhận hàng thành công cho đơn [{}]", userId, order.getOrderCode());
        return OrderDetailResponse.fromEntity(updated);
    }

    @Override
    @Transactional
    public OrderDetailResponse reportDeliveryIssue(Long userId, String idOrCode, String reason) {
        Order order = resolveOrderByIdOrCode(idOrCode);
        if (order.getUser() == null || !order.getUser().getId().equals(userId)) {
            throw new ForbiddenException("Bạn không có quyền thao tác trên đơn hàng này!");
        }
        if (order.getOrderStatus() != OrderStatus.shipping) {
            throw new BadRequestException("Chỉ có thể báo chưa nhận được hàng khi đơn đang ở trạng thái Đang giao hàng (shipping)!");
        }

        String cleanReason = StringUtils.hasText(reason)
                ? reason.trim()
                : "Quá thời gian dự kiến nhưng khách hàng chưa nhận được kiện hàng";
        order.setDeliveryIssueReported(true);
        order.setDeliveryIssueReason(cleanReason);
        order.setDeliveryIssueReportedAt(LocalDateTime.now());

        Order updated = orderRepository.save(order);
        log.info("Khách hàng [{}] báo CHƯA NHẬN ĐƯỢC HÀNG cho đơn [{}], lý do: {}", userId, order.getOrderCode(), cleanReason);
        adminNotificationService.notifyAfterCommit(AdminNotificationService.TYPE_DELIVERY_ISSUE,
                "Sự cố giao hàng đơn " + updated.getOrderCode(),
                updated.getRecipientName() + " báo chưa nhận được hàng: " + cleanReason + ".",
                "/admin/orders/" + updated.getOrderCode());
        return OrderDetailResponse.fromEntity(updated);
    }

    @Override
    @Transactional
    public OrderDetailResponse resolveDeliveryIssue(Long orderId, String action, String adminNote) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn hàng với ID: " + orderId));

        if (order.getOrderStatus() != OrderStatus.shipping) {
            throw new BadRequestException("Đơn hàng không ở trạng thái Đang giao (shipping) để xử lý khiếu nại!");
        }

        String cleanAction = action != null ? action.trim().toUpperCase() : "CONTINUE_SHIPPING";
        String note = StringUtils.hasText(adminNote) ? adminNote.trim() : null;
        boolean wasCounted = bookSoldCountService.isOrderCountedAsSold(order);

        switch (cleanAction) {
            case "CONTINUE_SHIPPING" -> {
                // Gia hạn giao hàng & reset mốc 7 ngày
                order.setDeliveryIssueReported(false);
                order.setShippedAt(LocalDateTime.now());
                order.setAdminDeliveryNote(note != null ? note : "Shop đã làm việc với bưu cục, kiện hàng đang được ưu tiên giao tiếp cho bạn.");
                log.info("Admin xử lý khiếu nại đơn [{}]: Tiếp tục giao hàng & reset 7 ngày", order.getOrderCode());
            }
            case "CANCEL_REFUND" -> {
                // Xác nhận thất lạc / giao thất bại -> Hủy đơn, hoàn kho & hoàn tiền
                String cancelNote = note != null ? "Giao thất bại / Thất lạc hàng: " + note : "Giao hàng thất bại / Thất lạc bưu kiện (Admin xử lý khiếu nại)";
                order.setDeliveryIssueReported(false);
                order.setAdminDeliveryNote(cancelNote);
                refundAndRestoreStock(order, cancelNote);
                order.setOrderStatus(OrderStatus.cancelled);
                log.info("Admin xử lý khiếu nại đơn [{}]: Hủy đơn & Hoàn kho/Hoàn tiền", order.getOrderCode());
            }
            case "CONFIRM_DELIVERED" -> {
                // Sau khi kiểm tra, khách xác nhận đã nhận được hàng
                order.setDeliveryIssueReported(false);
                order.setAdminDeliveryNote(note != null ? note : "Đã đối soát với khách hàng và bưu cục: Khách đã nhận được sách.");
                order.setOrderStatus(OrderStatus.completed);
                if (order.getPaymentMethod() == PaymentMethod.cod && order.getPaymentStatus() == PaymentStatus.unpaid) {
                    order.setPaymentStatus(PaymentStatus.paid);
                }
                log.info("Admin xử lý khiếu nại đơn [{}]: Xác nhận đã giao thành công", order.getOrderCode());
            }
            default -> throw new BadRequestException("Hành động xử lý không hợp lệ: " + action);
        }

        Order updated = orderRepository.save(order);
        bookSoldCountService.syncOnTransition(updated, wasCounted);
        return OrderDetailResponse.fromEntity(updated);
    }

    /**
     * Tự động chuyển các đơn đang giao (shipping) sang hoàn thành (completed) nếu sau 7 ngày
     * khách không thao tác và không có khiếu nại "Chưa nhận được hàng".
     */
    @Scheduled(fixedRate = 3600000)
    @Transactional
    public void autoCompleteShippingOrdersAfterSevenDays() {
        LocalDateTime cutoff = LocalDateTime.now().minusDays(7);
        List<Order> eligibleOrders = orderRepository.findOrdersForAutoCompletion(cutoff);
        if (eligibleOrders.isEmpty()) return;

        for (Order order : eligibleOrders) {
            boolean wasCounted = bookSoldCountService.isOrderCountedAsSold(order);
            order.setOrderStatus(OrderStatus.completed);
            order.setDeliveryIssueReported(false);
            order.setAdminDeliveryNote("Hệ thống tự động hoàn tất đơn hàng sau 7 ngày giao hàng.");
            if (order.getPaymentMethod() == PaymentMethod.cod && order.getPaymentStatus() == PaymentStatus.unpaid) {
                order.setPaymentStatus(PaymentStatus.paid);
            }
            orderRepository.save(order);
            bookSoldCountService.syncOnTransition(order, wasCounted);
            log.info("Tự động hoàn thành đơn hàng [{}] sau 7 ngày ở trạng thái đang giao.", order.getOrderCode());
        }
    }

    private void refundAndRestoreStock(Order order, String reason) {
        if (order.getPaymentStatus() == PaymentStatus.paid) {
            order.setPaymentStatus(PaymentStatus.refunded);
        }
        if (order.getCoupon() != null) {
            Coupon cp = order.getCoupon();
            cp.setUsedCount(Math.max(0, (cp.getUsedCount() != null ? cp.getUsedCount() : 1) - 1));
            couponRepository.save(cp);
        }
        if (order.getItems() != null) {
            for (OrderItem item : order.getItems()) {
                Book book = item.getBook();
                if (book != null) {
                    book.setStockQuantity(book.getStockQuantity() + item.getQuantity());
                    bookRepository.save(book);
                }
            }
        }
        order.setCancelledReason(reason);
    }

    private static String formatVnd(BigDecimal amount) {
        if (amount == null) return "0đ";
        return String.format(java.util.Locale.US, "%,d", amount.longValue()).replace(',', '.') + "đ";
    }

    private static String paymentLabel(PaymentMethod method) {
        if (method == null) return "chưa chọn thanh toán";
        return switch (method) {
            case cod -> "COD";
            case vnpay -> "VNPay";
            case manual_bank -> "chuyển khoản";
            default -> method.name();
        };
    }
}
