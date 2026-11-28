import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Clock,
  CornerDownLeft,
  LayoutGrid,
  Loader2,
  Search,
  SearchX,
  ShoppingBag,
  User,
  X,
} from 'lucide-react';
import { useAdminAuth } from '../../context/AdminAuthContext';
import globalSearch, { normalizeText } from '../../services/globalSearchService';

const DEBOUNCE_MS = 350;
const MIN_QUERY = 2;
const RECENT_KEY = 'admin_recent_searches';
const RECENT_LIMIT = 5;

const PAGES = [
  { name: 'Dashboard', path: '/admin/dashboard', words: 'tong quan' },
  { name: 'Tất Cả Sách', path: '/admin/books', words: 'quan ly sach' },
  { name: 'Danh Mục Đa Cấp', path: '/admin/categories', words: 'the loai' },
  { name: 'Tác Giả', path: '/admin/authors' },
  { name: 'Nhà Xuất Bản', path: '/admin/publishers' },
  { name: 'Quản Lý Kho Hàng', path: '/admin/inventory', words: 'ton kho nhap hang' },
  { name: 'Đơn Hàng', path: '/admin/orders', words: 'quan ly ban hang' },
  { name: 'Đánh Giá & Nhận Xét', path: '/admin/reviews' },
  { name: 'Hỗ Trợ Trực Tuyến', path: '/admin/support', words: 'chat' },
  { name: 'Liên Hệ Khách Hàng', path: '/admin/contacts', words: 'gop y' },
  { name: 'Thông Báo', path: '/admin/notifications' },
  { name: 'Giao Dịch', path: '/admin/transactions', words: 'thanh toan', adminOnly: true },
  { name: 'Mã Giảm Giá', path: '/admin/coupons', words: 'coupon voucher khuyen mai', adminOnly: true },
  { name: 'Người Dùng & Phân Quyền', path: '/admin/users', words: 'khach hang tai khoan', adminOnly: true },
  { name: 'Báo Cáo Thống Kê', path: '/admin/reports', words: 'doanh thu', adminOnly: true },
  { name: 'Bảo Mật & Quản Lý IP', path: '/admin/security/ip-management', adminOnly: true },
  { name: 'Nhật Ký Hoạt Động', path: '/admin/security/tracking-logs', adminOnly: true },
  { name: 'Ma Trận Gợi Ý & Sở Thích', path: '/admin/recommendations', adminOnly: true },
  { name: 'Cài Đặt Hệ Thống', path: '/admin/settings', adminOnly: true },
];

const DEFAULT_PAGES = ['/admin/orders', '/admin/books', '/admin/inventory', '/admin/contacts'];

const ORDER_STATUS = {
  pending: { label: 'Chờ xác nhận', className: 'bg-amber-50 text-amber-700' },
  confirmed: { label: 'Đã xác nhận', className: 'bg-sky-50 text-sky-700' },
  processing: { label: 'Đang đóng gói', className: 'bg-indigo-50 text-indigo-700' },
  shipping: { label: 'Đang giao', className: 'bg-violet-50 text-violet-700' },
  completed: { label: 'Hoàn thành', className: 'bg-emerald-50 text-emerald-700' },
  cancelled: { label: 'Đã hủy', className: 'bg-rose-50 text-rose-700' },
};

const formatPrice = (n) => `${Number(n || 0).toLocaleString('vi-VN')}đ`;

const readRecent = () => {
  try {
    const list = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]');
    return Array.isArray(list) ? list.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
};

const writeRecent = (list) => {
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify(list));
  } catch {
    // trình duyệt chặn lưu trữ: bỏ qua, chỉ mất phần "tìm gần đây"
  }
};

/** Ô tìm kiếm trên thanh trên cùng: bấm hoặc Ctrl + K để mở khung tìm kiếm */
export default function GlobalSearch() {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsOpen((open) => !open);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <>
      {/* Máy tính: ô tìm kiếm */}
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="hidden md:flex flex-1 max-w-md min-w-0 items-center gap-2.5 h-10 pl-3.5 pr-2 rounded-xl bg-slate-50 hover:bg-white border border-slate-200 hover:border-sky-300 hover:shadow-sm text-left transition-all cursor-pointer group"
        aria-label="Tìm kiếm (Ctrl + K)"
      >
        <Search className="w-4 h-4 text-slate-400 group-hover:text-sky-600 shrink-0 transition-colors" />
        <span className="flex-1 truncate text-xs text-slate-400">Tìm sách, mã đơn, khách hàng...</span>
        <kbd className="hidden lg:block shrink-0 px-1.5 py-0.5 rounded-md bg-white border border-slate-200 text-[10px] font-semibold text-slate-400">
          Ctrl K
        </kbd>
      </button>

      {/* Điện thoại: chỉ hiện biểu tượng */}
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="md:hidden ml-auto p-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
        aria-label="Tìm kiếm"
      >
        <Search className="w-5 h-5" />
      </button>

      {isOpen && createPortal(<SearchPanel onClose={() => setIsOpen(false)} />, document.body)}
    </>
  );
}

function SearchPanel({ onClose }) {
  const navigate = useNavigate();
  const { user } = useAdminAuth();
  const isAdmin = user?.role === 'admin';

  const [query, setQuery] = useState('');
  const [found, setFound] = useState({ query: '', books: [], orders: [], users: [], failed: false });
  const [activeIndex, setActiveIndex] = useState(0);
  const [recent, setRecent] = useState(readRecent);
  const listRef = useRef(null);

  const trimmed = query.trim();
  const canSearch = trimmed.length >= MIN_QUERY;
  const isReady = canSearch && found.query === trimmed;

  // Chờ ngừng gõ mới gọi API; bỏ kết quả về muộn của từ khóa cũ
  useEffect(() => {
    if (!canSearch) return undefined;
    let cancelled = false;
    const timer = setTimeout(async () => {
      let result;
      try {
        result = await globalSearch(trimmed, { includeUsers: isAdmin });
      } catch {
        result = { books: [], orders: [], users: [], failed: true };
      }
      if (!cancelled) {
        setFound({ query: trimmed, ...result });
        setActiveIndex(0);
      }
    }, DEBOUNCE_MS);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [trimmed, canSearch, isAdmin]);

  // Khóa cuộn trang nền khi khung tìm kiếm đang mở
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  const groups = useMemo(() => {
    const pages = PAGES.filter((p) => isAdmin || !p.adminOnly);

    if (!trimmed) {
      return [
        {
          title: 'Tìm gần đây',
          items: recent.map((text) => ({ key: `r-${text}`, kind: 'recent', title: text })),
        },
        {
          title: 'Đi nhanh tới',
          items: pages
            .filter((p) => DEFAULT_PAGES.includes(p.path))
            .map((p) => ({ key: p.path, kind: 'page', title: p.name, to: p.path })),
        },
      ].filter((g) => g.items.length);
    }

    const text = normalizeText(trimmed);
    // Gõ có dấu thì so đúng dấu ("mắt" không khớp "Mật"), gõ không dấu thì bỏ dấu cả hai
    const lower = trimmed.normalize('NFC').toLowerCase();
    const hasAccent = text !== lower;
    const matchesPage = (p) =>
      hasAccent
        ? p.name.normalize('NFC').toLowerCase().includes(lower)
        : normalizeText(`${p.name} ${p.words || ''}`).includes(text);

    const result = [];
    if (isReady) {
      result.push(
        {
          title: 'Đơn hàng',
          items: found.orders.map((o) => ({
            key: `o-${o.id}`,
            kind: 'order',
            title: o.order_code,
            subtitle: `${o.recipient_name} · ${o.recipient_phone} · ${formatPrice(o.total_amount)}`,
            badge: ORDER_STATUS[o.order_status],
            to: `/admin/orders/${o.order_code}`,
          })),
        },
        {
          title: 'Sách',
          items: found.books.map((b) => ({
            key: `b-${b.id}`,
            kind: 'book',
            title: b.title,
            subtitle: [b.authors?.map((a) => a.name).filter(Boolean).join(', '), b.sku].filter(Boolean).join(' · '),
            image: b.thumbnail_url,
            badge:
              b.stock_quantity > 0
                ? { label: `Còn ${b.stock_quantity}`, className: 'bg-emerald-50 text-emerald-700' }
                : { label: 'Hết hàng', className: 'bg-rose-50 text-rose-700' },
            to: `/admin/books?search=${encodeURIComponent(b.title)}`,
          })),
        },
        {
          title: 'Người dùng',
          items: found.users.map((u) => ({
            key: `u-${u.id}`,
            kind: 'user',
            title: u.fullName || u.email,
            subtitle: [u.email, u.phone].filter(Boolean).join(' · '),
            to: `/admin/users/${u.id}`,
          })),
        }
      );
    }
    // Trang quản trị xếp sau cùng để Enter ưu tiên mở đúng đơn / sách / người dùng
    result.push({
      title: 'Trang quản trị',
      items: pages
        .filter(matchesPage)
        .slice(0, 4)
        .map((p) => ({ key: p.path, kind: 'page', title: p.name, to: p.path })),
    });
    return result.filter((g) => g.items.length);
  }, [trimmed, recent, isAdmin, isReady, found]);

  const flatItems = groups.flatMap((g) => g.items);
  const currentIndex = Math.min(activeIndex, Math.max(flatItems.length - 1, 0));
  const isSearching = canSearch && !isReady;

  useEffect(() => {
    listRef.current?.querySelector('[data-active="true"]')?.scrollIntoView({ block: 'nearest' });
  }, [currentIndex]);

  const changeQuery = (value) => {
    setQuery(value);
    setActiveIndex(0);
  };

  const choose = (item) => {
    if (item.kind === 'recent') {
      changeQuery(item.title);
      return;
    }
    if (canSearch && item.kind !== 'page') {
      writeRecent([trimmed, ...recent.filter((r) => r !== trimmed)].slice(0, RECENT_LIMIT));
    }
    onClose();
    navigate(item.to);
  };

  const clearRecent = () => {
    setRecent([]);
    writeRecent([]);
  };

  const onKeyDown = (e) => {
    // Đang gõ dấu bằng bộ gõ tiếng Việt: Enter / mũi tên thuộc về bộ gõ
    if (e.nativeEvent.isComposing) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    } else if (e.key === 'ArrowDown' && flatItems.length) {
      e.preventDefault();
      setActiveIndex((currentIndex + 1) % flatItems.length);
    } else if (e.key === 'ArrowUp' && flatItems.length) {
      e.preventDefault();
      setActiveIndex((currentIndex - 1 + flatItems.length) % flatItems.length);
    } else if (e.key === 'Enter' && e.target.tagName === 'INPUT') {
      e.preventDefault();
      // Đang tìm dở thì chưa mở, tránh mở nhầm mục trước khi kết quả về
      if (!isSearching && flatItems[currentIndex]) choose(flatItems[currentIndex]);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-start justify-center p-3 sm:pt-[10vh] bg-slate-900/40 backdrop-blur-xs font-sans"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
      onKeyDown={onKeyDown}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Tìm kiếm"
        className="w-full max-w-xl max-h-[80vh] flex flex-col rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden"
      >
        {/* Ô nhập */}
        <div className="flex items-center gap-3 px-4 h-14 border-b border-slate-100 shrink-0">
          {isSearching ? (
            <Loader2 className="w-5 h-5 text-sky-600 animate-spin shrink-0" />
          ) : (
            <Search className="w-5 h-5 text-slate-400 shrink-0" />
          )}
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => changeQuery(e.target.value)}
            placeholder="Tìm sách, mã đơn, khách hàng, trang..."
            aria-label="Từ khóa tìm kiếm"
            className="flex-1 min-w-0 bg-transparent text-sm text-slate-800 placeholder-slate-400 outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => changeQuery('')}
              className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
              aria-label="Xóa từ khóa"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="px-2 py-1 rounded-lg border border-slate-200 text-[10px] font-semibold text-slate-500 hover:bg-slate-50 cursor-pointer"
          >
            <span className="hidden sm:inline">Esc</span>
            <span className="sm:hidden">Đóng</span>
          </button>
        </div>

        {/* Kết quả */}
        <div ref={listRef} className="flex-1 overflow-y-auto p-2">
          {groups.map((group) => (
            <div key={group.title} className="mb-1.5">
              <div className="flex items-center justify-between px-2.5 pt-2 pb-1">
                <span className="text-[11px] font-bold text-slate-400">{group.title}</span>
                {group.items[0].kind === 'recent' && (
                  <button
                    type="button"
                    onClick={clearRecent}
                    className="text-[11px] font-semibold text-slate-400 hover:text-rose-600 cursor-pointer"
                  >
                    Xóa
                  </button>
                )}
              </div>
              {group.items.map((item) => {
                const index = flatItems.indexOf(item);
                return (
                  <ResultRow
                    key={item.key}
                    item={item}
                    isActive={index === currentIndex}
                    onHover={() => setActiveIndex(index)}
                    onChoose={() => choose(item)}
                  />
                );
              })}
            </div>
          ))}

          {trimmed && !canSearch && (
            <p className="px-2.5 py-3 text-xs text-slate-400">Nhập ít nhất {MIN_QUERY} ký tự để tìm sách và đơn hàng.</p>
          )}
          {isSearching && <p className="px-2.5 py-3 text-xs text-slate-400">Đang tìm "{trimmed}"...</p>}
          {isReady && found.failed && (
            <p className="mx-1 my-1 px-3 py-2 rounded-xl bg-amber-50 text-xs text-amber-800">
              Không tải được một phần kết quả. Vui lòng thử lại.
            </p>
          )}
          {isReady && !found.failed && flatItems.length === 0 && (
            <div className="py-10 flex flex-col items-center gap-2 text-center">
              <SearchX className="w-9 h-9 text-slate-300" />
              <p className="text-sm font-semibold text-slate-600">Không tìm thấy "{trimmed}"</p>
              <p className="text-xs text-slate-400">Thử tên sách, mã đơn (ORD-...), tên hoặc số điện thoại người nhận.</p>
            </div>
          )}
        </div>

        {/* Gợi ý phím */}
        <div className="hidden sm:flex items-center gap-4 px-4 py-2.5 border-t border-slate-100 bg-slate-50/70 text-[11px] text-slate-400 shrink-0">
          <span>↑ ↓ để chọn</span>
          <span className="flex items-center gap-1">
            <CornerDownLeft className="w-3 h-3" /> để mở
          </span>
          <span>Esc để đóng</span>
        </div>
      </div>
    </div>
  );
}

const KIND_STYLES = {
  recent: { Icon: Clock, className: 'bg-slate-100 text-slate-500' },
  page: { Icon: LayoutGrid, className: 'bg-indigo-50 text-indigo-600' },
  order: { Icon: ShoppingBag, className: 'bg-sky-50 text-sky-600' },
  book: { Icon: BookOpen, className: 'bg-emerald-50 text-emerald-600' },
  user: { Icon: User, className: 'bg-violet-50 text-violet-600' },
};

function ResultRow({ item, isActive, onHover, onChoose }) {
  const { Icon, className } = KIND_STYLES[item.kind];
  return (
    <button
      type="button"
      data-active={isActive}
      onMouseMove={isActive ? undefined : onHover}
      onClick={onChoose}
      className={`w-full flex items-center gap-3 px-2.5 py-2 rounded-xl text-left transition-colors cursor-pointer ${
        isActive ? 'bg-sky-50' : ''
      }`}
    >
      {item.image ? (
        <img src={item.image} alt="" className="w-8 h-10 rounded-md object-cover bg-slate-100 shrink-0" />
      ) : (
        <span className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${className}`}>
          <Icon className="w-4 h-4" />
        </span>
      )}
      <span className="flex-1 min-w-0">
        <span className="block text-xs font-semibold text-slate-800 truncate">{item.title}</span>
        {item.subtitle && <span className="block text-[11px] text-slate-500 truncate mt-0.5">{item.subtitle}</span>}
      </span>
      {item.badge && (
        <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold whitespace-nowrap ${item.badge.className}`}>
          {item.badge.label}
        </span>
      )}
      <ArrowRight className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-sky-600' : 'text-transparent'}`} />
    </button>
  );
}
