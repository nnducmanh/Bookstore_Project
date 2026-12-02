import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Ticket,
  Sparkles,
  Clock,
  Copy,
  Check,
  Truck,
  Gift,
  ArrowRight,
  Search,
  ShieldCheck,
  AlertCircle
} from 'lucide-react';
import couponService from '../../services/couponService';
import { useCart } from '../../context/CartContext';

export default function PromotionsPage() {
  const navigate = useNavigate();
  const { applyCoupon } = useCart();
  const [coupons, setCoupons] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('all'); // all | discount | shipping
  const [copiedCode, setCopiedCode] = useState('');
  const [searchCode, setSearchCode] = useState('');
  const [savedCodes, setSavedCodes] = useState({});

  useEffect(() => {
    const fetchCoupons = async () => {
      try {
        setIsLoading(true);
        const data = await couponService.getActiveCoupons();
        setCoupons(data);
      } catch (err) {
        console.warn('[PromotionsPage] Lỗi lấy voucher:', err.message);
      } finally {
        setIsLoading(false);
      }
    };
    fetchCoupons();
  }, []);

  const filteredCoupons = coupons.filter((cp) => {
    if (activeTab !== 'all' && cp.category !== activeTab) return false;
    if (searchCode.trim()) {
      const q = searchCode.toLowerCase().trim();
      return (
        cp.code?.toLowerCase().includes(q) ||
        cp.title?.toLowerCase().includes(q) ||
        cp.description?.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handleCopyCode = (code) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(''), 2000);
  };

  const handleSaveToWallet = (code) => {
    setSavedCodes((prev) => ({ ...prev, [code]: true }));
    alert(`Đã lưu mã ${code} vào ví voucher cá nhân của bạn!`);
  };

  const handleUseNow = (code) => {
    applyCoupon(code);
    navigate('/cart');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 font-sans space-y-8">
      {/* 1. BREADCRUMBS */}
      <nav className="flex items-center gap-2 text-xs text-slate-500">
        <Link to="/" className="hover:text-sky-600 transition-colors">
          Trang chủ
        </Link>
        <span>/</span>
        <span className="text-slate-800 font-semibold">Kho Voucher & Khuyến Mãi</span>
      </nav>

      {/* 2. HERO BANNER KHUYẾN MÃI */}
      <div className="bg-gradient-to-r from-indigo-900 via-sky-800 to-indigo-950 text-white rounded-3xl p-6 sm:p-10 shadow-lg relative overflow-hidden">

        <div className="relative z-10 max-w-2xl space-y-3">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/20 text-amber-300 text-xs font-bold border border-amber-300/30">
            <Sparkles className="w-3.5 h-3.5" /> Đại Tiệc Mọt Sách Tháng 10
          </span>
          <h1 className="text-2xl sm:text-4xl font-black tracking-tight leading-tight">
            Kho Voucher BookStore - Thu Thập & Giảm Đến 50K
          </h1>
          <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
            Hàng ngàn mã giảm giá tiền mặt, voucher giảm 10% - 15% và mã Freeship toàn quốc được làm mới mỗi ngày. Nhận ngay để tiết kiệm tối đa khi mua sách!
          </p>

          <div className="pt-2 flex flex-wrap items-center gap-3 text-xs">
            <span className="flex items-center gap-1.5 text-slate-200">
              <ShieldCheck className="w-4 h-4 text-emerald-400" /> Áp dụng đồng thời với Flash Sale
            </span>
            <span className="flex items-center gap-1.5 text-slate-200">
              <Truck className="w-4 h-4 text-amber-300" /> Miễn phí giao hàng từ 250K
            </span>
          </div>
        </div>
      </div>

      {/* 3. TÌM KIẾM MÃ & TABS LỌC */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Tabs */}
        <div className="flex items-center gap-2 text-xs overflow-x-auto pb-1 md:pb-0 scrollbar-none">
          <button
            type="button"
            onClick={() => setActiveTab('all')}
            className={`px-4 py-2 rounded-xl font-bold transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'all'
                ? 'bg-slate-900 text-white shadow-sm'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Tất Cả Mã ({coupons.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('discount')}
            className={`px-4 py-2 rounded-xl font-bold transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
              activeTab === 'discount'
                ? 'bg-slate-900 text-white shadow-sm'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            <Ticket className="w-3.5 h-3.5" /> Giảm Giá Sách
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('shipping')}
            className={`px-4 py-2 rounded-xl font-bold transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
              activeTab === 'shipping'
                ? 'bg-slate-900 text-white shadow-sm'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            <Truck className="w-3.5 h-3.5" /> Miễn Phí Vận Chuyển
          </button>
        </div>

        {/* Ô tìm kiếm nhanh voucher */}
        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchCode}
            onChange={(e) => setSearchCode(e.target.value)}
            placeholder="Tìm theo tên voucher, mã code..."
            className="w-full pl-9 pr-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:border-sky-500 outline-none"
          />
        </div>
      </div>

      {/* 4. LƯỚI DANH SÁCH VOUCHER */}
      {filteredCoupons.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredCoupons.map((cp) => {
            const isSaved = !!savedCodes[cp.code];
            const usedPercent = cp.usageLimit
              ? Math.min(100, Math.round(((cp.usedCount || 0) / cp.usageLimit) * 100))
              : 0;

            return (
              <div
                key={cp.id}
                className="bg-white rounded-3xl border border-slate-200/80 shadow-sm hover:shadow-md hover:border-sky-300 transition-all p-5 flex flex-col justify-between relative group overflow-hidden"
              >
                {/* Dải màu góc */}
                <div
                  className={`absolute top-0 right-0 w-24 h-24 rounded-bl-full opacity-10 pointer-events-none ${
                    cp.category === 'shipping' ? 'bg-emerald-500' : 'bg-sky-500'
                  }`}
                ></div>

                <div className="space-y-3">
                  {/* Tag danh mục & Mã */}
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-[10px] font-extrabold uppercase px-2.5 py-1 rounded-full ${
                        cp.category === 'shipping'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-sky-50 text-sky-700 border border-sky-200'
                      }`}
                    >
                      {cp.category === 'shipping' ? 'Freeship' : 'Mã Giảm Giá'}
                    </span>

                    <span className="text-[11px] text-slate-400 flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" /> HSD: {cp.endDate}
                    </span>
                  </div>

                  {/* Chi tiết Voucher */}
                  <div>
                    <h3 className="text-base font-black text-slate-900 group-hover:text-sky-600 transition-colors">
                      {cp.title}
                    </h3>
                    <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                      {cp.description}
                    </p>
                  </div>

                  {/* Khung Mã Code với nút Copy */}
                  <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-dashed border-slate-300 font-mono text-xs">
                    <div>
                      <span className="text-[10px] text-slate-400 block font-sans">Mã ưu đãi:</span>
                      <strong className="text-sm font-black text-slate-900 tracking-wider">
                        {cp.code}
                      </strong>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleCopyCode(cp.code)}
                      className="px-3 py-1.5 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg text-slate-700 font-bold text-xs flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      {copiedCode === cp.code ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                          <span className="text-emerald-700">Đã chép</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Sao chép</span>
                        </>
                      )}
                    </button>
                  </div>

                  {/* Thanh tiến độ số lượng đã dùng */}
                  <div className="space-y-1 pt-1 text-[11px]">
                    <div className="flex justify-between text-slate-500">
                      <span>Đã dùng: {usedPercent}%</span>
                      <span className="text-amber-600 font-semibold">
                        {usedPercent >= 80 ? 'Sắp hết lượt' : 'Đang có hiệu lực'}
                      </span>
                    </div>
                    <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-sky-500 to-indigo-600 rounded-full"
                        style={{ width: `${usedPercent}%` }}
                      ></div>
                    </div>
                  </div>
                </div>

                {/* Các nút hành động */}
                <div className="pt-4 mt-4 border-t border-slate-100 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleSaveToWallet(cp.code)}
                    disabled={isSaved}
                    className={`flex-1 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer border ${
                      isSaved
                        ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed'
                        : 'border-slate-300 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {isSaved ? 'Đã trong ví' : 'Lưu vào ví'}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleUseNow(cp.code)}
                    className="flex-1 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-black shadow-xs transition-transform hover:scale-[1.02] cursor-pointer flex items-center justify-center gap-1"
                  >
                    <span>Dùng ngay</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-slate-200/80 p-12 text-center space-y-3">
          <Ticket className="w-12 h-12 text-slate-300 mx-auto" />
          <h3 className="text-sm font-bold text-slate-700">
            Không tìm thấy voucher phù hợp với từ khóa
          </h3>
          <p className="text-xs text-slate-400">
            Hãy thử tìm bằng từ khóa khác hoặc xóa bộ lọc để xem toàn bộ kho mã.
          </p>
          <button
            type="button"
            onClick={() => {
              setActiveTab('all');
              setSearchCode('');
            }}
            className="px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold rounded-xl cursor-pointer"
          >
            Xem tất cả voucher
          </button>
        </div>
      )}

      {/* 5. CẨM NANG SỬ DỤNG VOUCHER */}
      <div className="p-6 rounded-3xl bg-slate-100/70 border border-slate-200 text-xs space-y-3 text-slate-600">
        <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
          <Gift className="w-4 h-4 text-sky-600" />
          Quy Định & Hướng Dẫn Sử Dụng Voucher BookStore
        </h3>
        <ul className="list-disc pl-5 space-y-1 text-slate-600 leading-relaxed">
          <li>Mỗi đơn hàng được áp dụng 01 mã giảm giá và 01 mã miễn phí vận chuyển đồng thời.</li>
          <li>Voucher không được quy đổi thành tiền mặt và không được chuyển nhượng giữa các tài khoản khác nhau.</li>
          <li>Khi đơn hàng bị hủy bởi người mua hoặc hệ thống, lượt sử dụng voucher sẽ được tự động hoàn trả trong vòng 30 phút.</li>
        </ul>
      </div>
    </div>
  );
}
