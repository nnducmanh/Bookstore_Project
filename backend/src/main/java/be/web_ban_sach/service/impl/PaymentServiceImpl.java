package be.web_ban_sach.service.impl;

import be.web_ban_sach.config.VnPayConfig;
import be.web_ban_sach.dto.response.VnPayResponse;
import be.web_ban_sach.entity.*;
import be.web_ban_sach.entity.enums.OrderStatus;
import be.web_ban_sach.entity.enums.PaymentGateway;
import be.web_ban_sach.entity.enums.PaymentStatus;
import be.web_ban_sach.entity.enums.TransactionStatus;
import be.web_ban_sach.exception.BadRequestException;
import be.web_ban_sach.exception.ResourceNotFoundException;
import be.web_ban_sach.repository.BookRepository;
import be.web_ban_sach.repository.CouponRepository;
import be.web_ban_sach.repository.OrderRepository;
import be.web_ban_sach.repository.PaymentTransactionRepository;
import be.web_ban_sach.service.PaymentService;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.UnsupportedEncodingException;
import java.math.BigDecimal;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.text.SimpleDateFormat;
import java.time.LocalDateTime;
import java.util.*;

/**
 * Cài đặt nghiệp vụ tích hợp cổng thanh toán trực tuyến VNPay Sandbox.
 */
@Service
@RequiredArgsConstructor
public class PaymentServiceImpl implements PaymentService {

    private static final Logger log = LoggerFactory.getLogger(PaymentServiceImpl.class);

    private final VnPayConfig vnPayConfig;
    private final OrderRepository orderRepository;
    private final PaymentTransactionRepository paymentTransactionRepository;
    private final BookRepository bookRepository;
    private final CouponRepository couponRepository;
    private final be.web_ban_sach.service.AdminNotificationService adminNotificationService;
    private final be.web_ban_sach.service.BookSoldCountService bookSoldCountService;
    private final ObjectMapper objectMapper = new ObjectMapper();

    @Override
    public VnPayResponse createVnPayPaymentUrl(Order order, HttpServletRequest request) {
        String vnpVersion = VnPayConfig.VNP_VERSION;
        String vnpCommand = VnPayConfig.VNP_COMMAND;
        String orderType = "other";
        long amount = order.getTotalAmount().multiply(BigDecimal.valueOf(100)).longValue();

        String vnpTxnRef = order.getOrderCode();
        String vnpIpAddr = getClientIp(request);
        String vnpTmnCode = vnPayConfig.getTmnCode();

        Map<String, String> vnpParams = new HashMap<>();
        vnpParams.put("vnp_Version", vnpVersion);
        vnpParams.put("vnp_Command", vnpCommand);
        vnpParams.put("vnp_TmnCode", vnpTmnCode);
        vnpParams.put("vnp_Amount", String.valueOf(amount));
        vnpParams.put("vnp_CurrCode", VnPayConfig.VNP_CURR_CODE);
        vnpParams.put("vnp_TxnRef", vnpTxnRef);
        vnpParams.put("vnp_OrderInfo", "Thanh toan don hang " + order.getOrderCode());
        vnpParams.put("vnp_OrderType", orderType);
        vnpParams.put("vnp_Locale", VnPayConfig.VNP_LOCALE);
        vnpParams.put("vnp_ReturnUrl", vnPayConfig.getReturnUrl());
        vnpParams.put("vnp_IpAddr", vnpIpAddr);

        // Ngày tạo giao dịch (Múi giờ GMT+7)
        Calendar cld = Calendar.getInstance(TimeZone.getTimeZone("Etc/GMT+7"));
        SimpleDateFormat formatter = new SimpleDateFormat("yyyyMMddHHmmss");
        String vnpCreateDate = formatter.format(cld.getTime());
        vnpParams.put("vnp_CreateDate", vnpCreateDate);

        // Thời gian hết hạn thanh toán (15 phút sau)
        cld.add(Calendar.MINUTE, 15);
        String vnpExpireDate = formatter.format(cld.getTime());
        vnpParams.put("vnp_ExpireDate", vnpExpireDate);

        // Sắp xếp các tham số theo thứ tự alphabet
        List<String> fieldNames = new ArrayList<>(vnpParams.keySet());
        Collections.sort(fieldNames);

        StringBuilder hashData = new StringBuilder();
        StringBuilder query = new StringBuilder();
        Iterator<String> itr = fieldNames.iterator();

        while (itr.hasNext()) {
            String fieldName = itr.next();
            String fieldValue = vnpParams.get(fieldName);
            if ((fieldValue != null) && (!fieldValue.isEmpty())) {
                try {
                    hashData.append(fieldName);
                    hashData.append('=');
                    hashData.append(URLEncoder.encode(fieldValue, StandardCharsets.US_ASCII.toString()));

                    query.append(URLEncoder.encode(fieldName, StandardCharsets.US_ASCII.toString()));
                    query.append('=');
                    query.append(URLEncoder.encode(fieldValue, StandardCharsets.US_ASCII.toString()));

                    if (itr.hasNext()) {
                        query.append('&');
                        hashData.append('&');
                    }
                } catch (UnsupportedEncodingException e) {
                    log.error("Lỗi mã hóa URL parameters VNPay", e);
                }
            }
        }

        String queryUrl = query.toString();
        String vnpSecureHash = vnPayConfig.hmacSHA512(vnPayConfig.getHashSecret(), hashData.toString());
        queryUrl += "&vnp_SecureHash=" + vnpSecureHash;

        String paymentUrl = vnPayConfig.getPayUrl() + "?" + queryUrl;
        log.info("Khởi tạo URL thanh toán VNPay thành công cho đơn [{}]", order.getOrderCode());

        return VnPayResponse.builder()
                .paymentUrl(paymentUrl)
                .orderCode(order.getOrderCode())
                .amount(order.getTotalAmount())
                .build();
    }

    @Override
    @Transactional
    public Map<String, String> processVnPayIpn(Map<String, String> params) {
        Map<String, String> response = new HashMap<>();

        // 1. Kiểm tra chữ ký Checksum
        String vnpSecureHash = params.get("vnp_SecureHash");
        Map<String, String> fields = new HashMap<>(params);
        fields.remove("vnp_SecureHashType");
        fields.remove("vnp_SecureHash");

        String calculatedHash = vnPayConfig.hashAllFields(fields);

        if (!calculatedHash.equalsIgnoreCase(vnpSecureHash)) {
            log.warn("VNPay IPN: Chữ ký Checksum không hợp lệ!");
            response.put("RspCode", "97");
            response.put("Message", "Invalid Checksum");
            return response;
        }

        // 2. Kiểm tra sự tồn tại của đơn hàng
        String orderCode = params.get("vnp_TxnRef");
        Optional<Order> orderOptional = orderRepository.findByOrderCode(orderCode);
        if (orderOptional.isEmpty()) {
            log.warn("VNPay IPN: Không tìm thấy đơn hàng mã [{}]", orderCode);
            response.put("RspCode", "01");
            response.put("Message", "Order not found");
            return response;
        }

        Order order = orderOptional.get();

        // 3. Kiểm tra số tiền thanh toán (VNPay nhân 100)
        long vnpAmount = Long.parseLong(params.get("vnp_Amount")) / 100;
        long orderAmount = order.getTotalAmount().longValue();
        if (vnpAmount != orderAmount) {
            log.warn("VNPay IPN: Số tiền không khớp! VNPay: {}, Đơn hàng: {}", vnpAmount, orderAmount);
            response.put("RspCode", "04");
            response.put("Message", "Invalid Amount");
            return response;
        }

        // 4. Kiểm tra trạng thái thanh toán hiện tại
        if (order.getPaymentStatus() == PaymentStatus.paid) {
            log.info("VNPay IPN: Đơn hàng [{}] đã được thanh toán trước đó", orderCode);
            response.put("RspCode", "02");
            response.put("Message", "Order already confirmed");
            return response;
        }

        // 5. Kiểm tra kết quả giao dịch từ VNPay
        String responseCode = params.get("vnp_ResponseCode");
        String transactionNo = params.get("vnp_TransactionNo");

        boolean isSuccess = "00".equals(responseCode);

        // Lưu bản ghi giao dịch vào bảng payment_transactions
        String payloadJson = null;
        try {
            payloadJson = objectMapper.writeValueAsString(params);
        } catch (Exception ignored) {}

        PaymentTransaction transaction = PaymentTransaction.builder()
                .order(order)
                .transactionCode(transactionNo)
                .gateway(PaymentGateway.vnpay)
                .amount(order.getTotalAmount())
                .status(isSuccess ? TransactionStatus.successful : TransactionStatus.failed)
                .responsePayload(payloadJson)
                .paidAt(isSuccess ? LocalDateTime.now() : null)
                .build();
        paymentTransactionRepository.save(transaction);

        if (isSuccess) {
            boolean wasCounted = bookSoldCountService.isOrderCountedAsSold(order);
            order.setPaymentStatus(PaymentStatus.paid);
            if (order.getOrderStatus() == OrderStatus.pending) {
                order.setOrderStatus(OrderStatus.confirmed);
            }
            orderRepository.save(order);
            bookSoldCountService.syncOnTransition(order, wasCounted);
            log.info("VNPay IPN: Thanh toán thành công cho đơn hàng [{}]", orderCode);
            notifyVnPayPaid(order);
        } else {
            autoCancelFailedOrder(order, "Thanh toán không thành công qua cổng thanh toán (Mã lỗi: " + responseCode + ")");
            log.warn("VNPay IPN: Giao dịch thất bại với mã lỗi: [{}] - Đã tự động hủy đơn", responseCode);
        }

        response.put("RspCode", "00");
        response.put("Message", "Confirm Success");
        return response;
    }

    @Override
    @Transactional
    public Order processVnPayReturn(Map<String, String> params) {
        String vnpSecureHash = params.get("vnp_SecureHash");
        Map<String, String> fields = new HashMap<>(params);
        fields.remove("vnp_SecureHashType");
        fields.remove("vnp_SecureHash");

        String calculatedHash = vnPayConfig.hashAllFields(fields);

        if (!calculatedHash.equalsIgnoreCase(vnpSecureHash)) {
            throw new BadRequestException("Chữ ký Checksum phản hồi từ VNPay không hợp lệ!");
        }

        String orderCode = params.get("vnp_TxnRef");
        Order order = orderRepository.findByOrderCode(orderCode)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn hàng mã: " + orderCode));

        String responseCode = params.get("vnp_ResponseCode");
        if ("00".equals(responseCode)) {
            if (order.getPaymentStatus() != PaymentStatus.paid) {
                boolean wasCounted = bookSoldCountService.isOrderCountedAsSold(order);
                order.setPaymentStatus(PaymentStatus.paid);
                if (order.getOrderStatus() == OrderStatus.pending) {
                    order.setOrderStatus(OrderStatus.confirmed);
                }
                order = orderRepository.save(order);
                bookSoldCountService.syncOnTransition(order, wasCounted);
                notifyVnPayPaid(order);
            }
        } else {
            autoCancelFailedOrder(order, "Tự động hủy do thanh toán không thành công (Mã lỗi: " + responseCode + ")");
        }

        return order;
    }

    private void autoCancelFailedOrder(Order order, String reason) {
        if (order.getOrderStatus() == OrderStatus.pending) {
            boolean wasCounted = bookSoldCountService.isOrderCountedAsSold(order);
            order.setOrderStatus(OrderStatus.cancelled);
            order.setPaymentStatus(PaymentStatus.unpaid);
            order.setCancelledReason(reason);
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
            orderRepository.save(order);
            bookSoldCountService.syncOnTransition(order, wasCounted);
            log.info("Hệ thống tự động hủy đơn [{}] do thanh toán thất bại.", order.getOrderCode());
        }
    }

    private String getClientIp(HttpServletRequest request) {
        String ipAddress = request.getHeader("X-Forwarded-For");
        if (ipAddress == null || ipAddress.isEmpty() || "unknown".equalsIgnoreCase(ipAddress)) {
            ipAddress = request.getHeader("Proxy-Client-IP");
        }
        if (ipAddress == null || ipAddress.isEmpty() || "unknown".equalsIgnoreCase(ipAddress)) {
            ipAddress = request.getHeader("WL-Proxy-Client-IP");
        }
        if (ipAddress == null || ipAddress.isEmpty() || "unknown".equalsIgnoreCase(ipAddress)) {
            ipAddress = request.getRemoteAddr();
            if ("0:0:0:0:0:0:0:1".equals(ipAddress)) {
                ipAddress = "127.0.0.1";
            }
        }
        if (ipAddress != null && ipAddress.contains(",")) {
            ipAddress = ipAddress.split(",")[0].trim();
        }
        return ipAddress != null ? ipAddress : "127.0.0.1";
    }

    private void notifyVnPayPaid(Order order) {
        adminNotificationService.notifyAfterCommit(be.web_ban_sach.service.AdminNotificationService.TYPE_PAYMENT,
                "Đã nhận thanh toán VNPay " + order.getOrderCode(),
                order.getRecipientName() + " đã thanh toán "
                        + String.format(java.util.Locale.US, "%,d", order.getTotalAmount().longValue()).replace(',', '.')
                        + "đ qua VNPay. Đơn đã chuyển sang Đã xác nhận.",
                "/admin/orders/" + order.getOrderCode());
    }
}
