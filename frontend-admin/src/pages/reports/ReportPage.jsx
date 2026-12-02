import { useState, useMemo, useEffect, useCallback } from 'react';
import {
  TrendingUp,
  DollarSign,
  ShoppingBag,
  Download,
  ArrowUpRight,
  ArrowDownRight,
  AlertTriangle,
  Award,
  Sparkles,
  CheckCircle2,
  RefreshCw
} from 'lucide-react';
import adminService from '../../services/adminService';

const PAYMENT_COLOR_MAP = {
  vnpay: '#0284c7',
  momo: '#ec4899',
  cod: '#f59e0b',
  manual_bank: '#10b981',
  zalopay: '#6366f1',
};

const PERIOD_LABELS = {
  '7days': '7 Ngày Gần Nhất',
  this_month: 'Tháng Này',
  this_quarter: 'Quý Này',
};

const INITIAL_REPORT = {
  period: 'this_month',
  label: PERIOD_LABELS.this_month,
  totalRevenue: 0,
  revenueGrowth: 0,
  estimatedProfit: 0,
  profitMargin: 0,
  completedOrders: 0,
  ordersGrowth: 0,
  avgOrderValue: 0,
  cancelledOrders: 0,
  totalOrdersInPeriod: 0,
  cancelRate: 0,
  onlinePaymentPercent: 0,
  chartData: [],
  paymentMethodShares: [],
  topSellingBooks: [],
  cancellationReasons: [],
};

function GrowthText({ value, suffix = '' }) {
  const num = Number(value ?? 0);
  if (num > 0) {
    return (
      <span className="inline-flex items-center gap-0.5 text-emerald-600 font-bold">
        <ArrowUpRight className="w-3.5 h-3.5" />
        +{num}%{suffix}
      </span>
    );
  }
  if (num < 0) {
    return (
      <span className="inline-flex items-center gap-0.5 text-rose-600 font-bold">
        <ArrowDownRight className="w-3.5 h-3.5" />
        {num}%{suffix}
      </span>
    );
  }
  return <span className="inline-flex items-center text-slate-400 font-bold">0%{suffix}</span>;
}

export default function ReportPage() {
  const [selectedPeriod, setSelectedPeriod] = useState('this_month'); // '7days' | 'this_month' | 'this_quarter'
  const [chartMetric, setChartMetric] = useState('revenue'); // 'revenue' | 'profit'
  const [toastMsg, setToastMsg] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [report, setReport] = useState(INITIAL_REPORT);

  const normalizeReportData = useCallback((data, period) => {
    if (!data) {
      return null;
    }

    const chartDataRaw = data.chart_data || data.chartData || [];
    const paymentRaw = data.payment_method_shares || data.paymentMethodShares || [];
    const topBooksRaw = data.top_selling_books || data.topSellingBooks || [];
    const cancelReasonsRaw = data.cancellation_reasons || data.cancellationReasons || [];

    return {
      period: data.period || period,
      label: data.label || PERIOD_LABELS[period] || 'Báo cáo',
      totalRevenue: Number(data.total_revenue ?? data.totalRevenue ?? 0),
      revenueGrowth: Number(data.revenue_growth ?? data.revenueGrowth ?? 0),
      estimatedProfit: Number(data.estimated_profit ?? data.estimatedProfit ?? 0),
      profitMargin: Number(data.profit_margin ?? data.profitMargin ?? 0),
      completedOrders: Number(data.completed_orders ?? data.completedOrders ?? 0),
      ordersGrowth: Number(data.orders_growth ?? data.ordersGrowth ?? 0),
      avgOrderValue: Number(data.avg_order_value ?? data.avgOrderValue ?? 0),
      cancelledOrders: Number(data.cancelled_orders ?? data.cancelledOrders ?? 0),
      totalOrdersInPeriod: Number(data.total_orders_in_period ?? data.totalOrdersInPeriod ?? 0),
      cancelRate: Number(data.cancel_rate ?? data.cancelRate ?? 0),
      onlinePaymentPercent: Number(data.online_payment_percent ?? data.onlinePaymentPercent ?? 0),
      chartData: Array.isArray(chartDataRaw)
        ? chartDataRaw.map((d) => ({
            label: d.label || '',
            revenue: Number(d.revenue ?? 0),
            profit: Number(d.profit ?? 0),
            orders: Number(d.order_count ?? d.orderCount ?? d.orders ?? 0),
          }))
        : [],
      paymentMethodShares: Array.isArray(paymentRaw)
        ? paymentRaw.map((m, idx) => ({
            code: m.code || `method-${idx}`,
            name: m.name || m.code || 'Khác',
            percent: Number(m.percent ?? 0),
            revenue: Number(m.revenue ?? 0),
            orderCount: Number(m.order_count ?? m.orderCount ?? 0),
            color: PAYMENT_COLOR_MAP[(m.code || '').toLowerCase()] || '#64748b',
          }))
        : [],
      topSellingBooks: Array.isArray(topBooksRaw)
        ? topBooksRaw.map((b, idx) => ({
            id: b.id || b.book_id || b.bookId || idx + 1,
            title: b.title || 'Sách',
            sku: b.sku || `SKU-${b.id || idx + 1}`,
            author: b.author_name || b.authorName || 'Nhiều tác giả',
            category: b.category_name || b.categoryName || 'Sách',
            soldCount: Number(b.sold_count ?? b.soldCount ?? 0),
            price: Number(b.sale_price ?? b.salePrice ?? b.price ?? 0),
            totalRevenue: Number(b.total_revenue ?? b.totalRevenue ?? 0),
            stock: Number(b.stock_quantity ?? b.stockQuantity ?? 0),
          }))
        : [],
      cancellationReasons: Array.isArray(cancelReasonsRaw)
        ? cancelReasonsRaw.map((c) => ({
            reason: c.reason || 'Không ghi rõ lý do',
            count: Number(c.count ?? 0),
            percent: Number(c.percent ?? 0),
          }))
        : [],
    };
  }, []);

  const refreshReport = useCallback(
    (periodToFetch) => {
      adminService
        .getReports(periodToFetch)
        .then((data) => {
          const normalized = normalizeReportData(data, periodToFetch);
          if (normalized) {
            setReport(normalized);
            setLoadError(null);
          } else {
            setLoadError('Không thể tải dữ liệu báo cáo từ máy chủ. Vui lòng thử lại.');
          }
        })
        .catch(() => {
          setLoadError('Không thể tải dữ liệu báo cáo từ máy chủ. Vui lòng thử lại.');
        })
        .finally(() => {
          setIsLoading(false);
        });
    },
    [normalizeReportData]
  );

  useEffect(() => {
    let cancelled = false;
    adminService
      .getReports(selectedPeriod)
      .then((data) => {
        if (cancelled) return;
        const normalized = normalizeReportData(data, selectedPeriod);
        if (normalized) {
          setReport(normalized);
          setLoadError(null);
        } else {
          setLoadError('Không thể tải dữ liệu báo cáo từ máy chủ. Vui lòng thử lại.');
        }
      })
      .catch(() => {
        if (!cancelled) {
          setLoadError('Không thể tải dữ liệu báo cáo từ máy chủ. Vui lòng thử lại.');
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
  }, [selectedPeriod, normalizeReportData]);

  const handleSelectPeriod = (period) => {
    if (period === selectedPeriod) return;
    setIsLoading(true);
    setLoadError(null);
    setSelectedPeriod(period);
  };

  const handleManualRefresh = () => {
    setIsLoading(true);
    setLoadError(null);
    refreshReport(selectedPeriod);
  };

  const maxVal = useMemo(() => {
    if (report.chartData.length === 0) return 0;
    return Math.max(
      ...report.chartData.map((d) => Number(chartMetric === 'revenue' ? d.revenue : d.profit) || 0)
    );
  }, [report.chartData, chartMetric]);

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3000);
  };

  const handleExportReport = () => {
    const headers = [
      'Hạng',
      'Tên Sách',
      'Mã SKU',
      'Tác Giả',
      'Thể Loại',
      'Giá Bán',
      'Đã Bán',
      'Tổng Doanh Số (VNĐ)',
      'Tồn Kho',
    ];
    const rows = report.topSellingBooks.map((b, i) => [
      i + 1,
      `"${b.title}"`,
      `"${b.sku}"`,
      `"${b.author}"`,
      `"${b.category}"`,
      b.price,
      b.soldCount,
      b.totalRevenue,
      b.stock,
    ]);

    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `bao_cao_doanh_thu_bookstore_${selectedPeriod}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast('Đã tải xuống bảng báo cáo doanh thu thành công!');
  };

  const radius = 60;
  const circumference = 2 * Math.PI * radius;
  const paymentDonutSegments = useMemo(() => {
    const totalPct =
      report.paymentMethodShares.reduce((sum, m) => sum + Number(m.percent || 0), 0) || 100;
    return report.paymentMethodShares.reduce(
      (acc, method) => {
        const strokeLength = (Number(method.percent || 0) / totalPct) * circumference;
        const segment = {
          ...method,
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
  }, [report.paymentMethodShares, circumference]);

  return (
    <div className="space-y-6 font-sans">
      {toastMsg && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white text-xs font-bold px-4 py-3 rounded-2xl shadow-2xl flex items-center gap-2 border border-slate-700 animate-in fade-in duration-200">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* ========================================================= */}
      {/* 1. HEADER & BỘ LỌC THỜI KỲ BÁO CÁO */}
      {/* ========================================================= */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
            Trung Tâm Báo Cáo & Phân Tích Doanh Thu
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Số liệu thực tế theo kỳ từ CSDL đơn hàng, giá vốn và phương thức thanh toán
          </p>
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto flex-wrap">
          <div className="flex items-center bg-slate-100 p-1 rounded-xl text-xs font-bold">
            <button
              type="button"
              onClick={() => handleSelectPeriod('7days')}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                selectedPeriod === '7days' ? 'bg-white text-sky-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              7 Ngày
            </button>
            <button
              type="button"
              onClick={() => handleSelectPeriod('this_month')}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                selectedPeriod === 'this_month' ? 'bg-white text-sky-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Tháng Này
            </button>
            <button
              type="button"
              onClick={() => handleSelectPeriod('this_quarter')}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                selectedPeriod === 'this_quarter' ? 'bg-white text-sky-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Quý Này
            </button>
          </div>

          <button
            type="button"
            onClick={handleManualRefresh}
            disabled={isLoading}
            className="p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 transition-colors cursor-pointer shadow-2xs disabled:opacity-60"
            title="Làm mới báo cáo"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>

          <button
            type="button"
            onClick={handleExportReport}
            disabled={report.topSellingBooks.length === 0}
            className="px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white font-bold text-xs shadow-sm shadow-sky-600/20 transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Xuất Báo Cáo (CSV)</span>
          </button>
        </div>
      </div>

      {loadError && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center justify-between gap-3">
          <span>{loadError}</span>
          <button
            type="button"
            onClick={handleManualRefresh}
            className="px-3 py-1 rounded-lg bg-rose-600 text-white font-bold hover:bg-rose-700 transition-colors cursor-pointer shrink-0"
          >
            Thử lại
          </button>
        </div>
      )}

      {/* ========================================================= */}
      {/* 2. HÀNG THẺ KPI TÀI CHÍNH (4 CARDS) */}
      {/* ========================================================= */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        <div className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-2xs hover:shadow-md transition-all">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Doanh Thu Thuần
            </span>
            <div className="p-2.5 rounded-xl bg-sky-50 text-sky-600">
              <DollarSign className="w-5 h-5" />
            </div>
          </div>
          <p className="text-2xl font-black text-slate-900">
            {report.totalRevenue.toLocaleString('vi-VN')} đ
          </p>
          <div className="mt-2.5 flex items-center gap-1.5 text-xs">
            <GrowthText value={report.revenueGrowth} />
            <span className="text-slate-400 font-normal">không gồm ship, đã trừ voucher</span>
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-2xs hover:shadow-md transition-all">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Lợi Nhuận Gộp Ước Tính
            </span>
            <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-600">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          <p className={`text-2xl font-black ${report.estimatedProfit < 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
            {report.estimatedProfit.toLocaleString('vi-VN')} đ
          </p>
          <div className="mt-2.5 flex items-center gap-1.5 text-xs text-slate-500">
            <span className={`font-bold ${report.profitMargin < 0 ? 'text-rose-600' : 'text-emerald-700'}`}>
              Tỷ suất: {report.profitMargin}%
            </span>
            <span className="text-slate-400 font-normal">(Doanh thu thuần - Giá vốn)</span>
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-2xs hover:shadow-md transition-all">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Đơn Hợp Lệ
            </span>
            <div className="p-2.5 rounded-xl bg-indigo-50 text-indigo-600">
              <ShoppingBag className="w-5 h-5" />
            </div>
          </div>
          <p className="text-2xl font-black text-slate-900">
            {report.completedOrders.toLocaleString('vi-VN')}
          </p>
          <div className="mt-2.5 flex items-center gap-1.5 text-xs">
            <GrowthText value={report.ordersGrowth} />
            <span className="text-slate-400 font-normal">đơn đã thanh toán / hoàn thành</span>
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-2xs hover:shadow-md transition-all">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Giá Trị TB / Đơn (AOV)
            </span>
            <div className="p-2.5 rounded-xl bg-amber-50 text-amber-600">
              <Sparkles className="w-5 h-5" />
            </div>
          </div>
          <p className="text-2xl font-black text-slate-900">
            {report.avgOrderValue.toLocaleString('vi-VN')} đ
          </p>
          <div className="mt-2.5 flex items-center gap-1.5 text-xs text-slate-400">
            <span>Tỷ lệ hủy đơn:</span>
            <strong className={report.cancelRate > 15 ? 'text-rose-600 font-bold' : 'text-emerald-600 font-bold'}>
              {report.cancelRate}%
            </strong>
          </div>
        </div>
      </div>

      {/* ========================================================= */}
      {/* 3. BIỂU ĐỒ DOANH THU & TỶ TRỌNG CỔNG THANH TOÁN */}
      {/* ========================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 p-6 rounded-2xl bg-white border border-slate-200/90 shadow-2xs flex flex-col justify-between">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
            <div>
              <h3 className="text-sm font-bold text-slate-800">
                Xu Hướng {chartMetric === 'revenue' ? 'Doanh Thu' : 'Lợi Nhuận Gộp'} ({report.label})
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Thống kê thực tế từ các đơn hàng đã thanh toán hoặc đã hoàn thành
              </p>
            </div>

            <div className="flex items-center rounded-xl bg-slate-100 p-1 text-xs font-bold">
              <button
                type="button"
                onClick={() => setChartMetric('revenue')}
                className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
                  chartMetric === 'revenue' ? 'bg-white text-sky-700 shadow-2xs' : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                Doanh Thu
              </button>
              <button
                type="button"
                onClick={() => setChartMetric('profit')}
                className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
                  chartMetric === 'profit' ? 'bg-white text-emerald-700 shadow-2xs' : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                Lợi Nhuận Gộp
              </button>
            </div>
          </div>

          {report.chartData.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-xs text-slate-400 border-b border-slate-100">
              {isLoading ? 'Đang tải biểu đồ báo cáo...' : 'Chưa có dữ liệu doanh thu trong kỳ này.'}
            </div>
          ) : (
            <div className="h-64 flex items-end justify-between gap-3 pt-6 pb-2 px-2 border-b border-slate-100">
              {report.chartData.map((item, idx) => {
                const currentVal = chartMetric === 'revenue' ? item.revenue : item.profit;
                const heightPercent =
                  maxVal > 0 && currentVal > 0
                    ? Math.max(8, Math.round((currentVal / maxVal) * 100))
                    : 2;

                return (
                  <div key={idx} className="flex-1 flex flex-col items-center gap-2 group cursor-pointer relative min-w-0">
                    <div className="opacity-0 group-hover:opacity-100 transition-all pointer-events-none absolute -top-12 z-20 bg-slate-900 text-white text-[11px] font-bold py-1 px-2.5 rounded-lg shadow-xl whitespace-nowrap">
                      <p className="text-sky-300">{item.label}</p>
                      <p className="text-white">
                        {currentVal.toLocaleString('vi-VN')} đ ({item.orders} đơn)
                      </p>
                    </div>

                    <div className="w-full bg-slate-100 rounded-t-xl overflow-hidden flex items-end h-44">
                      <div
                        style={{ height: `${heightPercent}%` }}
                        className={`w-full transition-all rounded-t-xl ${
                          currentVal <= 0
                            ? 'bg-slate-200'
                            : chartMetric === 'revenue'
                              ? 'bg-gradient-to-t from-sky-600 via-sky-500 to-indigo-500 group-hover:from-sky-500 group-hover:to-indigo-400'
                              : 'bg-gradient-to-t from-emerald-600 via-emerald-500 to-teal-400 group-hover:from-emerald-500 group-hover:to-teal-300'
                        }`}
                      />
                    </div>

                    <span className="text-[11px] font-bold text-slate-500 group-hover:text-sky-600 truncate max-w-full">
                      {item.label}
                    </span>
                  </div>
                );
              })}
            </div>
          )}

          <div className="mt-4 flex items-center justify-between text-xs text-slate-400">
            <span>Kỳ báo cáo: {report.label}</span>
            <span className="font-bold text-slate-600">
              Mức cao nhất: {maxVal.toLocaleString('vi-VN')} đ
            </span>
          </div>
        </div>

        {/* Biểu đồ tròn Cổng thanh toán (4/12) */}
        <div className="lg:col-span-4 p-6 rounded-2xl bg-white border border-slate-200/90 shadow-2xs flex flex-col justify-between">
          <div>
            <div className="pb-3 border-b border-slate-100 mb-4">
              <h3 className="text-sm font-bold text-slate-800">
                Cơ Cấu Phương Thức Thanh Toán
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Tỷ trọng dòng tiền theo phương thức thanh toán trong kỳ
              </p>
            </div>

            {paymentDonutSegments.length === 0 ? (
              <div className="py-16 text-center text-xs text-slate-400">
                {isLoading ? 'Đang tải dữ liệu thanh toán...' : 'Chưa có giao dịch hợp lệ trong kỳ này.'}
              </div>
            ) : (
              <>
                <div className="relative flex items-center justify-center my-4">
                  <svg width="180" height="180" viewBox="0 0 160 160" className="transform -rotate-90">
                    {paymentDonutSegments.map((method, i) => (
                      <circle
                        key={method.code || i}
                        cx="80"
                        cy="80"
                        r={radius}
                        fill="transparent"
                        stroke={method.color}
                        strokeWidth="20"
                        strokeDasharray={method.strokeDasharray}
                        strokeDashoffset={method.strokeDashoffset}
                        className="transition-all hover:opacity-80 cursor-pointer"
                      />
                    ))}
                  </svg>

                  <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center">
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Online</span>
                    <span className="text-lg font-black text-sky-600">{report.onlinePaymentPercent}%</span>
                  </div>
                </div>

                <div className="space-y-2.5 pt-2">
                  {report.paymentMethodShares.map((item, idx) => (
                    <div key={item.code || idx} className="flex items-center justify-between text-xs p-1.5 rounded-xl hover:bg-slate-50">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: item.color }} />
                        <span className="text-slate-700 font-medium truncate">{item.name}</span>
                      </div>
                      <div className="text-right font-bold text-slate-900 ml-2 shrink-0">
                        <span>{item.percent}%</span>
                        <span className="text-[10px] text-slate-400 block font-normal">
                          {item.revenue.toLocaleString('vi-VN')} đ
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 text-center">
            <span className="text-xs text-slate-400">
              {report.paymentMethodShares.length > 0
                ? `Thanh toán không tiền mặt (Online) chiếm ${report.onlinePaymentPercent}% tổng doanh thu`
                : 'Dữ liệu cập nhật trực tiếp từ các đơn hàng hợp lệ'}
            </span>
          </div>
        </div>
      </div>

      {/* ========================================================= */}
      {/* 4. TOP 10 SÁCH BÁN CHẠY NHẤT (BEST SELLERS) */}
      {/* ========================================================= */}
      <div className="rounded-2xl bg-white border border-slate-200/90 shadow-2xs overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-amber-100 text-amber-700">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-800">
                Top Sách Bán Chạy Nhất (Best Sellers)
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Thống kê số lượng bán thực tế và doanh số cộng dồn từ chi tiết đơn hàng hợp lệ
              </p>
            </div>
          </div>

          <span className="text-xs font-bold text-slate-400">
            Xếp hạng theo tổng sản lượng đã bán
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50/70 text-slate-500 font-bold border-b border-slate-100 uppercase tracking-wider text-[10px]">
              <tr>
                <th className="py-3 px-4 w-12 text-center">Hạng</th>
                <th className="py-3 px-4 min-w-[240px]">Tựa Sách & SKU</th>
                <th className="py-3 px-4">Tác Giả</th>
                <th className="py-3 px-4">Thể Loại</th>
                <th className="py-3 px-4 text-center">Số Lượng Đã Bán</th>
                <th className="py-3 px-4">Tổng Doanh Số</th>
                <th className="py-3 px-4 text-center">Tồn Kho Hiện Tại</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {report.topSellingBooks.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 px-4 text-center text-xs text-slate-400">
                    {isLoading ? 'Đang tải bảng xếp hạng sách bán chạy...' : 'Chưa có dữ liệu sách bán ra.'}
                  </td>
                </tr>
              ) : (
                report.topSellingBooks.map((b, idx) => (
                  <tr key={b.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3.5 px-4 text-center font-black">
                      {idx === 0 ? (
                        <span className="w-6 h-6 rounded-full bg-amber-400 text-white flex items-center justify-center mx-auto text-xs shadow-xs">
                          1
                        </span>
                      ) : idx === 1 ? (
                        <span className="w-6 h-6 rounded-full bg-slate-300 text-slate-700 flex items-center justify-center mx-auto text-xs">
                          2
                        </span>
                      ) : idx === 2 ? (
                        <span className="w-6 h-6 rounded-full bg-amber-700 text-white flex items-center justify-center mx-auto text-xs">
                          3
                        </span>
                      ) : (
                        <span className="text-slate-400 font-mono">{idx + 1}</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 font-bold text-slate-900">
                      <p>{b.title}</p>
                      <p className="text-[10px] text-slate-400 font-mono font-normal">SKU: {b.sku}</p>
                    </td>
                    <td className="py-3.5 px-4 font-medium text-slate-600">{b.author}</td>
                    <td className="py-3.5 px-4">
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[10px] font-bold">
                        {b.category}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-center font-black text-sky-700 text-sm">
                      {b.soldCount.toLocaleString('vi-VN')} cuốn
                    </td>
                    <td className="py-3.5 px-4 font-black text-rose-600">
                      {b.totalRevenue.toLocaleString('vi-VN')} đ
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      {b.stock === 0 ? (
                        <span className="text-[10px] font-black text-rose-700 bg-rose-100 px-2 py-0.5 rounded-full">
                          Hết hàng
                        </span>
                      ) : b.stock <= 5 ? (
                        <span className="text-[10px] font-black text-amber-800 bg-amber-100 px-2 py-0.5 rounded-full">
                          Còn {b.stock} cuốn
                        </span>
                      ) : (
                        <span className="text-[10px] font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-full">
                          {b.stock} cuốn
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ========================================================= */}
      {/* 5. PHÂN TÍCH LÝ DO HỦY ĐƠN HÀNG (CANCELLED_REASON) */}
      {/* ========================================================= */}
      <div className="p-6 rounded-2xl bg-white border border-slate-200/90 shadow-2xs">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4 flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-xl bg-rose-100 text-rose-600">
              <AlertTriangle className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-800">
                Phân Tích Đơn Hàng Bị Hủy & Thất Thoát (cancelled_reason)
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Tổng hợp nguyên nhân hủy đơn thực tế trong kỳ báo cáo ({report.label})
              </p>
            </div>
          </div>

          <span className="text-xs font-bold text-rose-600 bg-rose-50 px-3 py-1 rounded-full">
            Tỷ lệ hủy: {report.cancelRate}% ({report.cancelledOrders} đơn)
          </span>
        </div>

        {report.cancellationReasons.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-400">
            {isLoading ? 'Đang tổng hợp lý do hủy đơn...' : 'Không có đơn hàng bị hủy trong kỳ báo cáo này.'}
          </div>
        ) : (
          <div className="space-y-3.5">
            {report.cancellationReasons.map((item, idx) => (
              <div key={idx} className="space-y-1.5">
                <div className="flex justify-between text-xs gap-3">
                  <span className="font-bold text-slate-700">{item.reason}</span>
                  <span className="text-slate-500 font-mono font-bold shrink-0">
                    {item.count} đơn ({item.percent}%)
                  </span>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
                  <div
                    style={{ width: `${item.percent}%` }}
                    className={`h-full rounded-full ${
                      idx === 0 ? 'bg-amber-500' : idx === 1 ? 'bg-rose-500' : 'bg-slate-400'
                    }`}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
