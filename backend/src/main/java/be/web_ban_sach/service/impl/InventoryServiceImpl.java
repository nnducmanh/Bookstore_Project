package be.web_ban_sach.service.impl;

import be.web_ban_sach.dto.request.CreatePurchaseOrderRequest;
import be.web_ban_sach.dto.request.PurchaseOrderItemRequest;
import be.web_ban_sach.dto.request.SupplierRequest;
import be.web_ban_sach.dto.response.InventoryMovementResponse;
import be.web_ban_sach.dto.response.PurchaseOrderItemResponse;
import be.web_ban_sach.dto.response.PurchaseOrderResponse;
import be.web_ban_sach.dto.response.SupplierResponse;
import be.web_ban_sach.entity.*;
import be.web_ban_sach.entity.enums.MovementType;
import be.web_ban_sach.entity.enums.PurchaseOrderStatus;
import be.web_ban_sach.entity.enums.PurchasePaymentStatus;
import be.web_ban_sach.exception.BadRequestException;
import be.web_ban_sach.exception.ResourceNotFoundException;
import be.web_ban_sach.repository.*;
import be.web_ban_sach.service.InventoryService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class InventoryServiceImpl implements InventoryService {

    private final SupplierRepository supplierRepository;
    private final PurchaseOrderRepository purchaseOrderRepository;
    private final InventoryMovementRepository inventoryMovementRepository;
    private final BookRepository bookRepository;
    private final UserRepository userRepository;

    @Override
    @Transactional(readOnly = true)
    public List<SupplierResponse> getAllSuppliers() {
        return supplierRepository.findAll().stream()
                .map(this::mapToSupplierResponse)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional
    public SupplierResponse createSupplier(SupplierRequest request) {
        if (supplierRepository.findByCode(request.getCode().trim().toUpperCase()).isPresent()) {
            throw new BadRequestException("Mã nhà cung cấp đã tồn tại: " + request.getCode());
        }

        Supplier supplier = Supplier.builder()
                .code(request.getCode().trim().toUpperCase())
                .name(request.getName().trim())
                .contactName(request.getContactName())
                .phone(request.getPhone())
                .email(request.getEmail())
                .address(request.getAddress())
                .taxCode(request.getTaxCode())
                .status(request.getStatus() != null ? request.getStatus() : "active")
                .debtAmount(BigDecimal.ZERO)
                .note(request.getNote())
                .build();

        return mapToSupplierResponse(supplierRepository.save(supplier));
    }

    @Override
    @Transactional
    public SupplierResponse toggleSupplierStatus(Long id, String status) {
        Supplier supplier = supplierRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy Nhà cung cấp ID: " + id));

        String newStatus = status;
        if (newStatus == null || newStatus.isBlank()) {
            newStatus = "active".equalsIgnoreCase(supplier.getStatus()) ? "inactive" : "active";
        }
        supplier.setStatus(newStatus.toLowerCase().trim());
        return mapToSupplierResponse(supplierRepository.save(supplier));
    }

    @Override
    @Transactional(readOnly = true)
    public Page<PurchaseOrderResponse> getPurchaseOrders(PurchaseOrderStatus status, Pageable pageable) {
        Page<PurchaseOrder> orders = (status != null)
                ? purchaseOrderRepository.findByStatus(status, pageable)
                : purchaseOrderRepository.findAll(pageable);
        return orders.map(this::mapToPurchaseOrderResponse);
    }

    @Override
    @Transactional(readOnly = true)
    public PurchaseOrderResponse getPurchaseOrderDetail(Long id) {
        PurchaseOrder po = purchaseOrderRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy phiếu nhập kho ID: " + id));
        return mapToPurchaseOrderResponse(po);
    }

    @Override
    @Transactional
    public PurchaseOrderResponse createPurchaseOrder(CreatePurchaseOrderRequest request, Long creatorId) {
        Supplier supplier = supplierRepository.findById(request.getSupplierId())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy Nhà cung cấp ID: " + request.getSupplierId()));
        if ("inactive".equalsIgnoreCase(supplier.getStatus())) {
            throw new BadRequestException("Nhà cung cấp [" + supplier.getName() + "] hiện đã ngừng hợp tác, không thể tạo phiếu nhập kho mới!");
        }

        User creator = null;
        if (creatorId != null) {
            creator = userRepository.findById(creatorId).orElse(null);
        }
        if (creator == null) {
            creator = userRepository.findAll().stream().filter(u -> "admin".equalsIgnoreCase(u.getRole().name())).findFirst().orElse(null);
        }
        if (creator == null) {
            creator = userRepository.findById(1L).orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy người lập phiếu"));
        }

        String receiptCode = request.getReceiptCode();
        if (receiptCode == null || receiptCode.isBlank()) {
            String timestamp = LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyyMMdd-HHmmss"));
            receiptCode = "PNK-" + timestamp;
        }

        PurchaseOrderStatus targetStatus = request.getStatus() != null ? request.getStatus() : PurchaseOrderStatus.completed;

        PurchaseOrder po = PurchaseOrder.builder()
                .receiptCode(receiptCode)
                .supplier(supplier)
                .creator(creator)
                .status(targetStatus)
                .paymentStatus(request.getPaymentStatus())
                .paymentMethod(request.getPaymentMethod() != null ? request.getPaymentMethod() : "bank_transfer")
                .discountRate(request.getDiscountRate() != null ? request.getDiscountRate() : BigDecimal.ZERO)
                .taxAmount(request.getTaxAmount() != null ? request.getTaxAmount() : BigDecimal.ZERO)
                .note(request.getNote())
                .items(new ArrayList<>())
                .build();

        BigDecimal subtotal = BigDecimal.ZERO;
        int totalItemsCount = 0;

        for (PurchaseOrderItemRequest itemReq : request.getItems()) {
            Book book = bookRepository.findById(itemReq.getBookId())
                    .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy sách ID: " + itemReq.getBookId()));

            BigDecimal itemDiscountRate = itemReq.getDiscountRate() != null ? itemReq.getDiscountRate() : BigDecimal.ZERO;
            BigDecimal discountMultiplier = BigDecimal.ONE.subtract(itemDiscountRate.divide(BigDecimal.valueOf(100), 4, RoundingMode.HALF_UP));
            BigDecimal unitNetPrice = itemReq.getImportPrice().multiply(discountMultiplier);
            BigDecimal itemTotal = unitNetPrice.multiply(BigDecimal.valueOf(itemReq.getQuantity()));

            subtotal = subtotal.add(itemTotal);
            totalItemsCount += itemReq.getQuantity();

            PurchaseOrderItem item = PurchaseOrderItem.builder()
                    .purchaseOrder(po)
                    .book(book)
                    .quantity(itemReq.getQuantity())
                    .importPrice(itemReq.getImportPrice())
                    .discountRate(itemDiscountRate)
                    .totalPrice(itemTotal)
                    .note(itemReq.getNote())
                    .build();

            po.getItems().add(item);
        }

        BigDecimal discountAmount = BigDecimal.ZERO;
        if (po.getDiscountRate().compareTo(BigDecimal.ZERO) > 0) {
            discountAmount = subtotal.multiply(po.getDiscountRate().divide(BigDecimal.valueOf(100), 4, RoundingMode.HALF_UP));
        }

        BigDecimal totalAmount = subtotal.subtract(discountAmount).add(po.getTaxAmount());

        po.setSubtotalAmount(subtotal);
        po.setDiscountAmount(discountAmount);
        po.setTotalAmount(totalAmount);
        po.setTotalProducts(request.getItems().size());
        po.setTotalItems(totalItemsCount);

        PurchaseOrder savedPo = purchaseOrderRepository.save(po);

        // NẾU TRẠNG THÁI LÀ COMPLETED -> CỘNG TỒN KHO, TÍNH GIÁ VỐN VÀ GHI SỔ BIẾN ĐỘNG
        if (targetStatus == PurchaseOrderStatus.completed) {
            applyStockIn(savedPo, creator);
        }

        return mapToPurchaseOrderResponse(savedPo);
    }

    @Override
    @Transactional
    public PurchaseOrderResponse approvePurchaseOrder(Long orderId, Long approverId) {
        PurchaseOrder po = purchaseOrderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy phiếu nhập kho ID: " + orderId));

        if (po.getStatus() == PurchaseOrderStatus.completed) {
            throw new BadRequestException("Phiếu nhập kho này đã hoàn tất duyệt trước đó!");
        }

        User approver = (approverId != null) ? userRepository.findById(approverId).orElse(po.getCreator()) : po.getCreator();
        po.setStatus(PurchaseOrderStatus.completed);
        po.setApprover(approver);
        po.setReceivedAt(LocalDateTime.now());

        applyStockIn(po, approver);

        // Cập nhật công nợ nhà cung cấp nếu chưa thanh toán
        if (po.getPaymentStatus() != null && "unpaid".equalsIgnoreCase(String.valueOf(po.getPaymentStatus()))) {
            Supplier supplier = po.getSupplier();
            if (supplier != null && po.getTotalAmount() != null) {
                BigDecimal currentDebt = supplier.getDebtAmount() != null ? supplier.getDebtAmount() : BigDecimal.ZERO;
                supplier.setDebtAmount(currentDebt.add(po.getTotalAmount()));
                supplierRepository.save(supplier);
            }
        }

        return mapToPurchaseOrderResponse(purchaseOrderRepository.save(po));
    }

    @Override
    @Transactional
    public PurchaseOrderResponse cancelPurchaseOrder(Long orderId, String reason) {
        PurchaseOrder po = purchaseOrderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy phiếu nhập kho ID: " + orderId));

        if (po.getStatus() == PurchaseOrderStatus.completed) {
            throw new BadRequestException("Phiếu nhập kho này đã hoàn tất duyệt và cập nhật tồn kho, không thể hủy!");
        }

        po.setStatus(PurchaseOrderStatus.cancelled);
        String cancelNote = (reason != null && !reason.isBlank()) ? reason.trim() : "Quản trị viên từ chối nhập kho";
        po.setNote((po.getNote() != null ? po.getNote() + " | " : "") + "Lý do hủy: " + cancelNote);
        return mapToPurchaseOrderResponse(purchaseOrderRepository.save(po));
    }

    @Override
    @Transactional
    public PurchaseOrderResponse updatePaymentStatus(Long orderId, String paymentStatusStr, String paymentMethod, BigDecimal paidAmount) {
        PurchaseOrder po = purchaseOrderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy phiếu nhập kho ID: " + orderId));

        if (po.getStatus() == PurchaseOrderStatus.cancelled) {
            throw new BadRequestException("Không thể thay đổi thanh toán cho phiếu nhập kho đã bị hủy bỏ!");
        }

        PurchasePaymentStatus oldStatus = po.getPaymentStatus();
        PurchasePaymentStatus newStatus;
        try {
            newStatus = PurchasePaymentStatus.valueOf(paymentStatusStr.toLowerCase());
        } catch (Exception e) {
            newStatus = "paid".equalsIgnoreCase(paymentStatusStr) ? PurchasePaymentStatus.paid : PurchasePaymentStatus.unpaid;
        }

        if (paymentMethod != null && !paymentMethod.isBlank()) {
            po.setPaymentMethod(paymentMethod);
        }

        po.setPaymentStatus(newStatus);
        if (newStatus == PurchasePaymentStatus.paid) {
            po.setPaidAmount(po.getTotalAmount());
        } else if (newStatus == PurchasePaymentStatus.unpaid) {
            po.setPaidAmount(BigDecimal.ZERO);
        } else if (paidAmount != null) {
            po.setPaidAmount(paidAmount);
        }

        // Cập nhật công nợ nhà cung cấp nếu phiếu đã nhập kho (status == completed)
        if (po.getStatus() == PurchaseOrderStatus.completed && po.getSupplier() != null && po.getTotalAmount() != null) {
            Supplier supplier = po.getSupplier();
            BigDecimal currentDebt = supplier.getDebtAmount() != null ? supplier.getDebtAmount() : BigDecimal.ZERO;

            if (oldStatus != PurchasePaymentStatus.paid && newStatus == PurchasePaymentStatus.paid) {
                // Đã thanh toán nợ cho NCC -> giảm công nợ
                BigDecimal newDebt = currentDebt.subtract(po.getTotalAmount());
                if (newDebt.compareTo(BigDecimal.ZERO) < 0) newDebt = BigDecimal.ZERO;
                supplier.setDebtAmount(newDebt);
                supplierRepository.save(supplier);
            } else if (oldStatus == PurchasePaymentStatus.paid && newStatus == PurchasePaymentStatus.unpaid) {
                // Đổi về chưa thanh toán -> ghi nợ lại cho NCC
                supplier.setDebtAmount(currentDebt.add(po.getTotalAmount()));
                supplierRepository.save(supplier);
            }
        }

        return mapToPurchaseOrderResponse(purchaseOrderRepository.save(po));
    }

    private void applyStockIn(PurchaseOrder po, User performer) {
        po.setReceivedAt(LocalDateTime.now());
        po.setApprover(performer);

        for (PurchaseOrderItem item : po.getItems()) {
            Book book = item.getBook();
            int previousStock = book.getStockQuantity() != null ? book.getStockQuantity() : 0;
            int addedQty = item.getQuantity();
            int newStock = previousStock + addedQty;

            // Tính giá vốn bình quân gia quyền (Weighted Average Cost) theo giá nhập thực tế (đã trừ chiết khấu dòng nếu có)
            BigDecimal oldCost = book.getCostPrice() != null ? book.getCostPrice() : BigDecimal.ZERO;
            BigDecimal currentTotalCostValue = oldCost.multiply(BigDecimal.valueOf(previousStock));
            BigDecimal newAddedCostValue = item.getTotalPrice() != null
                    ? item.getTotalPrice()
                    : (item.getImportPrice() != null ? item.getImportPrice() : BigDecimal.ZERO)
                            .multiply(BigDecimal.valueOf(addedQty));
            BigDecimal netUnitCost = addedQty > 0
                    ? newAddedCostValue.divide(BigDecimal.valueOf(addedQty), 2, RoundingMode.HALF_UP)
                    : item.getImportPrice();

            BigDecimal newAverageCostPrice = (newStock > 0)
                    ? currentTotalCostValue.add(newAddedCostValue).divide(BigDecimal.valueOf(newStock), 2, RoundingMode.HALF_UP)
                    : netUnitCost;

            book.setStockQuantity(newStock);
            book.setCostPrice(newAverageCostPrice);
            bookRepository.save(book);

            // Ghi nhận biến động kho (Audit Trail)
            InventoryMovement movement = InventoryMovement.builder()
                    .book(book)
                    .movementType(MovementType.PURCHASE_RECEIPT)
                    .referenceType("PURCHASE_ORDER")
                    .referenceId(po.getId())
                    .referenceCode(po.getReceiptCode())
                    .quantityChange(addedQty)
                    .previousStock(previousStock)
                    .remainingStock(newStock)
                    .unitCost(netUnitCost)
                    .performedBy(performer)
                    .note("Nhập hàng NCC: " + po.getSupplier().getName())
                    .build();

            inventoryMovementRepository.save(movement);
        }

        // Cập nhật công nợ nhà cung cấp nếu chưa thanh toán
        if (po.getSupplier() != null && po.getPaymentStatus() != null) {
            Supplier supplier = po.getSupplier();
            BigDecimal remainingDebt = po.getTotalAmount().subtract(po.getPaidAmount() != null ? po.getPaidAmount() : BigDecimal.ZERO);
            if (remainingDebt.compareTo(BigDecimal.ZERO) > 0) {
                supplier.setDebtAmount(supplier.getDebtAmount().add(remainingDebt));
                supplierRepository.save(supplier);
            }
        }
    }

    @Override
    @Transactional(readOnly = true)
    public Page<InventoryMovementResponse> getInventoryMovements(Pageable pageable) {
        return inventoryMovementRepository.findAllByOrderByCreatedAtDesc(pageable)
                .map(this::mapToMovementResponse);
    }

    // Mapping Helpers
    private SupplierResponse mapToSupplierResponse(Supplier s) {
        return SupplierResponse.builder()
                .id(s.getId())
                .code(s.getCode())
                .name(s.getName())
                .contactName(s.getContactName())
                .phone(s.getPhone())
                .email(s.getEmail())
                .address(s.getAddress())
                .taxCode(s.getTaxCode())
                .status(s.getStatus())
                .debtAmount(s.getDebtAmount())
                .note(s.getNote())
                .createdAt(s.getCreatedAt())
                .build();
    }

    private PurchaseOrderResponse mapToPurchaseOrderResponse(PurchaseOrder po) {
        List<PurchaseOrderItemResponse> itemResponses = po.getItems() != null
                ? po.getItems().stream().map(it -> PurchaseOrderItemResponse.builder()
                .id(it.getId())
                .bookId(it.getBook().getId())
                .bookTitle(it.getBook().getTitle())
                .bookSku(it.getBook().getSku())
                .bookThumbnail(it.getBook().getPreviewFileUrl())
                .quantity(it.getQuantity())
                .importPrice(it.getImportPrice())
                .discountRate(it.getDiscountRate())
                .totalPrice(it.getTotalPrice())
                .note(it.getNote())
                .build()).collect(Collectors.toList())
                : new ArrayList<>();

        return PurchaseOrderResponse.builder()
                .id(po.getId())
                .receiptCode(po.getReceiptCode())
                .supplierId(po.getSupplier() != null ? po.getSupplier().getId() : null)
                .supplierName(po.getSupplier() != null ? po.getSupplier().getName() : "")
                .supplierCode(po.getSupplier() != null ? po.getSupplier().getCode() : "")
                .creatorId(po.getCreator() != null ? po.getCreator().getId() : null)
                .creatorName(po.getCreator() != null ? po.getCreator().getFullName() : "")
                .approverId(po.getApprover() != null ? po.getApprover().getId() : null)
                .approverName(po.getApprover() != null ? po.getApprover().getFullName() : "")
                .status(po.getStatus())
                .totalProducts(po.getTotalProducts())
                .totalItems(po.getTotalItems())
                .subtotalAmount(po.getSubtotalAmount())
                .discountRate(po.getDiscountRate())
                .discountAmount(po.getDiscountAmount())
                .taxAmount(po.getTaxAmount())
                .totalAmount(po.getTotalAmount())
                .paymentStatus(po.getPaymentStatus())
                .paidAmount(po.getPaidAmount())
                .paymentMethod(po.getPaymentMethod())
                .note(po.getNote())
                .receivedAt(po.getReceivedAt())
                .createdAt(po.getCreatedAt())
                .items(itemResponses)
                .build();
    }

    private InventoryMovementResponse mapToMovementResponse(InventoryMovement im) {
        return InventoryMovementResponse.builder()
                .id(im.getId())
                .bookId(im.getBook() != null ? im.getBook().getId() : null)
                .bookTitle(im.getBook() != null ? im.getBook().getTitle() : "")
                .bookSku(im.getBook() != null ? im.getBook().getSku() : "")
                .movementType(im.getMovementType())
                .referenceType(im.getReferenceType())
                .referenceId(im.getReferenceId())
                .referenceCode(im.getReferenceCode())
                .quantityChange(im.getQuantityChange())
                .previousStock(im.getPreviousStock())
                .remainingStock(im.getRemainingStock())
                .unitCost(im.getUnitCost())
                .performedById(im.getPerformedBy() != null ? im.getPerformedBy().getId() : null)
                .performedByName(im.getPerformedBy() != null ? im.getPerformedBy().getFullName() : "Hệ thống")
                .note(im.getNote())
                .createdAt(im.getCreatedAt())
                .build();
    }
}

