import { useState, useMemo, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import adminService from '../../services/adminService';
import CreateGoodsReceiptModal from '../inventory/CreateGoodsReceiptModal';
import {
  TrendingUp,
  ShoppingBag,
  BookOpen,
  Users,
  AlertTriangle,
  ArrowUpRight,
  ArrowDownRight,
  Clock,
  CheckCircle2,
  Eye,
  RefreshCw,
  ChevronRight,
  Package,
  X,
  Check
} from 'lucide-react';

const CATEGORY_COLORS = ['#0284c7', '#6366f1', '#10b981', '#f59e0b', '#ec4899', '#64748b'];

const INITIAL_KPI_STATS = {
  revenueToday: 0,
  revenueTodayGrowth: 0,
  revenueMonth: 0,
  revenueMonthGrowth: 0,
  newOrdersPending: 0,
  totalOrdersMonth: 0,
  ordersGrowth: 0,
  totalBooksSold: 0,
  currentMonthBooksSold: 0,
  booksSoldGrowth: 0,
  newCustomersMonth: 0,
  totalCustomers: 0,
  customersGrowth: 0,
};

function formatDailyChartItem(dateStr) {
  if (!dateStr || typeof dateStr !== 'string') {
    return { label: '', date: '' };
  }
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) {
    return { label: dateStr, date: dateStr };
  }
  const [year, month, day] = parts;
  const dateObj = new Date(year, month - 1, day);
  const now = new Date();
  const isToday =
    dateObj.getFullYear() === now.getFullYear() &&
    dateObj.getMonth() === now.getMonth() &&
    dateObj.getDate() === now.getDate();

  const dd = String(day).padStart(2, '0');
  const mm = String(month).padStart(2, '0');
  const dayNames = ['CN', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];
  const dayLabel = dayNames[dateObj.getDay()];

  return {
    label: `${dayLabel} (${dd}/${mm})`,
    date: isToday ? 'Hôm nay' : `${dd}/${mm}`,
  };
}

function formatDateTime(value) {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleString('vi-VN');
}

function GrowthBadge({ rate, className = '' }) {
  const num = Number(rate ?? 0);
  if (num > 0) {
    return (
      <span className={`inline-flex items-center font-bold text-emerald-600 ${className}`}>
        <ArrowUpRight className="w-3.5 h-3.5" />
        +{num}%
      </span>
    );
  }
  if (num < 0) {
    return (
      <span className={`inline-flex items-center font-bold text-rose-600 ${className}`}>
        <ArrowDownRight className="w-3.5 h-3.5" />
        {num}%
      </span>
    );
  }
  return <span className={`inline-flex items-center font-bold text-slate-400 ${className}`}>0%</span>;
}

export default function DashboardOverview() {
  const [chartView, setChartView] = useState('7days'); // '7days' | '12months'
  const [kpiPeriod, setKpiPeriod] = useState('month'); // 'month' | 'today'

  const [isLoading, setIsLoading] = useState(true);
  const [statsError, setStatsError] = useState(null);

  const [kpiStats, setKpiStats] = useState(INITIAL_KPI_STATS);
  const [chartData7Days, setChartData7Days] = useState([]);
  const [chartData12Months, setChartData12Months] = useState([]);
  const [categoryShares, setCategoryShares] = useState([]);
  const [ordersToConfirm, setOrdersToConfirm] = useState([]);
  const [lowStockBooks, setLowStockBooks] = useState([]);

  const applyDashboardResponse = useCallback((statsRes, ordersRes) => {
    if (statsRes) {
      setStatsError(null);
      const currentMonthRevenue = Number(statsRes.current_month_revenue ?? statsRes.currentMonthRevenue ?? 0);
      const revenueMonthGrowth = Number(statsRes.revenue_growth_rate ?? statsRes.revenueGrowthRate ?? 0);
      const revenueToday = Number(statsRes.today_revenue ?? statsRes.todayRevenue ?? 0);
      const revenueTodayGrowth = Number(statsRes.today_revenue_growth_rate ?? statsRes.todayRevenueGrowthRate ?? 0);
      const newOrdersPending = Number(statsRes.pending_order_count ?? statsRes.pendingOrderCount ?? 0);
      const totalOrdersMonth = Number(statsRes.current_month_orders ?? statsRes.currentMonthOrders ?? 0);
      const ordersGrowth = Number(statsRes.orders_growth_rate ?? statsRes.ordersGrowthRate ?? 0);
      const totalBooksSold = Number(statsRes.total_books_sold ?? statsRes.totalBooksSold ?? 0);
      const currentMonthBooksSold = Number(statsRes.current_month_books_sold ?? statsRes.currentMonthBooksSold ?? 0);
      const booksSoldGrowth = Number(statsRes.books_sold_growth_rate ?? statsRes.booksSoldGrowthRate ?? 0);
      const newCustomersMonth = Number(statsRes.new_customers_current_month ?? statsRes.newCustomersCurrentMonth ?? 0);
      const totalCustomers = Number(statsRes.total_customers ?? statsRes.totalCustomers ?? 0);
      const customersGrowth = Number(statsRes.customers_growth_rate ?? statsRes.customersGrowthRate ?? 0);

      setKpiStats({
        revenueToday,
        revenueTodayGrowth,
        revenueMonth: currentMonthRevenue,
        revenueMonthGrowth,
        newOrdersPending,
        totalOrdersMonth,
        ordersGrowth,
        totalBooksSold,
        currentMonthBooksSold,
        booksSoldGrowth,
        newCustomersMonth,
        totalCustomers,
        customersGrowth,
      });

      const rev7Days = statsRes.daily_revenue_last_7_days || statsRes.dailyRevenueLast7Days || [];
      setChartData7Days(
        Array.isArray(rev7Days)
          ? rev7Days.map((item) => {
              const formatted = formatDailyChartItem(item.date);
              return {
                label: item.dayOfWeek || item.label || formatted.label || item.date,
                date: formatted.date || item.date,
                revenue: Number(item.revenue ?? item.totalRevenue ?? 0),
                orders: Number(item.order_count ?? item.orderCount ?? item.orders ?? 0),
              };
            })
          : []
      );

      const rev12Months = statsRes.monthly_revenue_current_year || statsRes.monthlyRevenueCurrentYear || [];
      setChartData12Months(
        Array.isArray(rev12Months)
          ? rev12Months.map((item) => ({
              label: item.label || `T${item.month}`,
              date: item.short_label || item.shortLabel || `T${item.month}`,
              revenue: Number(item.revenue ?? 0),
              orders: Number(item.order_count ?? item.orderCount ?? 0),
            }))
          : []
      );

      const rawCategories = statsRes.category_revenue_shares || statsRes.categoryRevenueShares || [];
      setCategoryShares(
        Array.isArray(rawCategories)
          ? rawCategories.map((cat, idx) => ({
              id: cat.id,
              name: cat.name || 'Khác',
              slug: cat.slug || `cat-${idx}`,
              revenue: Number(cat.revenue ?? 0),
              percent: Number(cat.percent ?? 0),
              color: CATEGORY_COLORS[idx % CATEGORY_COLORS.length],
            }))
          : []
      );

      const rawLowStock = statsRes.low_stock_books || statsRes.lowStockBooks || [];
      setLowStockBooks(
        Array.isArray(rawLowStock)
          ? rawLowStock.map((b) => ({
              id: b.id,
              title: b.title,
              slug: b.slug,
              sku: b.sku || `SKU-${b.id}`,
              thumbnail: b.thumbnail_url || b.thumbnailUrl || b.thumbnail || 'https://placehold.co/80x110/eff6ff/2563eb?text=Book',
              stockQuantity: Number(b.stock_quantity ?? b.stockQuantity ?? 0),
              salePrice: Number(b.sale_price ?? b.salePrice ?? 0),
              categoryName: b.category_name || b.categoryName || 'Sách',
            }))
          : []
      );
    } else {
      setStatsError('Không thể tải số liệu thống kê từ máy chủ. Vui lòng kiểm tra kết nối backend hoặc phiên đăng nhập.');
    }

    if (ordersRes) {
      const orders =
        ordersRes?.content ||
        ordersRes?.data?.content ||
        (Array.isArray(ordersRes?.data) ? ordersRes.data : Array.isArray(ordersRes) ? ordersRes : []);
      setOrdersToConfirm(
        Array.isArray(orders)
          ? orders.slice(0, 6).map((o) => ({
              id: o.id,
              orderCode: o.order_code || o.orderCode || `ORD-${o.id}`,
              customerName: o.recipient_name || o.recipientName || o.customerName || 'Khách Hàng',
              customerPhone: o.recipient_phone || o.recipientPhone || o.customerPhone || '',
              customerEmail: o.customerEmail || o.email || '',
              shippingAddress: o.shipping_address || o.shippingAddress || 'Chưa cập nhật địa chỉ',
              paymentMethod: (o.payment_method || o.paymentMethod || 'cod').toLowerCase(),
              paymentStatus: (o.payment_status || o.paymentStatus || 'unpaid').toLowerCase(),
              orderStatus: (o.order_status || o.orderStatus || 'pending').toLowerCase(),
              totalAmount: Number(o.total_amount ?? o.totalAmount ?? 0),
              shippingFee: Number(o.shipping_fee ?? o.shippingFee ?? 0),
              discountAmount: Number(o.discount_amount ?? o.discountAmount ?? 0),
              totalItems: Number(o.total_items ?? o.totalItems ?? 0),
              couponCode: o.coupon_code || o.couponCode || null,
              createdAt: o.created_at || o.createdAt || '',
              items: o.items || o.orderItems || [],
            }))
          : []
      );
    } else {
      setOrdersToConfirm([]);
    }
  }, []);

  const fetchDashboardData = useCallback(async () => {
    try {
      const [statsRes, ordersRes] = await Promise.all([
        adminService.getDashboardStats(),
        adminService.getOrders({ orderStatus: 'pending', size: 6 }),
      ]);
      applyDashboardResponse(statsRes, ordersRes);
    } catch (err) {
      console.warn('Lỗi khi tải dữ liệu Dashboard:', err);
      setStatsError('Không thể tải dữ liệu Dashboard. Vui lòng thử làm mới lại.');
    } finally {
      setIsLoading(false);
    }
  }, [applyDashboardResponse]);

  const handleRefresh = () => {
    setIsLoading(true);
    setStatsError(null);
    fetchDashboardData();
  };

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      adminService.getDashboardStats(),
      adminService.getOrders({ orderStatus: 'pending', size: 6 }),
    ])
      .then(([statsRes, ordersRes]) => {
        if (!cancelled) {
          applyDashboardResponse(statsRes, ordersRes);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          console.warn('Lỗi khi tải dữ liệu Dashboard:', err);
          setStatsError('Không thể tải dữ liệu Dashboard. Vui lòng thử làm mới lại.');
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [applyDashboardResponse]);

  const [selectedOrderForModal, setSelectedOrderForModal] = useState(null);
  const [hoveredCategory, setHoveredCategory] = useState(null);

  const handleOpenQuickViewOrder = async (ord) => {
    setSelectedOrderForModal(ord);
    try {
      const detail = await adminService.getOrderDetail(ord.id);
      if (detail) {
        const mappedItems = (detail.items || []).map((it) => ({
          id: it.id || it.book_id || it.bookId,
          bookId: it.book_id || it.bookId,
          title: it.book_title || it.bookTitle || it.title || 'Sách',
          thumbnail: it.thumbnail_url || it.thumbnailUrl || it.thumbnail || 'https://placehold.co/80x110/eff6ff/2563eb?text=Book',
          total: Number(it.total_price ?? it.totalPrice ?? it.total ?? Number(it.price || 0) * Number(it.quantity || 1)),
          price: Number(it.price || 0),
          quantity: Number(it.quantity || 1),
          sku: it.sku || `SKU-${it.book_id || it.bookId || it.id || ''}`,
        }));
        setSelectedOrderForModal((prev) =>
          prev && prev.id === ord.id
            ? {
                ...prev,
                shippingAddress: detail.shipping_address || detail.shippingAddress || prev.shippingAddress,
                shippingFee: Number(detail.shipping_fee ?? detail.shippingFee ?? prev.shippingFee ?? 0),
                discountAmount: Number(detail.discount_amount ?? detail.discountAmount ?? prev.discountAmount ?? 0),
                totalAmount: Number(detail.total_amount ?? detail.totalAmount ?? prev.totalAmount ?? 0),
                items: mappedItems,
              }
            : prev
        );
      }
    } catch (err) {
      console.warn('Không thể tải chi tiết đơn hàng trên Dashboard:', err);
    }
  };

  const activeChartData = chartView === '7days' ? chartData7Days : chartData12Months;
  const maxRevenueVal = useMemo(() => {
    if (activeChartData.length === 0) return 0;
    return Math.max(...activeChartData.map((d) => Number(d.revenue || 0)));
  }, [activeChartData]);

  const handleQuickConfirmOrder = async (orderOrCode) => {
    const ord =
      typeof orderOrCode === 'object'
        ? orderOrCode
        : ordersToConfirm.find((o) => o.orderCode === orderOrCode);
    const orderCode = ord?.orderCode || orderOrCode;

    try {
      if (ord?.id) {
        await adminService.updateOrderStatus(ord.id, 'confirmed', 'Xác nhận nhanh từ Dashboard');
      }
      setOrdersToConfirm((prev) =>
        prev.map((o) => (o.orderCode === orderCode ? { ...o, orderStatus: 'confirmed' } : o))
      );
      alert(`Đã xác nhận thành công đơn hàng: ${orderCode}! Hệ thống đang tạo vận đơn giao nhận.`);
      if (selectedOrderForModal?.orderCode === orderCode) {
        setSelectedOrderForModal(null);
      }
      fetchDashboardData();
    } catch (err) {
      alert('Lỗi khi xác nhận đơn hàng: ' + (err.message || 'Vui lòng thử lại'));
    }
  };

  const [isReceiptModalOpen, setIsReceiptModalOpen] = useState(false);
  const [selectedBookForReceipt, setSelectedBookForReceipt] = useState(null);

  const handleRestock = (bookOrSku) => {
    const book =
      typeof bookOrSku === 'object'
        ? bookOrSku
        : lowStockBooks.find((b) => b.sku === bookOrSku);
    setSelectedBookForReceipt(book || null);
    setIsReceiptModalOpen(true);
  };

  const radius = 64;
  const circumference = 2 * Math.PI * radius;
  const donutSegments = useMemo(() => {
    const totalCategoryPercent = categoryShares.reduce((sum, cat) => sum + cat.percent, 0) || 100;
    return categoryShares.reduce(
      (acc, cat) => {
        const strokeLength = (cat.percent / totalCategoryPercent) * circumference;
        const segment = {
          ...cat,
          strokeDasharray: `${strokeLength} ${circumference - strokeLength}`,
          strokeDashoffset: -acc.offset,
        };
        return {
          offset: acc.offset + strokeLength,
          items: [...acc.items, segment],
        };
      },
      { offset: 0, items: [] }
    ).items;
  }, [categoryShares, circumference]);

  return (
    <div className="space-y-6 sm:space-y-8 font-sans">
      {/* ========================================================= */}
      {/* HEADER BẢNG ĐIỀU KHIỂN & QUICK REFRESH */}
      {/* ========================================================= */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
              Tổng Quan Hoạt Động
            </h1>
            <span className="bg-sky-100 text-sky-700 text-[10px] font-black px-2 py-0.5 rounded-full uppercase">
              Real-time
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Theo dõi doanh thu, đơn hàng và các chỉ số hoạt động kinh doanh thực tế từ CSDL
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <div className="flex items-center rounded-xl bg-slate-100 p-1 text-xs font-bold">
            <button
              type="button"
              onClick={() => setKpiPeriod('today')}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                kpiPeriod === 'today'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              Hôm nay
            </button>
            <button
              type="button"
              onClick={() => setKpiPeriod('month')}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                kpiPeriod === 'month'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              Tháng này
            </button>
          </div>

          <button
            type="button"
            onClick={handleRefresh}
            disabled={isLoading}
            className="p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 transition-colors cursor-pointer shadow-2xs disabled:opacity-60"
            title="Làm mới dữ liệu"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {statsError && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center justify-between gap-3">
          <span>{statsError}</span>
          <button
            type="button"
            onClick={handleRefresh}
            className="px-3 py-1 rounded-lg bg-rose-600 text-white font-bold hover:bg-rose-700 transition-colors cursor-pointer shrink-0"
          >
            Thử lại
          </button>
        </div>
      )}

      {/* ========================================================= */}
      {/* 1. HÀNG THẺ CHỈ SỐ KPI (STAT CARDS) */}
      {/* ========================================================= */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        {/* Card 1: Doanh Thu */}
        <div className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-xs hover:shadow-md transition-shadow relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-br from-sky-500/10 to-transparent rounded-bl-full pointer-events-none" />
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              {kpiPeriod === 'today' ? 'Doanh Thu Hôm Nay' : 'Doanh Thu Tháng Này'}
            </span>
            <div className="p-2.5 rounded-xl bg-sky-50 text-sky-600 group-hover:scale-110 transition-transform">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-black text-slate-900">
              {kpiPeriod === 'today'
                ? `${kpiStats.revenueToday.toLocaleString('vi-VN')} đ`
                : `${kpiStats.revenueMonth.toLocaleString('vi-VN')} đ`}
            </span>
          </div>
          <div className="mt-2.5 flex items-center gap-1.5 text-xs">
            <GrowthBadge
              rate={kpiPeriod === 'today' ? kpiStats.revenueTodayGrowth : kpiStats.revenueMonthGrowth}
            />
            <span className="text-slate-400 font-normal">
              so với {kpiPeriod === 'today' ? 'ngày hôm qua' : 'tháng trước'}
            </span>
          </div>
        </div>

        {/* Card 2: Đơn Hàng Mới (Chờ xử lý) */}
        <div className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-xs hover:shadow-md transition-shadow relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-br from-indigo-500/10 to-transparent rounded-bl-full pointer-events-none" />
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Đơn Mới Chờ Xử Lý
            </span>
            <div className="p-2.5 rounded-xl bg-indigo-50 text-indigo-600 group-hover:scale-110 transition-transform">
              <ShoppingBag className="w-5 h-5" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-black text-slate-900">
              {kpiStats.newOrdersPending}
            </span>
            <span className="text-xs font-semibold text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full">
              Cần xác nhận
            </span>
          </div>
          <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
            <span className="font-bold text-slate-700">
              {kpiStats.totalOrdersMonth.toLocaleString('vi-VN')}
            </span>
            <span>đơn trong tháng</span>
            <span>(</span>
            <GrowthBadge rate={kpiStats.ordersGrowth} />
            <span>)</span>
          </div>
        </div>

        {/* Card 3: Số Sách Đã Bán Ra */}
        <div className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-xs hover:shadow-md transition-shadow relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-br from-emerald-500/10 to-transparent rounded-bl-full pointer-events-none" />
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Sách Đã Bán Ra
            </span>
            <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-600 group-hover:scale-110 transition-transform">
              <BookOpen className="w-5 h-5" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-black text-slate-900">
              {kpiStats.totalBooksSold.toLocaleString('vi-VN')}
            </span>
            <span className="text-xs font-semibold text-slate-400">cuốn sách</span>
          </div>
          <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-xs">
            <GrowthBadge rate={kpiStats.booksSoldGrowth} />
            <span className="text-slate-400 font-normal">
              tháng này: {kpiStats.currentMonthBooksSold.toLocaleString('vi-VN')} cuốn
            </span>
          </div>
        </div>

        {/* Card 4: Khách Hàng Mới */}
        <div className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-xs hover:shadow-md transition-shadow relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-br from-amber-500/10 to-transparent rounded-bl-full pointer-events-none" />
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Khách Hàng Mới
            </span>
            <div className="p-2.5 rounded-xl bg-amber-50 text-amber-600 group-hover:scale-110 transition-transform">
              <Users className="w-5 h-5" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-black text-slate-900">
              +{kpiStats.newCustomersMonth.toLocaleString('vi-VN')}
            </span>
            <span className="text-xs font-semibold text-slate-400">trong tháng</span>
          </div>
          <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-xs">
            <GrowthBadge rate={kpiStats.customersGrowth} />
            <span className="text-slate-400 font-normal">
              so với tháng trước (tổng {kpiStats.totalCustomers.toLocaleString('vi-VN')} KH)
            </span>
          </div>
        </div>
      </div>

      {/* ========================================================= */}
      {/* 2. KHU VỰC BIỂU ĐỒ (DOANH THU & TỶ TRỌNG THỂ LOẠI) */}
      {/* ========================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* BIỂU ĐỒ CỘT (8/12): XU HƯỚNG DOANH THU */}
        <div className="lg:col-span-8 p-5 sm:p-6 rounded-2xl bg-white border border-slate-200/90 shadow-xs flex flex-col justify-between">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
            <div>
              <h3 className="text-sm font-bold text-slate-800">
                Xu Hướng Doanh Thu Bán Sách
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Doanh thu thuần (không gồm phí ship, đã trừ voucher) từ các đơn đã thanh toán hoặc hoàn thành
              </p>
            </div>

            <div className="flex items-center rounded-xl bg-slate-100 p-1 text-xs font-bold self-start sm:self-auto">
              <button
                type="button"
                onClick={() => setChartView('7days')}
                className={`px-3 py-1 rounded-lg transition-colors cursor-pointer ${
                  chartView === '7days' ? 'bg-white text-sky-700 shadow-2xs' : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                7 Ngày Gần Nhất
              </button>
              <button
                type="button"
                onClick={() => setChartView('12months')}
                className={`px-3 py-1 rounded-lg transition-colors cursor-pointer ${
                  chartView === '12months' ? 'bg-white text-sky-700 shadow-2xs' : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                12 Tháng Trong Năm
              </button>
            </div>
          </div>

          {activeChartData.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-xs text-slate-400 border-b border-slate-100">
              {isLoading ? 'Đang tải biểu đồ doanh thu...' : 'Chưa có dữ liệu doanh thu trong khoảng thời gian này.'}
            </div>
          ) : (
            <div className="h-64 flex items-end justify-between gap-2 sm:gap-4 pt-4 pb-2 px-1 border-b border-slate-100">
              {activeChartData.map((item, idx) => {
                const heightPercent =
                  maxRevenueVal > 0 && item.revenue > 0
                    ? Math.max(8, Math.round((item.revenue / maxRevenueVal) * 100))
                    : 2;
                return (
                  <div key={idx} className="flex-1 flex flex-col items-center gap-2 group cursor-pointer relative min-w-0">
                    <div className="opacity-0 group-hover:opacity-100 transition-all pointer-events-none absolute -top-12 z-20 bg-slate-900 text-white text-[11px] font-bold py-1 px-2.5 rounded-lg shadow-xl whitespace-nowrap">
                      <p className="text-sky-300">{item.label}</p>
                      <p className="text-white">
                        {item.revenue.toLocaleString('vi-VN')} đ ({item.orders} đơn)
                      </p>
                    </div>

                    <div className="w-full bg-slate-100 rounded-t-xl overflow-hidden flex items-end h-44">
                      <div
                        style={{ height: `${heightPercent}%` }}
                        className={`w-full transition-all rounded-t-xl ${
                          item.revenue > 0
                            ? 'bg-gradient-to-t from-sky-600 via-sky-500 to-indigo-500 group-hover:from-sky-500 group-hover:to-indigo-400 shadow-xs'
                            : 'bg-slate-200'
                        }`}
                      />
                    </div>

                    <span className="text-[11px] font-bold text-slate-500 group-hover:text-sky-600 truncate max-w-full">
                      {item.date}
                    </span>
                  </div>
                );
              })}
            </div>
          )}

          <div className="mt-4 flex flex-wrap items-center justify-between text-xs text-slate-400 gap-2">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-sky-600" />
              <span>Doanh thu cao nhất: <strong>{maxRevenueVal.toLocaleString('vi-VN')} đ</strong></span>
            </span>
            <Link
              to="/admin/reports"
              className="text-sky-600 font-bold hover:underline inline-flex items-center gap-1"
            >
              <span>Xem báo cáo phân tích sâu</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* BIỂU ĐỒ TRÒN (4/12): TỶ TRỌNG THEO THỂ LOẠI */}
        <div className="lg:col-span-4 p-5 sm:p-6 rounded-2xl bg-white border border-slate-200/90 shadow-xs flex flex-col justify-between">
          <div>
            <div className="pb-3 border-b border-slate-100 mb-4">
              <h3 className="text-sm font-bold text-slate-800">
                Tỷ Trọng Doanh Thu Theo Thể Loại
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Cơ cấu phân bổ doanh số bán sách theo danh mục gốc
              </p>
            </div>

            {categoryShares.length === 0 ? (
              <div className="py-16 text-center text-xs text-slate-400">
                {isLoading ? 'Đang tính tỷ trọng theo thể loại...' : 'Chưa có dữ liệu bán sách theo thể loại.'}
              </div>
            ) : (
              <>
                <div className="relative flex items-center justify-center my-4">
                  <svg width="180" height="180" viewBox="0 0 160 160" className="transform -rotate-90">
                    {donutSegments.map((cat, i) => (
                      <circle
                        key={cat.slug || i}
                        cx="80"
                        cy="80"
                        r={radius}
                        fill="transparent"
                        stroke={cat.color}
                        strokeWidth="20"
                        strokeDasharray={cat.strokeDasharray}
                        strokeDashoffset={cat.strokeDashoffset}
                        className="transition-all duration-300 hover:opacity-80 cursor-pointer"
                        onMouseEnter={() => setHoveredCategory(cat)}
                        onMouseLeave={() => setHoveredCategory(null)}
                      />
                    ))}
                  </svg>

                  <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center">
                    {hoveredCategory ? (
                      <>
                        <span className="text-lg font-black text-slate-900 leading-none">
                          {hoveredCategory.percent}%
                        </span>
                        <span className="text-[10px] text-slate-500 font-bold mt-0.5 truncate max-w-[96px]">
                          {hoveredCategory.name}
                        </span>
                      </>
                    ) : (
                      <>
                        <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">
                          Tổng Cộng
                        </span>
                        <span className="text-base font-black text-slate-900">
                          100%
                        </span>
                      </>
                    )}
                  </div>
                </div>

                <div className="space-y-2.5 pt-2">
                  {categoryShares.map((cat, idx) => (
                    <div
                      key={cat.slug || idx}
                      onMouseEnter={() => setHoveredCategory(cat)}
                      onMouseLeave={() => setHoveredCategory(null)}
                      className={`flex items-center justify-between text-xs p-1.5 rounded-xl transition-colors cursor-pointer ${
                        hoveredCategory?.slug === cat.slug ? 'bg-slate-100 font-bold' : 'hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-3 h-3 rounded-full flex-shrink-0"
                          style={{ backgroundColor: cat.color }}
                        />
                        <span className="text-slate-700 truncate">{cat.name}</span>
                      </div>
                      <div className="text-right flex-shrink-0 ml-2 font-bold text-slate-900">
                        <span>{cat.percent}%</span>
                        <span className="text-[10px] text-slate-400 block font-normal">
                          {cat.revenue.toLocaleString('vi-VN')} đ
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 text-center">
            <Link
              to="/admin/categories"
              className="text-xs font-bold text-sky-600 hover:underline inline-flex items-center gap-1"
            >
              <span>Quản lý danh mục đa cấp</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>

      {/* ========================================================= */}
      {/* 3. KHU VỰC DANH SÁCH & CẢNH BÁO NHANH */}
      {/* ========================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* BẢNG ĐƠN HÀNG MỚI NHẤT CẦN XÁC NHẬN (7/12) */}
        <div className="lg:col-span-7 rounded-2xl bg-white border border-slate-200/90 shadow-xs overflow-hidden flex flex-col justify-between">
          <div>
            <div className="p-5 border-b border-slate-100 flex items-center justify-between flex-wrap gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-bold text-slate-800">
                    Đơn Hàng Mới Nhất Cần Xác Nhận
                  </h3>
                  <span className="bg-amber-100 text-amber-800 text-[10px] font-black px-2 py-0.5 rounded-full">
                    {ordersToConfirm.filter((o) => o.orderStatus === 'pending').length} đơn chờ
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-0.5">
                  Xác nhận đơn và tạo phiếu xuất kho đóng gói giao hàng
                </p>
              </div>

              <Link
                to="/admin/orders"
                className="text-xs font-bold text-sky-600 hover:text-sky-700 flex items-center gap-1"
              >
                <span>Xem tất cả</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50/70 text-slate-500 font-bold border-b border-slate-100 uppercase text-[10px]">
                  <tr>
                    <th className="py-3 px-4">Mã Đơn</th>
                    <th className="py-3 px-4">Người Mua</th>
                    <th className="py-3 px-4">Tổng Tiền</th>
                    <th className="py-3 px-4">Thanh Toán</th>
                    <th className="py-3 px-4 text-center">Trạng Thái</th>
                    <th className="py-3 px-4 text-right">Thao Tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {ordersToConfirm.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-10 px-4 text-center text-xs text-slate-400">
                        {isLoading ? 'Đang tải danh sách đơn hàng chờ duyệt...' : 'Không có đơn hàng nào đang chờ xác nhận.'}
                      </td>
                    </tr>
                  ) : (
                    ordersToConfirm.map((ord) => (
                      <tr key={ord.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3 px-4 font-mono font-bold text-sky-600">
                          {ord.orderCode}
                        </td>
                        <td className="py-3 px-4">
                          <p className="font-bold text-slate-800 truncate max-w-[120px]">{ord.customerName}</p>
                          <p className="text-[11px] text-slate-400">{ord.customerPhone}</p>
                        </td>
                        <td className="py-3 px-4 font-black text-rose-600">
                          {ord.totalAmount.toLocaleString('vi-VN')} đ
                        </td>
                        <td className="py-3 px-4">
                          <span className="uppercase text-[9px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 block w-max mb-0.5">
                            {ord.paymentMethod}
                          </span>
                          <span
                            className={`text-[10px] font-bold ${
                              ord.paymentStatus === 'paid' ? 'text-emerald-600' : 'text-amber-600'
                            }`}
                          >
                            {ord.paymentStatus === 'paid' ? 'Đã thu tiền' : 'Thu tiền COD'}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-center">
                          {ord.orderStatus === 'pending' ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-700 animate-pulse">
                              <Clock className="w-3 h-3" /> Chờ duyệt
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-100 text-sky-700">
                              <CheckCircle2 className="w-3 h-3" /> Đã duyệt
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleOpenQuickViewOrder(ord)}
                              className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-sky-600 hover:border-sky-300 transition-colors cursor-pointer"
                              title="Xem chi tiết các món trong đơn"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>

                            {ord.orderStatus === 'pending' ? (
                              <button
                                type="button"
                                onClick={() => handleQuickConfirmOrder(ord)}
                                className="px-2.5 py-1 rounded-lg bg-sky-600 hover:bg-sky-700 text-white font-bold text-[10px] transition-colors cursor-pointer"
                              >
                                Duyệt
                              </button>
                            ) : (
                              <span className="text-[10px] text-slate-400 font-semibold px-1">
                                Đã xử lý
                              </span>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* BẢNG CẢNH BÁO SÁCH SẮP HẾT HÀNG (stock_quantity <= 5) (5/12) */}
        <div className="lg:col-span-5 rounded-2xl bg-white border border-slate-200/90 shadow-xs overflow-hidden flex flex-col justify-between">
          <div>
            <div className="p-5 border-b border-slate-100 flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-rose-100 text-rose-600">
                  <AlertTriangle className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-800">
                    Cảnh Báo Tồn Kho (≤ 5 cuốn)
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Thủ kho cần nhập thêm hàng để tránh gián đoạn kinh doanh
                  </p>
                </div>
              </div>
            </div>

            {lowStockBooks.length === 0 ? (
              <div className="p-10 text-center text-xs text-slate-500">
                {isLoading ? (
                  'Đang kiểm tra tồn kho...'
                ) : (
                  <div className="space-y-1">
                    <p className="font-bold text-emerald-700">Tồn kho ổn định</p>
                    <p className="text-slate-400">
                      Hiện không có đầu sách đang bán nào có tồn kho ≤ 5 cuốn.
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {lowStockBooks.map((book) => (
                  <div
                    key={book.id}
                    className="p-3.5 sm:p-4 hover:bg-slate-50/70 transition-colors flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={book.thumbnail}
                        alt={book.title}
                        className="w-10 h-13 object-cover rounded-lg shadow-2xs flex-shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-800 truncate" title={book.title}>
                          {book.title}
                        </p>
                        <p className="text-[10px] text-slate-400 font-mono">
                          SKU: {book.sku} • {book.categoryName}
                        </p>
                        <p className="text-[11px] font-black text-rose-600 mt-0.5">
                          {(book.salePrice || 0).toLocaleString('vi-VN')} đ
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-1.5 flex-shrink-0">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                          book.stockQuantity === 0
                            ? 'bg-rose-100 text-rose-700 animate-bounce'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {book.stockQuantity === 0 ? 'Hết hàng' : `Còn ${book.stockQuantity} cuốn`}
                      </span>

                      <button
                        type="button"
                        onClick={() => handleRestock(book)}
                        className="px-2.5 py-1 rounded-lg border border-slate-200 hover:border-sky-500 hover:bg-sky-50 text-sky-700 font-bold text-[10px] transition-colors cursor-pointer"
                      >
                        + Nhập kho
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="p-3 bg-slate-50/50 border-t border-slate-100 flex items-center justify-between text-xs px-4">
            <Link
              to="/admin/inventory/receipts"
              className="font-bold text-sky-600 hover:underline inline-flex items-center gap-1"
            >
              <span>Quản lý nhập kho & sổ biến động</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
            <Link
              to="/admin/books"
              className="font-semibold text-slate-500 hover:text-slate-800 inline-flex items-center gap-1"
            >
              <span>Xem tất cả sách</span>
            </Link>
          </div>
        </div>
      </div>

      {/* ========================================================= */}
      {/* 4. MODAL XEM NHANH CHI TIẾT ĐƠN HÀNG (QUICK VIEW ORDER) */}
      {/* ========================================================= */}
      {selectedOrderForModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-slate-100 overflow-hidden font-sans">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-sky-600 text-white flex items-center justify-center">
                  <Package className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-900 font-mono">
                    Chi Tiết Đơn: {selectedOrderForModal.orderCode}
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Thời gian đặt: {formatDateTime(selectedOrderForModal.createdAt)}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedOrderForModal(null)}
                className="p-1.5 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-1.5 text-xs">
                <p className="font-bold text-slate-800">
                  Người nhận: {selectedOrderForModal.customerName} ({selectedOrderForModal.customerPhone})
                </p>
                <p className="text-slate-500">
                  Địa chỉ giao hàng: {selectedOrderForModal.shippingAddress}
                </p>
                <div className="flex items-center gap-2 pt-1 font-semibold text-slate-600">
                  <span>Phương thức: <strong className="uppercase">{selectedOrderForModal.paymentMethod}</strong></span>
                  <span>•</span>
                  <span className={selectedOrderForModal.paymentStatus === 'paid' ? 'text-emerald-600' : 'text-amber-600'}>
                    {selectedOrderForModal.paymentStatus === 'paid' ? 'Đã thanh toán qua cổng' : 'Thu tiền tận nơi (COD)'}
                  </span>
                </div>
              </div>

              <div>
                <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                  Danh Mục Sách Đặt Mua ({selectedOrderForModal.items.length} đầu sách)
                </h4>
                <div className="divide-y divide-slate-100 border border-slate-100 rounded-2xl overflow-hidden">
                  {selectedOrderForModal.items.map((item, i) => (
                    <div key={i} className="p-3 flex items-center justify-between gap-3 bg-white">
                      <div className="flex items-center gap-3">
                        <img
                          src={item.thumbnail}
                          alt={item.title}
                          className="w-10 h-13 object-cover rounded-lg shadow-2xs"
                        />
                        <div>
                          <p className="text-xs font-bold text-slate-800">{item.title}</p>
                          <p className="text-[10px] text-slate-400 font-mono">
                            SKU: {item.sku} • Đơn giá: {item.price.toLocaleString('vi-VN')} đ
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="text-xs font-semibold text-slate-500 block">x{item.quantity}</span>
                        <span className="text-xs font-black text-rose-600">{item.total.toLocaleString('vi-VN')} đ</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-2 space-y-1.5 text-xs text-slate-600 border-t border-slate-100">
                <div className="flex justify-between">
                  <span>Phí giao hàng:</span>
                  <span className="font-semibold text-slate-800">
                    {selectedOrderForModal.shippingFee.toLocaleString('vi-VN')} đ
                  </span>
                </div>
                {selectedOrderForModal.discountAmount > 0 && (
                  <div className="flex justify-between text-emerald-600 font-semibold">
                    <span>Mã voucher ({selectedOrderForModal.couponCode}):</span>
                    <span>-{selectedOrderForModal.discountAmount.toLocaleString('vi-VN')} đ</span>
                  </div>
                )}
                <div className="flex justify-between text-sm font-black text-slate-900 pt-2 border-t border-slate-100">
                  <span>Tổng tiền thanh toán:</span>
                  <span className="text-base text-rose-600">
                    {selectedOrderForModal.totalAmount.toLocaleString('vi-VN')} đ
                  </span>
                </div>
              </div>
            </div>

            <div className="px-6 py-3.5 border-t border-slate-100 bg-slate-50/70 flex items-center justify-between">
              <Link
                to={`/admin/orders/${selectedOrderForModal.orderCode}`}
                onClick={() => setSelectedOrderForModal(null)}
                className="text-xs font-bold text-sky-600 hover:underline"
              >
                Mở trang chi tiết đầy đủ &rarr;
              </Link>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedOrderForModal(null)}
                  className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  Đóng
                </button>

                {selectedOrderForModal.orderStatus === 'pending' && (
                  <button
                    type="button"
                    onClick={() => handleQuickConfirmOrder(selectedOrderForModal)}
                    className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer flex items-center gap-1.5"
                  >
                    <Check className="w-4 h-4" />
                    <span>Xác Nhận Đơn Hàng</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      <CreateGoodsReceiptModal
        isOpen={isReceiptModalOpen}
        onClose={() => setIsReceiptModalOpen(false)}
        onSuccess={() => {
          fetchDashboardData();
        }}
        initialBook={selectedBookForReceipt}
      />
    </div>
  );
}
