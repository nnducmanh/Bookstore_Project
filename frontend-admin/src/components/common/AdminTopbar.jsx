import { Menu, ExternalLink } from 'lucide-react';
import Breadcrumbs from './Breadcrumbs';
import GlobalSearch from './GlobalSearch';
import NotificationDropdown from './NotificationDropdown';
import AdminUserMenu from './AdminUserMenu';

export default function AdminTopbar({ setIsMobileOpen }) {
  return (
    <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur-md border-b border-slate-200/80 px-4 sm:px-6 flex items-center justify-between gap-4 font-sans">
      {/* CỘT TRÁI: MOBILE TOGGLE & BREADCRUMBS */}
      <div className="flex items-center gap-3 min-w-0">
        {/* Nút Hamburger menu trên Mobile */}
        <button
          type="button"
          onClick={() => setIsMobileOpen(true)}
          className="lg:hidden p-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
          title="Mở menu điều hướng"
        >
          <Menu className="w-5 h-5" />
        </button>

        {/* Breadcrumbs tự động */}
        <div className="hidden sm:block truncate">
          <Breadcrumbs />
        </div>
      </div>

      {/* CỘT GIỮA: TÌM KIẾM NHANH (Ctrl + K) */}
      <GlobalSearch />

      {/* CỘT PHẢI: ACTIONS (VIEW CLIENT, NOTIFICATIONS, ADMIN USER) */}
      <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0">
        {/* Nút xem Client Store ngoài thực tế */}
        <a
          href="http://localhost:3000"
          target="_blank"
          rel="noopener noreferrer"
          className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 text-slate-600 hover:text-sky-600 hover:border-sky-300 text-xs font-bold transition-colors shadow-2xs"
          title="Mở giao diện khách hàng (Client Store)"
        >
          <span>Xem Website</span>
          <ExternalLink className="w-3 h-3" />
        </a>

        {/* Chuông thông báo */}
        <NotificationDropdown />

        {/* Divider */}
        <div className="h-6 w-px bg-slate-200 mx-1 hidden sm:block" />

        {/* Admin User Profile & Dropdown Menu */}
        <AdminUserMenu />
      </div>
    </header>
  );
}
