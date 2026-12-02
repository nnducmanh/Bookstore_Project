import React, { useState, useEffect, useMemo } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import {
  Boxes,
  Plus,
  Search,
  Filter,
  Calendar,
  CheckCircle2,
  Clock,
  XCircle,
  FileSpreadsheet,
  Building2,
  BookOpen,
  ArrowUpRight,
  ArrowDownRight,
  Eye,
  RefreshCw,
  Layers,
  DollarSign,
  TrendingUp,
  AlertTriangle,
  ChevronRight,
  ShieldCheck,
  Check,
  User,
  Hash,
  Phone,
  Mail,
  MapPin,
  Ban,
  UserX,
  UserCheck,
  ClipboardCheck,
  CreditCard,
  Edit3,
  ChevronDown
} from 'lucide-react';
import adminService from '../../services/adminService';
import CreateGoodsReceiptModal, { DEFAULT_SUPPLIERS } from './CreateGoodsReceiptModal';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { usePopup } from '../../context/PopupContext';

export const MOCK_PURCHASE_ORDERS = [
  {
    id: 1,
    receiptCode: 'PNK-202610-0001',
    supplierId: 1,
    supplierName: 'Công Ty TNHH MTV Nhà Xuất Bản Trẻ',
    totalQuantity: 200,
    totalAmount: 9000000,
    status: 'COMPLETED',
    paymentStatus: 'PAID',
    paymentMethod: 'bank_transfer',
    createdByName: 'Hệ Thống Quản Trị Viên',
    createdAt: '2026-10-15T09:30:00',
    items: [
      { id: 1, bookTitle: 'Đắc Nhân Tâm (Khổ Lớn)', bookSku: 'BOK-1', quantity: 100, costPrice: 48000, totalPrice: 4800000 },
      { id: 2, bookTitle: 'Nhà Giả Kim (Tái Bản Đặc Biệt)', bookSku: 'BOK-2', quantity: 100, costPrice: 42000, totalPrice: 4200000 },
    ]
  },
  {
    id: 2,
    receiptCode: 'PNK-202611-0002',
    supplierId: 2,
    supplierName: 'Công Ty Cổ Phần Phát Hành Sách TP.HCM (Fahasa)',
    totalQuantity: 50,
    totalAmount: 2500000,
    status: 'PENDING_APPROVAL',
    paymentStatus: 'UNPAID',
    paymentMethod: 'credit_term',
    createdByName: 'Nguyễn Văn Kho',
    createdAt: '2026-11-01T14:20:00',
    items: [
      { id: 3, bookTitle: 'Tuổi Trẻ Đáng Giá Bao Nhiêu', bookSku: 'BOK-3', quantity: 50, costPrice: 50000, totalPrice: 2500000 },
    ]
  }
];

export const MOCK_INVENTORY_MOVEMENTS = [
  {
    id: 1,
    bookTitle: 'Đắc Nhân Tâm (Khổ Lớn)',
    bookSku: 'BOK-1',
    movementType: 'PURCHASE_RECEIPT',
    previousStock: 0,
    changeQuantity: 100,
    newStock: 100,
    unitCost: 48000,
    referenceCode: 'PNK-202610-0001',
    note: 'Nhập lô hàng đợt 1 từ NXB Trẻ',
    createdAt: '2026-10-15T09:30:00'
  },
  {
    id: 2,
    bookTitle: 'Nhà Giả Kim (Tái Bản Đặc Biệt)',
    bookSku: 'BOK-2',
    movementType: 'PURCHASE_RECEIPT',
    previousStock: 0,
    changeQuantity: 100,
    newStock: 100,
    unitCost: 42000,
    referenceCode: 'PNK-202610-0001',
    note: 'Nhập lô hàng đợt 1 từ NXB Trẻ',
    createdAt: '2026-10-15T09:30:00'
  },
  {
    id: 3,
    bookTitle: 'Đắc Nhân Tâm (Khổ Lớn)',
    bookSku: 'BOK-1',
    movementType: 'SALE_EXPORT',
    previousStock: 100,
    changeQuantity: -2,
    newStock: 98,
    unitCost: 48000,
    referenceCode: 'ORD-20261028-001',
    note: 'Xuất kho cho đơn hàng #ORD-20261028-001',
    createdAt: '2026-10-28T10:15:00'
  }
];

export default function WarehouseManagePage({ defaultTab }) {
  const { user } = useAdminAuth();
  const isAdmin = (user?.role || '').toLowerCase() === 'admin' || (user?.role || '').toLowerCase() === 'role_admin';
  const {
    confirm: popupConfirm,
    prompt: popupPrompt,
    error: popupError,
    warning: popupWarning,
    success: popupSuccess,
  } = usePopup();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();

  const getInitialTab = () => {
    if (defaultTab) return defaultTab;
    const tabParam = searchParams.get('tab');
    if (tabParam && ['receipts', 'pending', 'movements', 'suppliers'].includes(tabParam)) return tabParam;
    if (location.pathname.includes('suppliers')) return 'suppliers';
    if (location.pathname.includes('pending')) return 'pending';
    return 'receipts';
  };

  const [activeTab, setActiveTab] = useState(getInitialTab);

  useEffect(() => {
    const tabParam = searchParams.get('tab');
    if (tabParam && ['receipts', 'pending', 'movements', 'suppliers'].includes(tabParam)) {
      setActiveTab(tabParam);
    } else if (location.pathname.includes('suppliers')) {
      setActiveTab('suppliers');
    } else if (location.pathname.includes('pending')) {
      setActiveTab('pending');
    }
  }, [location.pathname, searchParams]);
  const [isLoading, setIsLoading] = useState(false);
  const [toastMessage, setToastMessage] = useState('');

  // Dữ liệu ban đầu luôn có mock fallback & đọc từ localStorage
  const getInitialSuppliers = () => {
    try {
      const stored = localStorage.getItem('bookstore_custom_suppliers');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {}
    return DEFAULT_SUPPLIERS;
  };

  const [purchaseOrders, setPurchaseOrders] = useState(MOCK_PURCHASE_ORDERS);
  const [inventoryMovements, setInventoryMovements] = useState(MOCK_INVENTORY_MOVEMENTS);
  const [suppliers, setSuppliers] = useState(getInitialSuppliers);

  // Modal tạo phiếu nhập
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [selectedOrderDetail, setSelectedOrderDetail] = useState(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);

  // Bộ lọc phiếu nhập
  const [receiptSearch, setReceiptSearch] = useState('');
  const [receiptStatusFilter, setReceiptStatusFilter] = useState('ALL');

  // Bộ lọc biến động kho
  const [movementSearch, setMovementSearch] = useState('');
  const [movementTypeFilter, setMovementTypeFilter] = useState('ALL');

  // Bộ lọc & thao tác nhà cung cấp
  const [supplierSearch, setSupplierSearch] = useState('');
  const [supplierStatusFilter, setSupplierStatusFilter] = useState('ALL');
  const [togglingSupplierId, setTogglingSupplierId] = useState(null);

  // Modal thêm NCC nhanh
  const [isNewSupplierModalOpen, setIsNewSupplierModalOpen] = useState(false);
  const [newSupplier, setNewSupplier] = useState({
    code: '',
    name: '',
    contactName: '',
    phone: '',
    email: '',
    address: '',
    taxCode: '',
  });
  const [savingSupplier, setSavingSupplier] = useState(false);

  // Modal cập nhật thanh toán phiếu nhập
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [selectedPaymentOrder, setSelectedPaymentOrder] = useState(null);
  const [newPaymentStatus, setNewPaymentStatus] = useState('paid');
  const [newPaymentMethod, setNewPaymentMethod] = useState('bank_transfer');
  const [updatingPayment, setUpdatingPayment] = useState(false);

  // Show Toast
  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 3500);
  };

  // Load tất cả dữ liệu kho
  const loadWarehouseData = async () => {
    setIsLoading(true);
    try {
      const [posRes, movsRes, supsRes] = await Promise.allSettled([
        adminService.getPurchaseOrders(),
        adminService.getInventoryMovements(),
        adminService.getSuppliers(),
      ]);

      if (posRes.status === 'fulfilled' && posRes.value) {
        const list = Array.isArray(posRes.value) ? posRes.value : posRes.value.content || [];
        if (list.length > 0) setPurchaseOrders(list);
      }
      if (movsRes.status === 'fulfilled' && movsRes.value) {
        const list = Array.isArray(movsRes.value) ? movsRes.value : movsRes.value.content || [];
        if (list.length > 0) setInventoryMovements(list);
      }
      if (supsRes.status === 'fulfilled' && supsRes.value) {
        const list = Array.isArray(supsRes.value) ? supsRes.value : supsRes.value.content || [];
        if (list.length > 0) setSuppliers(list);
      }
    } catch (err) {
      console.warn('[WarehouseManagePage] Lỗi load dữ liệu kho, giữ dữ liệu mẫu:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadWarehouseData();
  }, []);

  // Duyệt phiếu nhập kho (chuẩn quy trình WMS)
  const handleApproveReceipt = async (receiptId, receiptCode) => {
    const target = purchaseOrders.find((p) => String(p.id) === String(receiptId));
    const confirmPrompt =
      `Xác nhận DUYỆT NHẬP KHO cho phiếu [${receiptCode}]?\n\n` +
      `Quy trình hệ thống sẽ tự động thực hiện:\n` +
      `1. Chuyển trạng thái phiếu: ĐÃ NHẬP KHO (COMPLETED)\n` +
      `2. Tự động CỘNG TỒN KHO cho tất cả đầu sách trong phiếu\n` +
      `3. Tự động tính lại GIÁ VỐN BÌNH QUÂN GIA QUYỀN (MAC)\n` +
      `4. Ghi sổ NHẬT KÝ BIẾN ĐỘNG KHO (Audit Trail)\n` +
      (target?.paymentStatus === 'unpaid' ? `5. Cập nhật ghi nhận CÔNG NỢ PHẢI TRẢ cho Nhà cung cấp\n` : '');

    const isConfirmed = await popupConfirm(confirmPrompt, 'Xác Nhận Phê Duyệt Nhập Kho');
    if (!isConfirmed) {
      return;
    }

    try {
      await adminService.approvePurchaseOrder(receiptId);
    } catch (apiErr) {
      console.warn('Lỗi API duyệt phiếu, xử lý cục bộ:', apiErr);
    }

    // 1. Cập nhật trạng thái phiếu
    setPurchaseOrders((prev) =>
      prev.map((p) =>
        String(p.id) === String(receiptId)
          ? {
              ...p,
              status: 'COMPLETED',
              receivedAt: new Date().toISOString(),
              approverName: user?.fullName || user?.username || 'Quản trị viên',
            }
          : p
      )
    );

    // 2. Ghi sổ biến động kho cục bộ cho từng cuốn sách
    if (target && target.items) {
      const newMovements = target.items.map((it, idx) => ({
        id: Date.now() + idx,
        bookTitle: it.bookTitle,
        bookSku: it.bookSku || `SKU-${it.id}`,
        movementType: 'PURCHASE_RECEIPT',
        previousStock: 0,
        changeQuantity: Number(it.quantity),
        newStock: Number(it.quantity),
        unitCost: Number(it.costPrice || it.importPrice || 0),
        referenceCode: receiptCode,
        note: `Nhập kho từ phiếu [${receiptCode}] - NCC: ${target.supplierName || 'Đối tác'}`,
        createdAt: new Date().toISOString(),
      }));
      setInventoryMovements((prev) => [...newMovements, ...prev]);
    }

    // 3. Cập nhật công nợ NCC nếu đơn chưa thanh toán
    if (target && target.paymentStatus === 'unpaid' && target.supplierId) {
      setSuppliers((prev) => {
        const updated = prev.map((s) => {
          if (String(s.id) === String(target.supplierId)) {
            const currentDebt = Number(s.debtAmount || s.debtBalance || 0);
            return { ...s, debtAmount: currentDebt + Number(target.totalAmount || 0) };
          }
          return s;
        });
        try {
          localStorage.setItem('bookstore_custom_suppliers', JSON.stringify(updated));
        } catch {}
        return updated;
      });
    }

    if (selectedOrderDetail && String(selectedOrderDetail.id) === String(receiptId)) {
      setSelectedOrderDetail((prev) => ({
        ...prev,
        status: 'COMPLETED',
        receivedAt: new Date().toISOString(),
        approverName: user?.fullName || user?.username || 'Quản trị viên',
      }));
    }

    showToast(`Phiếu nhập [${receiptCode}] đã duyệt thành công & tồn kho đã được cập nhật!`);
  };

  // Từ chối / Hủy phiếu nhập kho
  const handleCancelReceipt = async (receiptId, receiptCode) => {
    const reason = await popupPrompt(
      `Nhập lý do TỪ CHỐI / HỦY phiếu nhập kho [${receiptCode}]:\n(VD: Hàng giao lỗi rách, sai số lượng so với hợp đồng, NXB gửi sai đầu sách...)`,
      'Hàng giao không đạt tiêu chuẩn kiểm đếm thực tế',
      'Từ Chối / Hủy Phiếu Nhập Kho'
    );
    if (reason === null) return;

    const cancelReason = reason.trim() || 'Thủ kho từ chối nhập hàng';

    try {
      await adminService.cancelPurchaseOrder(receiptId, cancelReason);
    } catch (apiErr) {
      console.warn('Lỗi API hủy phiếu, xử lý cục bộ:', apiErr);
    }

    setPurchaseOrders((prev) =>
      prev.map((p) =>
        String(p.id) === String(receiptId)
          ? {
              ...p,
              status: 'CANCELLED',
              paymentStatus: 'cancelled',
              note: (p.note ? p.note + ' | ' : '') + `Lý do hủy: ${cancelReason}`,
            }
          : p
      )
    );

    if (selectedOrderDetail && String(selectedOrderDetail.id) === String(receiptId)) {
      setSelectedOrderDetail((prev) => ({
        ...prev,
        status: 'CANCELLED',
        paymentStatus: 'cancelled',
        note: (prev.note ? prev.note + ' | ' : '') + `Lý do hủy: ${cancelReason}`,
      }));
    }

    showToast(`Đã từ chối / hủy phiếu nhập [${receiptCode}]!`);
  };

  // Xem chi tiết phiếu nhập
  const handleViewReceiptDetail = async (order) => {
    try {
      const detail = await adminService.getPurchaseOrderDetail(order.id);
      setSelectedOrderDetail(detail || order);
      setIsDetailModalOpen(true);
    } catch (err) {
      setSelectedOrderDetail(order);
      setIsDetailModalOpen(true);
    }
  };

  // Mở modal cập nhật thanh toán
  const handleOpenPaymentModal = (order) => {
    if ((order.status || '').toUpperCase() === 'CANCELLED') {
      popupWarning(
        `Phiếu nhập kho [${order.receiptCode}] đã bị HỦY BỎ. Đơn hàng đã hủy không phát sinh bất kỳ khoản nợ hay nghĩa vụ thanh toán nào.`,
        'Đơn Hàng Đã Hủy'
      );
      return;
    }
    setSelectedPaymentOrder(order);
    // Khi mở từ trạng thái ghi nợ, mục tiêu là thanh toán:
    setNewPaymentStatus('paid');
    setNewPaymentMethod(order.paymentMethod || 'bank_transfer');
    setIsPaymentModalOpen(true);
  };

  // Lưu trạng thái thanh toán & tự động cập nhật công nợ nhà cung cấp
  const handleSavePaymentStatus = async (e) => {
    if (e) e.preventDefault();
    if (!selectedPaymentOrder) return;

    setUpdatingPayment(true);
    const orderId = selectedPaymentOrder.id;
    // Mục tiêu xác nhận thanh toán luôn là 'paid'
    const nextStatus = 'paid';
    const nextMethod = newPaymentMethod || 'bank_transfer';
    const orderAmount = Number(selectedPaymentOrder.totalAmount || 0);
    const isOrderCompleted = (selectedPaymentOrder.status || '').toLowerCase() === 'completed';

    // 1. Cập nhật Purchase Orders state
    setPurchaseOrders((prev) =>
      prev.map((p) =>
        String(p.id) === String(orderId)
          ? { ...p, paymentStatus: 'paid', paymentMethod: nextMethod }
          : p
      )
    );

    // 2. Cập nhật SelectedOrderDetail nếu đang mở
    if (selectedOrderDetail && String(selectedOrderDetail.id) === String(orderId)) {
      setSelectedOrderDetail((prev) => ({
        ...prev,
        paymentStatus: 'paid',
        paymentMethod: nextMethod,
      }));
    }

    // 3. Tự động cập nhật công nợ nhà cung cấp nếu phiếu đã duyệt nhập kho
    if (isOrderCompleted && selectedPaymentOrder.supplierId) {
      setSuppliers((prev) => {
        const updated = prev.map((s) => {
          if (String(s.id) === String(selectedPaymentOrder.supplierId)) {
            const currentDebt = Number(s.debtAmount || s.debtBalance || 0);
            const newDebt = Math.max(0, currentDebt - orderAmount);
            return { ...s, debtAmount: newDebt };
          }
          return s;
        });
        try {
          localStorage.setItem('bookstore_custom_suppliers', JSON.stringify(updated));
        } catch {}
        return updated;
      });
    }

    // 4. Gọi API Backend
    try {
      await adminService.updatePurchaseOrderPaymentStatus(orderId, 'paid', nextMethod);
      showToast(`Đã xác nhận thanh toán đủ cho phiếu [${selectedPaymentOrder.receiptCode}]!`);
    } catch (err) {
      console.warn('Lỗi API updatePurchaseOrderPaymentStatus, cập nhật cục bộ:', err);
      showToast(`Đã ghi nhận thanh toán phiếu [${selectedPaymentOrder.receiptCode}]!`);
    } finally {
      setUpdatingPayment(false);
      setIsPaymentModalOpen(false);
    }
  };

  // Hủy ghi nhận thanh toán do nhầm lẫn nhập liệu (Cơ chế kiểm toán chuẩn thực tế - Chỉ Quản trị viên)
  const handleRollbackPaymentWithAudit = async (order) => {
    if (!isAdmin) {
      popupError(
        'Chỉ Quản trị viên (Admin) / Kế toán trưởng mới có thẩm quyền hủy ghi nhận thanh toán chứng từ kế toán!',
        'Truy Cập Bị Từ Chối'
      );
      return;
    }

    const reason = await popupPrompt(
      `Phiếu nhập [${order.receiptCode}] đã được ghi nhận thanh toán ${Number(order.totalAmount).toLocaleString('vi-VN')} đ.\n\nTheo nguyên tắc kế toán & ERP, chứng từ đã chi tiền KHÔNG ĐƯỢC tự ý chuyển ngược về Ghi nợ để tránh rủi ro sai lệch quỹ tiền mặt.\n\nThao tác này chỉ dành cho Quản trị viên sửa sai khi nhân viên bấm nhầm lúc thực tế chưa xuất tiền.\n\nVui lòng nhập LÝ DO GIẢI TRÌNH SAI SÓT (Bắt buộc theo chuẩn kiểm toán):`,
      'Nhân viên ấn nhầm nút đã thanh toán khi thủ quỹ chưa xuất tiền',
      'Cảnh Báo Kiểm Toán Tài Chính'
    );

    if (reason === null) return;
    const auditReason = reason.trim();
    if (!auditReason) {
      popupWarning('Bắt buộc phải nhập lý do giải trình để ghi vào Nhật ký kiểm toán!', 'Thiếu Thông Tin');
      return;
    }

    setUpdatingPayment(true);
    const orderId = order.id;
    const orderAmount = Number(order.totalAmount || 0);
    const isOrderCompleted = (order.status || '').toLowerCase() === 'completed';

    // 1. Chuyển về unpaid và ghi chú kiểm toán
    setPurchaseOrders((prev) =>
      prev.map((p) =>
        String(p.id) === String(orderId)
          ? {
              ...p,
              paymentStatus: 'unpaid',
              note: (p.note ? p.note + ' | ' : '') + `[Kiểm toán] Hủy thanh toán: ${auditReason}`,
            }
          : p
      )
    );

    if (selectedOrderDetail && String(selectedOrderDetail.id) === String(orderId)) {
      setSelectedOrderDetail((prev) => ({
        ...prev,
        paymentStatus: 'unpaid',
        note: (prev.note ? prev.note + ' | ' : '') + `[Kiểm toán] Hủy thanh toán: ${auditReason}`,
      }));
    }

    // 2. Tăng lại công nợ NCC
    if (isOrderCompleted && order.supplierId) {
      setSuppliers((prev) => {
        const updated = prev.map((s) => {
          if (String(s.id) === String(order.supplierId)) {
            const currentDebt = Number(s.debtAmount || s.debtBalance || 0);
            return { ...s, debtAmount: currentDebt + orderAmount };
          }
          return s;
        });
        try {
          localStorage.setItem('bookstore_custom_suppliers', JSON.stringify(updated));
        } catch {}
        return updated;
      });
    }

    // 3. Gọi Backend
    try {
      await adminService.updatePurchaseOrderPaymentStatus(orderId, 'unpaid', order.paymentMethod);
      showToast(`Đã hủy thanh toán phiếu [${order.receiptCode}] (Đã ghi nhận giải trình kiểm toán)!`);
    } catch (err) {
      showToast(`Đã hoàn tác thanh toán (cục bộ)!`);
    } finally {
      setUpdatingPayment(false);
      setIsPaymentModalOpen(false);
    }
  };

  // Thêm nhà cung cấp mới
  const handleSaveSupplier = async (e) => {
    e.preventDefault();
    if (!newSupplier.name.trim() || !newSupplier.phone.trim()) {
      popupWarning('Vui lòng điền tên và số điện thoại nhà cung cấp!', 'Thiếu Thông Tin');
      return;
    }
    setSavingSupplier(true);
    try {
      const code = newSupplier.code.trim() || `NCC-${Date.now().toString().slice(-4)}`;
      let resSup = null;
      try {
        resSup = await adminService.createSupplier({ ...newSupplier, code });
      } catch (apiErr) {
        console.warn('Lỗi API createSupplier, tạo cục bộ:', apiErr);
      }

      const finalSup = resSup || {
        id: Date.now(),
        ...newSupplier,
        code: code.toUpperCase(),
        status: 'active',
        debtAmount: 0,
      };

      setSuppliers((prev) => {
        const next = [finalSup, ...prev];
        try { localStorage.setItem('bookstore_custom_suppliers', JSON.stringify(next)); } catch {}
        return next;
      });

      showToast(`Đã thêm nhà cung cấp "${finalSup.name}"!`);
      setIsNewSupplierModalOpen(false);
      setNewSupplier({ code: '', name: '', contactName: '', phone: '', email: '', address: '', taxCode: '' });
      loadWarehouseData();
    } catch (err) {
      popupError('Không thể tạo nhà cung cấp lúc này. Vui lòng kiểm tra lại thông tin.', 'Lỗi Thao Tác');
    } finally {
      setSavingSupplier(false);
    }
  };

  // Lọc phiếu nhập kho
  const filteredReceipts = useMemo(() => {
    return purchaseOrders.filter((po) => {
      const q = receiptSearch.toLowerCase();
      const matchSearch =
        !q ||
        po.receiptCode?.toLowerCase().includes(q) ||
        po.supplierName?.toLowerCase().includes(q) ||
        po.createdByName?.toLowerCase().includes(q);
      const matchStatus =
        receiptStatusFilter === 'ALL' || (po.status || '').toLowerCase() === receiptStatusFilter.toLowerCase();
      return matchSearch && matchStatus;
    });
  }, [purchaseOrders, receiptSearch, receiptStatusFilter]);

  // Lọc danh sách phiếu nhập kho chờ phê duyệt
  const pendingPurchaseOrders = useMemo(() => {
    return purchaseOrders.filter((po) => {
      const s = (po.status || '').toLowerCase();
      return s === 'pending_approval' || s === 'pending';
    });
  }, [purchaseOrders]);

  // Lọc biến động kho
  const filteredMovements = useMemo(() => {
    return inventoryMovements.filter((mov) => {
      const q = movementSearch.toLowerCase();
      const matchSearch =
        !q ||
        mov.bookTitle?.toLowerCase().includes(q) ||
        mov.bookSku?.toLowerCase().includes(q) ||
        mov.referenceCode?.toLowerCase().includes(q);
      const matchType =
        movementTypeFilter === 'ALL' || (mov.movementType || '').toUpperCase() === movementTypeFilter.toUpperCase();
      return matchSearch && matchType;
    });
  }, [inventoryMovements, movementSearch, movementTypeFilter]);

  // Lọc danh sách nhà cung cấp
  const filteredSuppliers = useMemo(() => {
    return suppliers.filter((sup) => {
      const q = supplierSearch.toLowerCase().trim();
      const matchSearch =
        !q ||
        (sup.name || '').toLowerCase().includes(q) ||
        (sup.code || '').toLowerCase().includes(q) ||
        (sup.contactName || '').toLowerCase().includes(q) ||
        (sup.phone || '').includes(q) ||
        (sup.email || '').toLowerCase().includes(q);
      const matchStatus =
        supplierStatusFilter === 'ALL' ||
        (sup.status || 'active').toLowerCase() === supplierStatusFilter.toLowerCase();
      return matchSearch && matchStatus;
    });
  }, [suppliers, supplierSearch, supplierStatusFilter]);

  const activeSuppliersCount = useMemo(() => {
    return suppliers.filter((s) => (s.status || 'active') === 'active').length;
  }, [suppliers]);

  const inactiveSuppliersCount = useMemo(() => {
    return suppliers.filter((s) => (s.status || 'active') === 'inactive').length;
  }, [suppliers]);

  // Tạm dừng hoặc khôi phục hợp tác với Nhà Cung Cấp (Chỉ Quản trị viên)
  const handleToggleSupplierStatus = async (sup) => {
    if (!isAdmin) {
      popupError(
        'Chỉ Quản trị viên (Admin) mới có quyền tạm ngừng hợp tác hoặc khôi phục nhà cung cấp!',
        'Truy Cập Bị Từ Chối'
      );
      return;
    }

    const isCurrentlyActive = (sup.status || 'active').toLowerCase() === 'active';
    const newStatus = isCurrentlyActive ? 'inactive' : 'active';

    const confirmMsg = isCurrentlyActive
      ? `Xác nhận tạm NGỪNG HỢP TÁC với nhà cung cấp [${sup.name}]?\n\nLưu ý: Sau khi ngừng hợp tác, nhân viên sẽ không thể chọn nhà cung cấp này để lập phiếu nhập kho mới.`
      : `Xác nhận KHÔI PHỤC HỢP TÁC với nhà cung cấp [${sup.name}]?`;

    const isConfirmed = await popupConfirm(confirmMsg, isCurrentlyActive ? 'Ngừng Hợp Tác' : 'Khôi Phục Hợp Tác');
    if (!isConfirmed) {
      return;
    }

    setTogglingSupplierId(sup.id);

    // Cập nhật Optimistic ngay lập tức trên UI và lưu LocalStorage
    setSuppliers((prev) => {
      const updated = prev.map((s) =>
        String(s.id) === String(sup.id) ? { ...s, status: newStatus } : s
      );
      try {
        localStorage.setItem('bookstore_custom_suppliers', JSON.stringify(updated));
      } catch {}
      return updated;
    });

    try {
      await adminService.toggleSupplierStatus(sup.id, newStatus);
      showToast(
        newStatus === 'active'
          ? `Đã khôi phục hợp tác với "${sup.name}"!`
          : `Đã tạm ngừng hợp tác với "${sup.name}"!`
      );
    } catch (err) {
      console.warn('Lỗi API toggleSupplierStatus:', err.message);
      showToast(
        newStatus === 'active'
          ? `Đã khôi phục hợp tác với "${sup.name}" (cục bộ)!`
          : `Đã tạm ngừng hợp tác với "${sup.name}" (cục bộ)!`
      );
    } finally {
      setTogglingSupplierId(null);
    }
  };

  // Sub-KPIs
  const totalCompletedReceipts = purchaseOrders.filter((p) => (p.status || '').toLowerCase() === 'completed').length;
  const totalPendingReceipts = purchaseOrders.filter((p) => {
    const s = (p.status || '').toLowerCase();
    return s === 'pending_approval' || s === 'pending';
  }).length;
  const totalSpent = purchaseOrders
    .filter((p) => (p.status || '').toLowerCase() === 'completed')
    .reduce((sum, p) => sum + Number(p.totalAmount || 0), 0);

  return (
    <div className="space-y-6 font-sans">
      {/* Toast Alert */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white text-xs font-bold px-4 py-3 rounded-2xl shadow-2xl flex items-center gap-2 border border-slate-700 animate-in fade-in slide-in-from-bottom-3 duration-200">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* ========================================================= */}
      {/* 1. HEADER & KPI TỔNG QUAN KHO */}
      {/* ========================================================= */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
              Quản Lý Kho Hàng & Nhập Kho
            </h1>
            <span className="bg-sky-100 text-sky-700 text-[10px] font-black px-2 py-0.5 rounded-full uppercase">
              WMS Enterprise
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Theo dõi phiếu nhập xuất kho, quản lý giá vốn bình quân gia quyền và sổ biến động hàng hóa.
          </p>
        </div>

        {/* Nút hành động chính */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={loadWarehouseData}
            disabled={isLoading}
            className="p-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 transition-all cursor-pointer"
            title="Làm mới dữ liệu"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin text-sky-600' : ''}`} />
          </button>

          <button
            type="button"
            onClick={() => setIsCreateModalOpen(true)}
            className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-sky-600 to-indigo-600 hover:from-sky-700 hover:to-indigo-700 text-white font-bold text-xs shadow-md shadow-sky-600/20 transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>+ Tạo Phiếu Nhập Kho Mới</span>
          </button>
        </div>
      </div>

      {/* Cards KPI Kho */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Phiếu Nhập Hoàn Tất</p>
            <p className="text-2xl font-black text-slate-900 mt-1">{totalCompletedReceipts}</p>
            <span className="text-[10px] text-emerald-600 font-semibold flex items-center gap-1 mt-0.5">
              <CheckCircle2 className="w-3 h-3" /> Đã cập nhật tồn kho
            </span>
          </div>
          <div className="p-3 rounded-xl bg-sky-50 text-sky-600">
            <Boxes className="w-6 h-6" />
          </div>
        </div>

        <div
          onClick={() => {
            setActiveTab('pending');
            setSearchParams({ tab: 'pending' });
          }}
          className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-2xs flex items-center justify-between cursor-pointer hover:border-amber-300 hover:shadow-xs transition-all"
          title="Bấm để chuyển tới trang Phê duyệt nhập kho"
        >
          <div>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Phiếu Chờ Duyệt</p>
            <p className="text-2xl font-black text-amber-600 mt-1">{totalPendingReceipts}</p>
            <span className="text-[10px] text-amber-600 font-semibold flex items-center gap-1 mt-0.5">
              <Clock className="w-3 h-3" /> Bấm để kiểm đếm &amp; phê duyệt
            </span>
          </div>
          <div className="p-3 rounded-xl bg-amber-50 text-amber-600">
            <Clock className="w-6 h-6" />
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Tổng Giá Trị Đã Nhập</p>
            <p className="text-xl font-black text-slate-900 mt-1">
              {totalSpent.toLocaleString('vi-VN')} đ
            </p>
            <span className="text-[10px] text-slate-400 font-semibold mt-0.5 block">
              Ghi nhận công nợ & giá vốn
            </span>
          </div>
          <div className="p-3 rounded-xl bg-emerald-50 text-emerald-600">
            <DollarSign className="w-6 h-6" />
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Nhà Cung Cấp Đang Hợp Tác</p>
            <p className="text-2xl font-black text-indigo-600 mt-1">{activeSuppliersCount} <span className="text-xs font-semibold text-slate-400 font-sans">/ {suppliers.length}</span></p>
            <span className="text-[10px] text-slate-400 font-semibold mt-0.5 block">
              {inactiveSuppliersCount > 0 ? `${inactiveSuppliersCount} đối tác tạm ngừng` : 'Tất cả đối tác đang hoạt động'}
            </span>
          </div>
          <div className="p-3 rounded-xl bg-indigo-50 text-indigo-600">
            <Building2 className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* ========================================================= */}
      {/* 2. TABS ĐIỀU HƯỚNG CHÍNH */}
      {/* ========================================================= */}
      <div className="flex border-b border-slate-200 gap-6 overflow-x-auto">
        <button
          type="button"
          onClick={() => {
            setActiveTab('receipts');
            setSearchParams({ tab: 'receipts' });
          }}
          className={`pb-3 text-sm font-bold flex items-center gap-2 border-b-2 transition-all cursor-pointer flex-shrink-0 ${
            activeTab === 'receipts'
              ? 'border-sky-600 text-sky-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Boxes className="w-4 h-4" />
          <span>Tất Cả Phiếu Nhập ({purchaseOrders.length})</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveTab('pending');
            setSearchParams({ tab: 'pending' });
          }}
          className={`pb-3 text-sm font-bold flex items-center gap-2 border-b-2 transition-all cursor-pointer flex-shrink-0 ${
            activeTab === 'pending'
              ? 'border-amber-600 text-amber-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <ClipboardCheck className="w-4 h-4" />
          <span>Phê Duyệt Nhập Kho</span>
          {totalPendingReceipts > 0 && (
            <span className="px-1.5 py-0.2 rounded-full text-[10px] font-black bg-amber-500 text-white animate-pulse">
              {totalPendingReceipts}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveTab('movements');
            setSearchParams({ tab: 'movements' });
          }}
          className={`pb-3 text-sm font-bold flex items-center gap-2 border-b-2 transition-all cursor-pointer flex-shrink-0 ${
            activeTab === 'movements'
              ? 'border-sky-600 text-sky-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Layers className="w-4 h-4" />
          <span>Sổ Nhật Ký Biến Động Kho ({inventoryMovements.length})</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveTab('suppliers');
            setSearchParams({ tab: 'suppliers' });
          }}
          className={`pb-3 text-sm font-bold flex items-center gap-2 border-b-2 transition-all cursor-pointer flex-shrink-0 ${
            activeTab === 'suppliers'
              ? 'border-sky-600 text-sky-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Building2 className="w-4 h-4" />
          <span>Đối Tác Cung Cấp ({suppliers.length})</span>
        </button>
      </div>

      {/* ========================================================= */}
      {/* TAB 1: DANH SÁCH PHIẾU NHẬP KHO */}
      {/* ========================================================= */}
      {activeTab === 'receipts' && (
        <div className="space-y-4">
          {/* Thanh tìm kiếm & lọc */}
          <div className="p-3.5 rounded-2xl bg-white border border-slate-200/80 shadow-xs flex flex-col sm:flex-row gap-3 items-center justify-between">
            <div className="relative flex-1 w-full">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={receiptSearch}
                onChange={(e) => setReceiptSearch(e.target.value)}
                placeholder="Tìm theo mã phiếu (PNK-...), nhà cung cấp, người lập phiếu..."
                className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm focus:border-sky-500 focus:outline-hidden"
              />
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <select
                value={receiptStatusFilter}
                onChange={(e) => setReceiptStatusFilter(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 bg-white focus:outline-hidden"
              >
                <option value="ALL">Tất cả trạng thái</option>
                <option value="COMPLETED">Đã Hoàn Tất (Nhập Kho)</option>
                <option value="PENDING_APPROVAL">Chờ Phê Duyệt</option>
                <option value="CANCELLED">Đã Hủy Bỏ</option>
              </select>
            </div>
          </div>

          {/* Bảng phiếu nhập kho */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm border-collapse">
                <thead>
                  <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-bold uppercase text-[10px] tracking-wider">
                    <th className="py-3 px-4">Mã Phiếu Nhập</th>
                    <th className="py-3 px-4">Nhà Cung Cấp</th>
                    <th className="py-3 px-4 text-center">SL Đầu Sách / Cuốn</th>
                    <th className="py-3 px-4 text-right">Tổng Tiền Hàng</th>
                    <th className="py-3 px-4 text-center">Trạng Thái Kho</th>
                    <th className="py-3 px-4 text-center">Thanh Toán</th>
                    <th className="py-3 px-4">Ngày Lập / Người Lập</th>
                    <th className="py-3 px-4 text-right">Thao Tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredReceipts.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-slate-400">
                        <Boxes className="w-10 h-10 mx-auto mb-2 text-slate-300" />
                        <p className="font-semibold text-sm">Chưa có phiếu nhập kho nào phù hợp</p>
                        <p className="text-xs text-slate-400 mt-1">Bấm "+ Tạo Phiếu Nhập Kho Mới" để tiến hành nhập hàng đầu tiên</p>
                      </td>
                    </tr>
                  ) : (
                    filteredReceipts.map((order) => {
                      const st = (order.status || '').toLowerCase();
                      const isCompleted = st === 'completed';
                      const isPending = st === 'pending_approval' || st === 'pending';
                      const isCancelled = st === 'cancelled';
                      const paySt = (order.paymentStatus || '').toLowerCase();
                      const isPaid = paySt === 'paid';

                      return (
                        <tr key={order.id} className="hover:bg-slate-50/60 transition-colors">
                          <td className="py-3.5 px-4">
                            <span className="font-mono font-bold text-sky-700 bg-sky-50 px-2 py-1 rounded-md border border-sky-100">
                              {order.receiptCode}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 font-semibold text-slate-800">
                            <div className="flex items-center gap-1.5">
                              <Building2 className="w-3.5 h-3.5 text-slate-400" />
                              <span>{order.supplierName}</span>
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-center">
                            <span className="font-bold text-slate-900">{order.totalQuantity}</span> cuốn
                            {order.items && (
                              <span className="text-[11px] text-slate-400 block">
                                ({order.items.length} đầu sách)
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-right font-black text-slate-900">
                            {Number(order.totalAmount).toLocaleString('vi-VN')} đ
                          </td>
                          <td className="py-3.5 px-4 text-center">
                            {isCompleted ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800">
                                <CheckCircle2 className="w-3 h-3" /> Đã Nhập Kho
                              </span>
                            ) : isPending ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800">
                                <Clock className="w-3 h-3" /> Chờ Duyệt
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-rose-100 text-rose-800">
                                <XCircle className="w-3 h-3" /> Đã Hủy
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-center">
                            {isCancelled ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-slate-100 text-slate-500 border border-slate-200">
                                Không nợ (Đã hủy)
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleOpenPaymentModal(order)}
                                className={`group inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold transition-all cursor-pointer shadow-2xs hover:scale-105 border ${
                                  isPaid
                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                                    : 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'
                                }`}
                                title="Bấm để cập nhật trạng thái thanh toán hoặc phương thức trả tiền"
                              >
                                <span className={`w-1.5 h-1.5 rounded-full ${isPaid ? 'bg-emerald-500' : 'bg-rose-500 animate-pulse'}`} />
                                <span>{isPaid ? 'Đã thanh toán' : 'Ghi nợ NCC'}</span>
                                <ChevronDown className="w-3 h-3 text-slate-400 group-hover:text-slate-700 transition-colors" />
                              </button>
                            )}
                          </td>
                          <td className="py-3.5 px-4">
                            <span className="font-medium text-slate-700">
                              {new Date(order.createdAt).toLocaleDateString('vi-VN')}
                            </span>
                            <span className="text-[11px] text-slate-400 block">
                              Bởi: {order.createdByName || 'Thủ kho'}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              {/* Nút Cập nhật thanh toán (Chỉ khi đơn chưa hủy) */}
                              {!isCancelled && (
                                <button
                                  type="button"
                                  onClick={() => handleOpenPaymentModal(order)}
                                  className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-emerald-600 hover:border-emerald-300 transition-colors cursor-pointer"
                                  title="Cập nhật trạng thái thanh toán & công nợ NCC"
                                >
                                  <CreditCard className="w-3.5 h-3.5" />
                                </button>
                              )}

                              {/* Nút Xem chi tiết */}
                              <button
                                type="button"
                                onClick={() => handleViewReceiptDetail(order)}
                                className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-sky-600 hover:border-sky-300 transition-colors cursor-pointer"
                                title="Xem chi tiết phiếu nhập"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>

                              {/* Nút Phê duyệt & Từ chối (Dành cho phiếu pending) */}
                              {isPending && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => handleApproveReceipt(order.id, order.receiptCode)}
                                    className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] transition-all flex items-center gap-1 cursor-pointer shadow-2xs"
                                    title="Duyệt nhập kho & cập nhật số lượng tồn"
                                  >
                                    <Check className="w-3 h-3" />
                                    <span>Duyệt</span>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => handleCancelReceipt(order.id, order.receiptCode)}
                                    className="px-2 py-1 rounded-lg bg-white hover:bg-rose-50 border border-rose-200 text-rose-600 font-bold text-[11px] transition-all flex items-center gap-1 cursor-pointer"
                                    title="Từ chối / Hủy phiếu nhập kho"
                                  >
                                    <XCircle className="w-3 h-3" />
                                    <span>Hủy</span>
                                  </button>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB PHÊ DUYỆT NHẬP KHO (DÀNH CHO THỦ KHO & QUẢN LÝ) */}
      {/* ========================================================= */}
      {activeTab === 'pending' && (
        <div className="space-y-5 animate-in fade-in duration-200">
          {/* Banner hướng dẫn kiểm đếm & phê duyệt chuẩn SOP */}
          <div className="p-4 sm:p-5 rounded-3xl bg-gradient-to-r from-amber-500/10 via-amber-500/5 to-transparent border border-amber-200/80 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5 flex-1 min-w-0">
              <div className="w-10 h-10 rounded-2xl bg-amber-500 text-white flex items-center justify-center flex-shrink-0 shadow-md shadow-amber-500/20">
                <ClipboardCheck className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-sm font-black text-slate-900">
                    Hàng Đợi Phê Duyệt Nhập Kho &amp; Đối Soát Thực Tế
                  </h3>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-500 text-white">
                    {pendingPurchaseOrders.length} phiếu đang chờ
                  </span>
                </div>
                <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                  <strong>Quy trình chuẩn:</strong> Khi đơn vị giao hàng mang sách tới, thủ kho đối chiếu số lượng, kiểm tra ấn phẩm.
                  Sau khi bấm <strong className="text-emerald-700">"Phê Duyệt Nhập Kho"</strong>, hệ thống sẽ tự động: 
                  <strong> (1) Cộng tồn kho bán lẻ</strong>, 
                  <strong> (2) Cập nhật Giá Vốn Bình Quân Gia Quyền (MAC)</strong>, 
                  <strong> (3) Ghi nhận công nợ nhà cung cấp</strong> và 
                  <strong> (4) Lưu nhật ký Audit Trail</strong>.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-shrink-0 self-start md:self-center">
              <button
                type="button"
                onClick={() => setIsCreateModalOpen(true)}
                className="px-4 py-2.5 rounded-2xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shadow-md shadow-amber-600/20 transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                <span>Lập Phiếu Chờ Duyệt</span>
              </button>
            </div>
          </div>

          {/* Danh sách các phiếu đang chờ duyệt */}
          {pendingPurchaseOrders.length === 0 ? (
            <div className="p-12 text-center bg-white rounded-3xl border border-slate-200/80 shadow-xs space-y-3">
              <div className="w-16 h-16 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
                <ShieldCheck className="w-8 h-8" />
              </div>
              <h4 className="text-base font-black text-slate-900">
                Toàn Bộ Phiếu Nhập Kho Đã Được Xử Lý Hoàn Tất!
              </h4>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Hiện không có phiếu nhập nào đang chờ kiểm đếm hay phê duyệt. Tất cả các lô sách đã được nhập kho vật lý an toàn và hệ thống đã ghi nhận đúng giá vốn.
              </p>
              <div className="pt-2 flex justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setActiveTab('receipts')}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-bold text-xs transition-colors cursor-pointer"
                >
                  Xem Lịch Sử Tất Cả Phiếu Nhập
                </button>
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(true)}
                  className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs shadow-xs transition-all cursor-pointer flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Tạo Phiếu Nhập Mới</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {pendingPurchaseOrders.map((order) => {
                const totalUnits = (order.items || []).reduce((s, it) => s + (Number(it.quantity) || 0), 0);
                const itemsCount = (order.items || []).length;

                return (
                  <div
                    key={order.id}
                    className="bg-white rounded-3xl border border-amber-200/80 hover:border-amber-400 shadow-xs hover:shadow-md transition-all overflow-hidden"
                  >
                    {/* Header Thẻ Phiếu */}
                    <div className="p-4 sm:p-5 bg-gradient-to-r from-amber-50/70 via-white to-slate-50/40 border-b border-amber-100/80 flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="font-mono font-black text-base text-amber-800 bg-amber-100/80 px-3 py-1 rounded-xl border border-amber-200">
                          {order.receiptCode}
                        </span>
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-black bg-amber-500 text-white animate-pulse">
                          <Clock className="w-3 h-3" /> Đang Chờ Kiểm Đếm &amp; Phê Duyệt
                        </span>
                        <div className="flex items-center gap-1.5 text-xs text-slate-600 bg-white px-2.5 py-1 rounded-xl border border-slate-200">
                          <Building2 className="w-3.5 h-3.5 text-indigo-600" />
                          <span className="font-bold text-slate-800">{order.supplierName}</span>
                        </div>
                      </div>

                      <div className="text-xs text-slate-500 flex items-center gap-3">
                        <span>Lập ngày: <strong className="text-slate-700 font-mono">{new Date(order.createdAt).toLocaleString('vi-VN')}</strong></span>
                        <span>Người lập: <strong className="text-slate-700">{order.createdByName || 'Thủ kho'}</strong></span>
                      </div>
                    </div>

                    {/* Danh sách sách trong phiếu nhập */}
                    <div className="p-4 sm:p-5">
                      <div className="border border-slate-200/80 rounded-2xl overflow-hidden">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-slate-50/90 border-b border-slate-200 text-slate-500 font-bold uppercase text-[10px]">
                            <tr>
                              <th className="py-2.5 px-4">Đầu Sách</th>
                              <th className="py-2.5 px-3 text-center">Mã SKU</th>
                              <th className="py-2.5 px-3 text-center">Số Lượng Thực Nhận</th>
                              <th className="py-2.5 px-3 text-right">Đơn Giá Nhập (đ)</th>
                              <th className="py-2.5 px-4 text-right">Thành Tiền (đ)</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {(order.items || []).map((it) => (
                              <tr key={it.id || it.bookId} className="hover:bg-slate-50/50">
                                <td className="py-3 px-4">
                                  <span className="font-bold text-slate-900 block">{it.bookTitle}</span>
                                </td>
                                <td className="py-3 px-3 text-center font-mono text-slate-500 text-[11px]">
                                  {it.bookSku || `SKU-${it.id}`}
                                </td>
                                <td className="py-3 px-3 text-center">
                                  <span className="font-black text-sky-700 bg-sky-50 px-2 py-0.5 rounded-md font-mono text-xs">
                                    +{it.quantity} cuốn
                                  </span>
                                </td>
                                <td className="py-3 px-3 text-right font-mono text-slate-600">
                                  {Number(it.costPrice || it.importPrice || 0).toLocaleString('vi-VN')} đ
                                </td>
                                <td className="py-3 px-4 text-right font-black font-mono text-slate-900">
                                  {Number(it.totalPrice || (it.quantity * (it.costPrice || it.importPrice || 0))).toLocaleString('vi-VN')} đ
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>

                      {order.note && (
                        <p className="text-xs text-slate-500 italic mt-3 bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                          📌 <strong>Ghi chú đơn hàng:</strong> {order.note}
                        </p>
                      )}
                    </div>

                    {/* Footer thanh toán & nút hành động phê duyệt */}
                    <div className="p-4 sm:p-5 bg-slate-50/80 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-4">
                      <div className="flex flex-wrap items-center gap-4 text-xs">
                        <div>
                          <span className="text-slate-400 block text-[10px] uppercase font-bold">Tổng Quy Mô Lô</span>
                          <span className="font-black text-slate-800 font-mono text-sm">{itemsCount} đầu sách ({totalUnits} cuốn)</span>
                        </div>
                        <div className="h-6 w-px bg-slate-200 hidden sm:block" />
                        <div>
                          <span className="text-slate-400 block text-[10px] uppercase font-bold">Tổng Giá Trị Phiếu</span>
                          <span className="font-black text-rose-600 font-mono text-base">
                            {Number(order.totalAmount).toLocaleString('vi-VN')} đ
                          </span>
                        </div>
                        <div className="h-6 w-px bg-slate-200 hidden sm:block" />
                        <div>
                          <span className="text-slate-400 block text-[10px] uppercase font-bold">Thanh Toán &amp; Công Nợ</span>
                          <button
                            type="button"
                            onClick={() => handleOpenPaymentModal(order)}
                            className="inline-flex items-center gap-1.5 font-bold text-xs text-sky-700 hover:text-sky-900 cursor-pointer underline decoration-dotted mt-0.5"
                            title="Bấm để cập nhật trạng thái thanh toán"
                          >
                            <span>
                              {order.paymentMethod === 'cash' ? 'Tiền mặt' : order.paymentMethod === 'credit_term' ? 'Ghi nợ NCC' : 'Chuyển khoản'}
                              {' '}({(order.paymentStatus || '').toLowerCase() === 'paid' ? '✓ Đã thanh toán' : '⏳ Chưa thanh toán'})
                            </span>
                            <Edit3 className="w-3 h-3 text-slate-400" />
                          </button>
                        </div>
                      </div>

                      {/* Các nút bấm duyệt và từ chối */}
                      <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end">
                        <button
                          type="button"
                          onClick={() => handleOpenPaymentModal(order)}
                          className="px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 font-bold text-xs transition-colors cursor-pointer flex items-center gap-1.5 shadow-2xs"
                          title="Cập nhật trạng thái thanh toán & công nợ NCC"
                        >
                          <CreditCard className="w-3.5 h-3.5 text-emerald-600" />
                          <span>Thanh Toán</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleViewReceiptDetail(order)}
                          className="px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 font-bold text-xs transition-colors cursor-pointer flex items-center gap-1.5 shadow-2xs"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Chi Tiết</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleCancelReceipt(order.id, order.receiptCode)}
                          className="px-3.5 py-2 rounded-xl bg-white hover:bg-rose-50 border border-rose-200 text-rose-600 font-bold text-xs transition-all cursor-pointer flex items-center gap-1.5 shadow-2xs"
                          title="Từ chối nhập lô hàng nếu hàng sai lệch hoặc lỗi hỏng"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          <span>Từ Chối / Hủy Bỏ</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleApproveReceipt(order.id, order.receiptCode)}
                          className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-bold text-xs shadow-md shadow-emerald-600/20 transition-all cursor-pointer flex items-center gap-2"
                          title="Xác nhận kiểm đếm đủ, cộng tồn kho và tính giá vốn MAC"
                        >
                          <Check className="w-4 h-4" />
                          <span>✓ Phê Duyệt Nhập Kho</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 2: SỔ NHẬT KÝ BIẾN ĐỘNG KHO (AUDIT TRAIL) */}
      {/* ========================================================= */}
      {activeTab === 'movements' && (
        <div className="space-y-4">
          <div className="p-3.5 rounded-2xl bg-white border border-slate-200/80 shadow-xs flex flex-col sm:flex-row gap-3 items-center justify-between">
            <div className="relative flex-1 w-full">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={movementSearch}
                onChange={(e) => setMovementSearch(e.target.value)}
                placeholder="Tìm theo tên sách, mã SKU, mã chứng từ (PNK-..., ORD-...)..."
                className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm focus:border-sky-500 focus:outline-hidden"
              />
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <select
                value={movementTypeFilter}
                onChange={(e) => setMovementTypeFilter(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 bg-white focus:outline-hidden"
              >
                <option value="ALL">Tất cả biến động</option>
                <option value="PURCHASE_RECEIPT">Nhập kho nhà cung cấp (+)</option>
                <option value="SALE_EXPORT">Xuất kho bán hàng (-)</option>
                <option value="STOCK_ADJUSTMENT">Kiểm kê / Điều chỉnh kho</option>
              </select>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm border-collapse">
                <thead>
                  <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-bold uppercase text-[10px] tracking-wider">
                    <th className="py-3 px-4">Thời Gian</th>
                    <th className="py-3 px-4">Đầu Sách</th>
                    <th className="py-3 px-4 text-center">Loại Biến Động</th>
                    <th className="py-3 px-4 text-center">Tồn Trước</th>
                    <th className="py-3 px-4 text-center">Thay Đổi</th>
                    <th className="py-3 px-4 text-center">Tồn Sau</th>
                    <th className="py-3 px-4 text-right">Giá Vốn Lô</th>
                    <th className="py-3 px-4">Mã Tham Chiếu</th>
                    <th className="py-3 px-4">Ghi Chú</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredMovements.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-12 text-center text-slate-400">
                        <Layers className="w-10 h-10 mx-auto mb-2 text-slate-300" />
                        <p className="font-semibold text-sm">Chưa có nhật ký biến động kho nào</p>
                      </td>
                    </tr>
                  ) : (
                    filteredMovements.map((mov) => {
                      const isPlus = mov.changeQuantity > 0;
                      return (
                        <tr key={mov.id} className="hover:bg-slate-50/60 transition-colors">
                          <td className="py-3.5 px-4 font-mono text-slate-500 text-[11px]">
                            {new Date(mov.createdAt).toLocaleString('vi-VN')}
                          </td>
                          <td className="py-3.5 px-4">
                            <p className="font-bold text-slate-900 truncate max-w-xs">{mov.bookTitle}</p>
                            <span className="font-mono text-sky-700 bg-sky-50 px-1 py-0.2 rounded text-[10px]">
                              SKU: {mov.bookSku}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-center">
                            {mov.movementType === 'PURCHASE_RECEIPT' ? (
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-full">
                                <ArrowUpRight className="w-3 h-3 text-emerald-600" /> Nhập Hàng NCC
                              </span>
                            ) : mov.movementType === 'SALE_EXPORT' ? (
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-rose-800 bg-rose-100 px-2 py-0.5 rounded-full">
                                <ArrowDownRight className="w-3 h-3 text-rose-600" /> Xuất Bán Đơn
                              </span>
                            ) : (
                              <span className="text-[10px] font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-full">
                                Điều Chỉnh
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-center font-medium text-slate-600">
                            {mov.previousStock}
                          </td>
                          <td className="py-3.5 px-4 text-center">
                            <span className={`font-black text-xs ${isPlus ? 'text-emerald-600' : 'text-rose-600'}`}>
                              {isPlus ? `+${mov.changeQuantity}` : mov.changeQuantity}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-center font-bold text-slate-900">
                            {mov.newStock}
                          </td>
                          <td className="py-3.5 px-4 text-right font-medium text-slate-700">
                            {Number(mov.unitCost || 0).toLocaleString('vi-VN')} đ
                          </td>
                          <td className="py-3.5 px-4">
                            <span className="font-mono text-[11px] text-indigo-700 bg-indigo-50 px-1.5 py-0.5 rounded border border-indigo-100">
                              {mov.referenceCode || 'N/A'}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-slate-500 text-[11px] truncate max-w-xs">
                            {mov.note || '—'}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 3: ĐỐI TÁC CUNG CẤP (SUPPLIERS) */}
      {/* ========================================================= */}
      {activeTab === 'suppliers' && (
        <div className="space-y-4">
          {/* Thanh công cụ tìm kiếm, lọc & thêm mới */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
            <div className="flex flex-1 flex-col sm:flex-row items-stretch sm:items-center gap-3">
              {/* Ô tìm kiếm */}
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={supplierSearch}
                  onChange={(e) => setSupplierSearch(e.target.value)}
                  placeholder="Tìm theo tên NCC, mã NCC, SĐT, người liên hệ..."
                  className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 outline-none focus:border-sky-500 focus:bg-white transition-all font-medium"
                />
              </div>

              {/* Lọc theo trạng thái hợp tác */}
              <div className="flex items-center gap-2">
                <select
                  value={supplierStatusFilter}
                  onChange={(e) => setSupplierStatusFilter(e.target.value)}
                  className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 outline-none focus:border-sky-500 cursor-pointer"
                >
                  <option value="ALL">Tất cả đối tác ({suppliers.length})</option>
                  <option value="active">Đang hợp tác ({activeSuppliersCount})</option>
                  <option value="inactive">Đã ngừng hợp tác ({inactiveSuppliersCount})</option>
                </select>
              </div>
            </div>

            {/* Nút thêm mới */}
            <button
              type="button"
              onClick={() => setIsNewSupplierModalOpen(true)}
              className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs shadow-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer flex-shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>+ Thêm Nhà Cung Cấp</span>
            </button>
          </div>

          {/* Danh sách thẻ Nhà Cung Cấp */}
          {filteredSuppliers.length === 0 ? (
            <div className="p-12 text-center bg-white rounded-2xl border border-slate-200/80">
              <Building2 className="w-10 h-10 text-slate-300 mx-auto mb-2" />
              <p className="font-bold text-slate-700 text-sm">Không tìm thấy nhà cung cấp nào</p>
              <p className="text-xs text-slate-400 mt-1">
                Thử thay đổi từ khóa tìm kiếm hoặc trạng thái lọc để xem kết quả.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredSuppliers.map((sup) => {
                const isInactive = (sup.status || 'active') === 'inactive';
                return (
                  <div
                    key={sup.id}
                    className={`p-5 rounded-2xl border transition-all flex flex-col justify-between ${
                      isInactive
                        ? 'bg-slate-50/80 border-slate-300 opacity-90'
                        : 'bg-white border-slate-200/80 shadow-xs hover:border-sky-300'
                    }`}
                  >
                    <div>
                      {/* Badge Mã & Trạng thái */}
                      <div className="flex items-start justify-between gap-2">
                        <span className="font-mono text-[10px] font-bold text-sky-700 bg-sky-50 px-2 py-0.5 rounded border border-sky-100">
                          {sup.code || `NCC-${sup.id}`}
                        </span>

                        {isInactive ? (
                          <span className="text-[10px] font-bold text-rose-700 bg-rose-50 border border-rose-200 px-2 py-0.5 rounded-full flex items-center gap-1">
                            <Ban className="w-3 h-3" /> Tạm ngừng hợp tác
                          </span>
                        ) : (
                          <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3" /> Đang hợp tác
                          </span>
                        )}
                      </div>

                      {/* Tên Nhà cung cấp */}
                      <h3 className={`font-black text-base mt-2.5 ${isInactive ? 'text-slate-600 line-through decoration-slate-400' : 'text-slate-900'}`}>
                        {sup.name}
                      </h3>

                      {/* Thông tin liên hệ */}
                      <div className="mt-3.5 space-y-1.5 text-xs text-slate-600">
                        {sup.contactName && (
                          <div className="flex items-center gap-2">
                            <User className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                            <span>Người đại diện: <strong className="text-slate-800">{sup.contactName}</strong></span>
                          </div>
                        )}
                        {sup.phone && (
                          <div className="flex items-center gap-2">
                            <Phone className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                            <span>{sup.phone}</span>
                          </div>
                        )}
                        {sup.email && (
                          <div className="flex items-center gap-2">
                            <Mail className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                            <span className="truncate">{sup.email}</span>
                          </div>
                        )}
                        {sup.address && (
                          <div className="flex items-center gap-2">
                            <MapPin className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                            <span className="truncate">{sup.address}</span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Phần chân Card: Công nợ & Nút hành động */}
                    <div className="mt-4 pt-3.5 border-t border-slate-100">
                      <div className="flex items-center justify-between text-xs mb-3">
                        <span className="text-slate-400">Công nợ hiện tại:</span>
                        <span className="font-black text-slate-900 font-mono">
                          {Number(sup.debtAmount || sup.debtBalance || 0).toLocaleString('vi-VN')} đ
                        </span>
                      </div>

                      {/* Nút bấm ngừng hợp tác / khôi phục */}
                      {/* Nút bấm ngừng hợp tác / khôi phục (Chỉ Quản trị viên) */}
                      {isAdmin ? (
                        isInactive ? (
                          <button
                            type="button"
                            disabled={togglingSupplierId === sup.id}
                            onClick={() => handleToggleSupplierStatus(sup)}
                            className="w-full py-2.5 px-3 rounded-2xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-700 font-bold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-2xs disabled:opacity-50"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>{togglingSupplierId === sup.id ? 'Đang cập nhật...' : 'Khôi phục hợp tác'}</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={togglingSupplierId === sup.id}
                            onClick={() => handleToggleSupplierStatus(sup)}
                            className="w-full py-2.5 px-3 rounded-2xl bg-white hover:bg-rose-50 border border-rose-200 text-rose-600 hover:text-rose-700 font-bold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-2xs disabled:opacity-50"
                          >
                            <Ban className="w-3.5 h-3.5" />
                            <span>{togglingSupplierId === sup.id ? 'Đang cập nhật...' : 'Ngừng hợp tác'}</span>
                          </button>
                        )
                      ) : (
                        <div
                          className="w-full py-2 px-3 rounded-2xl bg-slate-50 border border-slate-200 text-slate-400 font-medium text-[11px] flex items-center justify-center gap-1.5 cursor-not-allowed"
                          title="Chỉ Quản trị viên mới có quyền điều chỉnh quan hệ hợp tác"
                        >
                          <ShieldCheck className="w-3.5 h-3.5 text-slate-400" />
                          <span>Chỉ Admin mới điều chỉnh hợp tác</span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL 1: TẠO PHIẾU NHẬP KHO CHUẨN ERP */}
      {/* ========================================================= */}
      <CreateGoodsReceiptModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onSuccess={() => {
          showToast('Đã tạo và xử lý phiếu nhập kho thành công!');
          loadWarehouseData();
        }}
      />

      {/* ========================================================= */}
      {/* MODAL 2: XEM CHI TIẾT PHIẾU NHẬP KHO */}
      {/* ========================================================= */}
      {isDetailModalOpen && selectedOrderDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-100 w-full max-w-2xl overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-black text-slate-900 text-base">
                    Chi Tiết Phiếu Nhập [{selectedOrderDetail.receiptCode}]
                  </h3>
                  {(selectedOrderDetail.status || '').toUpperCase() === 'COMPLETED' ? (
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" /> Đã Nhập Kho
                    </span>
                  ) : (selectedOrderDetail.status || '').toUpperCase() === 'PENDING_APPROVAL' ? (
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 flex items-center gap-1">
                      <Clock className="w-3 h-3" /> Chờ Duyệt
                    </span>
                  ) : (
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 flex items-center gap-1">
                      <XCircle className="w-3 h-3" /> Đã Hủy
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  NCC: <strong>{selectedOrderDetail.supplierName}</strong> | Lập ngày: {new Date(selectedOrderDetail.createdAt).toLocaleString('vi-VN')}
                  {selectedOrderDetail.approverName && ` | Người duyệt: ${selectedOrderDetail.approverName}`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsDetailModalOpen(false)}
                className="p-1.5 rounded-xl hover:bg-slate-200/60 text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
              <div className="rounded-2xl border border-slate-200 overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase text-[10px]">
                    <tr>
                      <th className="py-2.5 px-3">Tên Sách</th>
                      <th className="py-2.5 px-3 text-center">Số Lượng</th>
                      <th className="py-2.5 px-3 text-right">Đơn Giá Nhập</th>
                      <th className="py-2.5 px-3 text-right">Thành Tiền</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(selectedOrderDetail.items || []).map((it) => (
                      <tr key={it.id}>
                        <td className="py-2.5 px-3">
                          <p className="font-bold text-slate-900">{it.bookTitle}</p>
                          <span className="font-mono text-sky-700 text-[10px]">SKU: {it.bookSku}</span>
                        </td>
                        <td className="py-2.5 px-3 text-center font-bold">{it.quantity}</td>
                        <td className="py-2.5 px-3 text-right font-mono text-slate-700">
                          {Number(it.importPrice ?? it.costPrice ?? 0).toLocaleString('vi-VN')} đ
                        </td>
                        <td className="py-2.5 px-3 text-right font-black">
                          {Number(it.totalPrice ?? (Number(it.quantity || 0) * Number(it.importPrice ?? it.costPrice ?? 0))).toLocaleString('vi-VN')} đ
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs flex justify-between items-center">
                <span className="font-bold text-slate-600">Tổng cộng:</span>
                <span className="font-black text-base text-rose-600">
                  {Number(selectedOrderDetail.totalAmount).toLocaleString('vi-VN')} đ
                </span>
              </div>

              {/* TÌNH TRẠNG THANH TOÁN VÀ CÔNG NỢ */}
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">Trạng Thái Thanh Toán Tiền Hàng</span>
                  <div className="flex items-center gap-2 mt-1">
                    {(selectedOrderDetail.status || '').toUpperCase() === 'CANCELLED' ? (
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-200 text-slate-600">
                        ✕ Không phát sinh công nợ (Phiếu đã bị hủy bỏ)
                      </span>
                    ) : (
                      <>
                        <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                          (selectedOrderDetail.paymentStatus || '').toLowerCase() === 'paid'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-rose-100 text-rose-800'
                        }`}>
                          {(selectedOrderDetail.paymentStatus || '').toLowerCase() === 'paid' ? '✓ Đã thanh toán đầy đủ' : '⏳ Chưa thanh toán (Ghi nợ NCC)'}
                        </span>
                        <span className="text-slate-500 font-medium">
                          Hình thức: <strong>{selectedOrderDetail.paymentMethod === 'cash' ? 'Tiền mặt' : selectedOrderDetail.paymentMethod === 'credit_term' ? 'Ghi sổ nợ' : 'Chuyển khoản'}</strong>
                        </span>
                      </>
                    )}
                  </div>
                </div>

                {(selectedOrderDetail.status || '').toUpperCase() !== 'CANCELLED' && (
                  <button
                    type="button"
                    onClick={() => handleOpenPaymentModal(selectedOrderDetail)}
                    className="px-3.5 py-2 rounded-xl bg-white hover:bg-emerald-50 border border-slate-200 hover:border-emerald-300 text-slate-700 hover:text-emerald-700 font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer shadow-2xs"
                  >
                    <CreditCard className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Thay Đổi Thanh Toán</span>
                  </button>
                )}
              </div>

              {selectedOrderDetail.note && (
                <p className="text-xs text-slate-500 italic">
                  Ghi chú: {selectedOrderDetail.note}
                </p>
              )}
            </div>

            <div className="px-6 py-3 border-t border-slate-100 bg-slate-50 flex flex-col sm:flex-row items-center justify-between gap-3">
              <div>
                {(selectedOrderDetail.status || '').toUpperCase() === 'PENDING_APPROVAL' ? (
                  <span className="text-[11px] text-amber-700 font-medium">
                    ⚠️ Phiếu đang chờ kiểm đếm thực tế để cộng tồn kho & tính giá vốn
                  </span>
                ) : (
                  <span className="text-[11px] text-slate-400 font-mono">
                    Mã chứng từ: {selectedOrderDetail.receiptCode}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsDetailModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold text-xs cursor-pointer"
                >
                  Đóng
                </button>

                {(selectedOrderDetail.status || '').toUpperCase() === 'PENDING_APPROVAL' && (
                  <>
                    <button
                      type="button"
                      onClick={() => handleCancelReceipt(selectedOrderDetail.id, selectedOrderDetail.receiptCode)}
                      className="px-3.5 py-2 rounded-xl bg-white hover:bg-rose-50 border border-rose-200 text-rose-600 font-bold text-xs cursor-pointer flex items-center gap-1.5 shadow-2xs"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      <span>Từ Chối / Hủy</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleApproveReceipt(selectedOrderDetail.id, selectedOrderDetail.receiptCode)}
                      className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs cursor-pointer flex items-center gap-1.5 shadow-sm shadow-emerald-600/30"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Duyệt Nhập Kho</span>
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL 3: THÊM NHÀ CUNG CẤP MỚI */}
      {/* ========================================================= */}
      {isNewSupplierModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-100 w-full max-w-lg overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-black text-slate-900 text-base">Thêm Nhà Cung Cấp Mới</h3>
              <button
                type="button"
                onClick={() => setIsNewSupplierModalOpen(false)}
                className="p-1.5 rounded-xl hover:bg-slate-100 text-slate-400 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveSupplier} className="p-6 space-y-3.5 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Tên Nhà Cung Cấp *</label>
                <input
                  type="text"
                  required
                  value={newSupplier.name}
                  onChange={(e) => setNewSupplier({ ...newSupplier, name: e.target.value })}
                  placeholder="Ví dụ: NXB Kim Đồng, NXB Trẻ..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:border-sky-500 focus:outline-hidden"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Mã NCC (để trống tự sinh)</label>
                  <input
                    type="text"
                    value={newSupplier.code}
                    onChange={(e) => setNewSupplier({ ...newSupplier, code: e.target.value })}
                    placeholder="VD: NCC-KD"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:border-sky-500 focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Số Điện Thoại *</label>
                  <input
                    type="tel"
                    required
                    value={newSupplier.phone}
                    onChange={(e) => setNewSupplier({ ...newSupplier, phone: e.target.value })}
                    placeholder="028 3939..."
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:border-sky-500 focus:outline-hidden"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Người Liên Hệ</label>
                  <input
                    type="text"
                    value={newSupplier.contactName}
                    onChange={(e) => setNewSupplier({ ...newSupplier, contactName: e.target.value })}
                    placeholder="Nguyễn Văn A"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:border-sky-500 focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Email</label>
                  <input
                    type="email"
                    value={newSupplier.email}
                    onChange={(e) => setNewSupplier({ ...newSupplier, email: e.target.value })}
                    placeholder="contact@nxb.vn"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:border-sky-500 focus:outline-hidden"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Địa Chỉ</label>
                <input
                  type="text"
                  value={newSupplier.address}
                  onChange={(e) => setNewSupplier({ ...newSupplier, address: e.target.value })}
                  placeholder="Số nhà, đường, quận/huyện, thành phố..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:border-sky-500 focus:outline-hidden"
                />
              </div>

              <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsNewSupplierModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={savingSupplier}
                  className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold cursor-pointer flex items-center gap-1.5"
                >
                  {savingSupplier ? 'Đang lưu...' : 'Lưu Nhà Cung Cấp'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL 4: CẬP NHẬT TRẠNG THÁI THANH TOÁN & CÔNG NỢ */}
      {/* ========================================================= */}
      {isPaymentModalOpen && selectedPaymentOrder && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-100 w-full max-w-lg overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-emerald-50 via-white to-sky-50">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-emerald-600 text-white shadow-xs">
                  <CreditCard className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-black text-slate-900 text-sm">
                    Cập Nhật Thanh Toán Phiếu [{selectedPaymentOrder.receiptCode}]
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Đối tác: <strong>{selectedPaymentOrder.supplierName}</strong>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsPaymentModalOpen(false)}
                className="p-1.5 rounded-xl hover:bg-slate-200/60 text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* KIỂM TRA LOGIC THỰC TẾ: Nếu phiếu ĐÃ THANH TOÁN */}
            {(selectedPaymentOrder.paymentStatus || '').toLowerCase() === 'paid' ? (
              <div className="p-6 space-y-4 text-xs">
                <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200/80 flex items-start gap-3">
                  <div className="p-2 rounded-xl bg-emerald-600 text-white flex-shrink-0">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-black text-emerald-950 text-sm">Phiếu Nhập Này Đã Thanh Toán Hoàn Tất</h4>
                    <p className="text-emerald-800 text-xs mt-1 leading-relaxed">
                      Số tiền <strong>{Number(selectedPaymentOrder.totalAmount).toLocaleString('vi-VN')} đ</strong> đã được thanh toán cho đối tác <strong>{selectedPaymentOrder.supplierName}</strong> qua hình thức <strong>{selectedPaymentOrder.paymentMethod === 'cash' ? 'Tiền mặt' : selectedPaymentOrder.paymentMethod === 'credit_term' ? 'Ghi nợ' : 'Chuyển khoản'}</strong>.
                    </p>
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-slate-600 space-y-2">
                  <div className="flex items-center gap-2 font-bold text-slate-800">
                    <AlertTriangle className="w-4 h-4 text-amber-500" />
                    <span>Quy tắc Kế toán &amp; Kiểm soát Gian lận (VAS / IFRS):</span>
                  </div>
                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    Trong thực tế doanh nghiệp, <strong>không được phép tùy tiện chuyển từ "Đã thanh toán" ngược về "Ghi nợ"</strong>, bởi vì tiền đã thực tế trích khỏi quỹ hoặc tài khoản ngân hàng. Việc đảo ngược tùy ý sẽ gây rủi ro thất thoát tiền và sai lệch biên bản đối soát công nợ cuối kỳ với Nhà xuất bản.
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-2.5">
                  {isAdmin ? (
                    <button
                      type="button"
                      onClick={() => handleRollbackPaymentWithAudit(selectedPaymentOrder)}
                      className="w-full sm:w-auto px-4 py-2.5 rounded-2xl bg-white hover:bg-rose-50 border border-rose-200 text-rose-700 font-bold text-xs transition-colors cursor-pointer flex items-center justify-center gap-1.5 shadow-2xs"
                      title="Chỉ Quản trị viên mới có thẩm quyền khi thực tế chưa xuất tiền quỹ"
                    >
                      <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
                      <span>Hủy Thanh Toán (Quyền Quản Trị - Cần Giải Trình)</span>
                    </button>
                  ) : (
                    <div className="flex items-center gap-1.5 text-[11px] text-slate-500 font-medium bg-slate-100 px-3.5 py-2 rounded-2xl border border-slate-200">
                      <ShieldCheck className="w-4 h-4 text-slate-400 flex-shrink-0" />
                      <span>Nhân viên không có quyền đảo ngược chứng từ thanh toán</span>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => setIsPaymentModalOpen(false)}
                    className="w-full sm:w-auto px-5 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white font-bold text-xs transition-colors cursor-pointer"
                  >
                    Đóng
                  </button>
                </div>
              </div>
            ) : (
              /* NẾU PHIẾU ĐANG LÀ CHƯA THANH TOÁN (GHI NỢ) -> Cho phép bấm "Xác Nhận Đã Thanh Toán" */
              <form onSubmit={handleSavePaymentStatus} className="p-6 space-y-4 text-xs">
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center justify-between font-mono">
                  <span className="font-bold text-slate-600 font-sans">Tổng tiền cần thanh toán:</span>
                  <span className="text-base font-black text-rose-600">
                    {Number(selectedPaymentOrder.totalAmount).toLocaleString('vi-VN')} đ
                  </span>
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1.5">
                    Hành Động Thanh Toán <span className="text-rose-500">*</span>
                  </label>
                  <div className="p-3 rounded-2xl border border-emerald-500 bg-emerald-50 text-emerald-900">
                    <div className="flex items-center gap-2 font-black text-xs">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      <span>Xác Nhận Đã Thanh Toán Đủ Tiền Hàng Cho NCC</span>
                    </div>
                    <p className="text-[10px] text-emerald-700 mt-1">
                      Sau khi xác nhận, hệ thống sẽ tự động trừ bớt <strong>{Number(selectedPaymentOrder.totalAmount).toLocaleString('vi-VN')} đ</strong> khỏi số dư nợ phải trả của nhà cung cấp này.
                    </p>
                  </div>
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1.5">
                    Phương Thức Chi Tiền <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={newPaymentMethod}
                    onChange={(e) => setNewPaymentMethod(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 bg-white focus:border-sky-500 focus:outline-hidden cursor-pointer"
                  >
                    <option value="bank_transfer">Chuyển khoản ngân hàng (Ủy nhiệm chi - UNC)</option>
                    <option value="cash">Tiền mặt tại kho / thủ quỹ</option>
                  </select>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setIsPaymentModalOpen(false)}
                    className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-bold text-xs transition-colors cursor-pointer"
                  >
                    Hủy bỏ
                  </button>
                  <button
                    type="submit"
                    disabled={updatingPayment}
                    className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold text-xs shadow-md shadow-emerald-600/20 transition-all cursor-pointer flex items-center gap-1.5"
                  >
                    <Check className="w-4 h-4" />
                    <span>{updatingPayment ? 'Đang hạch toán...' : 'Xác Nhận Đã Thanh Toán Cho NCC'}</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
