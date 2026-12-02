import React from 'react';
import { NavLink, Link } from 'react-router-dom';
import {
  BookOpen,
  Truck,
  RotateCcw,
  ShieldCheck,
  Search,
  PhoneCall,
  Mail,
  HelpCircle,
  FileText,
  ChevronRight
} from 'lucide-react';

export const STATIC_NAV_ITEMS = [
  {
    path: '/about',
    label: 'Giới thiệu BookStore',
    icon: BookOpen,
    desc: 'Câu chuyện thương hiệu & sứ mệnh',
  },
  {
    path: '/policy/shipping',
    label: 'Chính sách giao hàng',
    icon: Truck,
    desc: 'Thời gian, biểu phí & đồng kiểm',
  },
  {
    path: '/policy/return',
    label: 'Chính sách đổi trả - hoàn tiền',
    icon: RotateCcw,
    desc: 'Bảo hành 7 ngày & đổi trả 100%',
  },
  {
    path: '/policy/privacy',
    label: 'Chính sách bảo mật',
    icon: ShieldCheck,
    desc: 'Bảo mật thông tin khách hàng',
  },
  {
    path: '/help/order-tracking',
    label: 'Hướng dẫn tra cứu đơn hàng',
    icon: Search,
    desc: 'Quy trình kiểm tra tiến độ đơn hàng',
  },
];

export default function StaticPageLayout({ title, description, children }) {
  return (
    <div className="bg-slate-50 min-h-screen py-8 font-sans">
      <div className="max-w-7xl mx-auto px-4 space-y-6">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-2 text-xs text-slate-500">
          <Link to="/" className="hover:text-sky-600 transition-colors">
            Trang chủ
          </Link>
          <span>/</span>
          <span className="text-slate-400">Hỗ trợ khách hàng</span>
          <span>/</span>
          <span className="text-slate-800 font-semibold">{title}</span>
        </nav>

        {/* Top Header Banner */}
        <div className="bg-gradient-to-r from-slate-900 via-sky-950 to-indigo-950 text-white rounded-3xl p-6 sm:p-10 shadow-lg shadow-sky-950/20 relative overflow-hidden">
          
          <div className="relative z-10 max-w-2xl space-y-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-500/20 text-sky-300 text-xs font-bold border border-sky-400/30">
              <HelpCircle className="w-3.5 h-3.5" /> Trung Tâm Trợ Giúp BookStore
            </span>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
              {title}
            </h1>
            {description && (
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                {description}
              </p>
            )}
          </div>
        </div>

        {/* Bố cục 2 cột: Sidebar trái (Menu trợ giúp) + Nội dung phải */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* ================= SIDEBAR TRÁI (4/12) ================= */}
          <aside className="lg:col-span-4 space-y-6 lg:sticky lg:top-24">
            {/* Menu chuyển trang trợ giúp */}
            <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-4 space-y-1">
              <h2 className="text-xs font-extrabold text-slate-400 uppercase tracking-wider px-3 py-2 flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-sky-600" />
                Hỗ Trợ Khách Hàng
              </h2>

              <div className="space-y-1">
                {STATIC_NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      className={({ isActive }) =>
                        `flex items-center justify-between p-3 rounded-2xl text-xs transition-all ${
                          isActive
                            ? 'bg-sky-600 text-white font-bold shadow-md shadow-sky-600/20'
                            : 'text-slate-600 hover:bg-slate-50 hover:text-sky-600 font-medium'
                        }`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          <div className="flex items-center gap-3">
                            <div
                              className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                                isActive ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              <Icon className="w-4 h-4" />
                            </div>
                            <div>
                              <span className="block font-bold">{item.label}</span>
                              <span
                                className={`text-[10px] block ${
                                  isActive ? 'text-sky-100' : 'text-slate-400'
                                }`}
                              >
                                {item.desc}
                              </span>
                            </div>
                          </div>
                          <ChevronRight
                            className={`w-4 h-4 transition-transform ${
                              isActive ? 'translate-x-0.5' : 'text-slate-300'
                            }`}
                          />
                        </>
                      )}
                    </NavLink>
                  );
                })}
              </div>
            </div>

            {/* Khung liên hệ hỗ trợ nhanh */}
            <div className="bg-gradient-to-br from-sky-50 to-indigo-50/60 rounded-3xl border border-sky-100 p-6 space-y-4">
              <h3 className="text-sm font-bold text-slate-800">Cần Hỗ Trợ Trực Tiếp?</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Đội ngũ chăm sóc khách hàng của BookStore luôn sẵn sàng giải đáp mọi thắc mắc của bạn từ 8:00 - 21:00 hàng ngày.
              </p>

              <div className="space-y-2 text-xs">
                <a
                  href="tel:19006868"
                  className="flex items-center gap-2.5 p-3 rounded-2xl bg-white border border-sky-200/80 text-sky-800 font-bold hover:shadow-sm transition-all"
                >
                  <PhoneCall className="w-4 h-4 text-sky-600 flex-shrink-0" />
                  <span>Hotline: 1900 6868</span>
                </a>
                <a
                  href="mailto:support@bookstore.vn"
                  className="flex items-center gap-2.5 p-3 rounded-2xl bg-white border border-sky-200/80 text-slate-700 font-semibold hover:shadow-sm transition-all"
                >
                  <Mail className="w-4 h-4 text-sky-600 flex-shrink-0" />
                  <span>support@bookstore.vn</span>
                </a>
              </div>
            </div>
          </aside>

          {/* ================= NỘI DUNG CHÍNH (8/12) ================= */}
          <main className="lg:col-span-8 bg-white rounded-3xl border border-slate-200/80 shadow-sm p-6 sm:p-10 space-y-8">
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}
