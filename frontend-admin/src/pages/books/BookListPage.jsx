import React, { useState, useMemo, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Search,
  Filter,
  Plus,
  Download,
  Eye,
  Edit3,
  Trash2,
  BookOpen,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  FileSpreadsheet,
  ChevronLeft,
  ChevronRight,
  Layers,
  Sparkles,
  ExternalLink,
  RefreshCw,
  X,
  FileText,
  Star,
  Check,
  Boxes
} from 'lucide-react';
import BookFormModal from './BookFormModal';
import CreateGoodsReceiptModal from '../inventory/CreateGoodsReceiptModal';
import adminService from '../../services/adminService';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { usePopup } from '../../context/PopupContext';

// Helper chuẩn hóa dữ liệu từ backend ApiResponse sang cấu trúc giao diện
const mapBookResponse = (b) => {
  const authorNames = Array.isArray(b.authors) && b.authors.length > 0
    ? b.authors.map((a) => (typeof a === 'string' ? a : a.name || a.authorName || ''))
    : [b.author || 'Khuyết danh'];

  const categoryNames = Array.isArray(b.categories) && b.categories.length > 0
    ? b.categories.map((c) => (typeof c === 'string' ? c : c.name || c.categoryName || ''))
    : [b.category || 'Tổng hợp'];

  const categoryIds = Array.isArray(b.categories) && b.categories.length > 0
    ? b.categories.map((c) => (typeof c === 'object' && c.id ? c.id : c))
    : [];

  const authorIds = Array.isArray(b.authors) && b.authors.length > 0
    ? b.authors.map((a) => (typeof a === 'object' && a.id ? a.id : a))
    : [];

  return {
    id: b.id,
    title: b.title || 'Chưa có tiêu đề',
    slug: b.slug || '',
    sku: b.sku || `BOK-${b.id}`,
    isbn: b.isbn || '',
    publisherId: b.publisher?.id || b.publisherId || null,
    publisherName: b.publisher?.name || b.publisherName || 'Chưa xác định',
    authorIds,
    authorNames,
    categoryIds,
    categoryNames,
    thumbnail: b.thumbnailUrl || b.thumbnail_url || b.thumbnail || 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&w=400&q=80',
    salePrice: Number(b.salePrice ?? b.sale_price ?? 0),
    originalPrice: Number(b.originalPrice ?? b.original_price ?? 0),
    costPrice: Number(b.costPrice ?? b.cost_price ?? 0),
    stockQuantity: Number(b.stockQuantity ?? b.stock_quantity ?? 0),
    status: b.status || 'published',
    coverType: b.coverType || b.cover_type || 'paperback',
    pages: b.pages || 0,
    dimensions: b.dimensions || '14 x 20.5 cm',
    weight: b.weight || 350,
    publicationYear: b.publicationYear || b.publication_year || '2024',
    description: b.description || '',
    previewFileUrl: b.previewFileUrl || b.preview_file_url || '',
    previewContent: b.previewContent || b.preview_content || '',
    images: b.images && b.images.length > 0 ? b.images : [
      {
        id: 1,
        imageUrl: b.thumbnailUrl || b.thumbnail_url || b.thumbnail || 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&w=400&q=80',
        isPrimary: true,
        sortOrder: 1,
      }
    ],
    soldCount: b.soldCount ?? b.sold_count ?? 0,
    ordersCount: b.ordersCount ?? 0,
    createdAt: b.createdAt || b.created_at || '2026-10-28',
  };
};

export default function BookListPage() {
  const { user } = useAdminAuth();
  const isAdmin = user?.role === 'admin';
  const { confirm: popupConfirm, warning: popupWarning, error: popupError } = usePopup();
  const [books, setBooks] = useState([]);
  const [categoriesTree, setCategoriesTree] = useState([]);
  const [authorsList, setAuthorsList] = useState([]);
  const [publishersList, setPublishersList] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  // Bộ lọc
  // ?search=... (vd. bấm từ thông báo "Sách sắp hết hàng") → lọc sẵn theo tên sách
  const [searchParams] = useSearchParams();
  const searchFromUrl = searchParams.get('search') || '';
  const [searchQuery, setSearchQuery] = useState(searchFromUrl);
  const [lastSearchFromUrl, setLastSearchFromUrl] = useState(searchFromUrl);
  if (searchFromUrl !== lastSearchFromUrl) {
    setLastSearchFromUrl(searchFromUrl);
    setSearchQuery(searchFromUrl);
  }
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedStatus, setSelectedStatus] = useState('all');

  // Phân trang
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(6);

  // Modal Upsert (Tạo mới & Sửa)
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [bookToEdit, setBookToEdit] = useState(null);

  // Modal Xem chi tiết (Quick View)
  const [selectedBookForView, setSelectedBookForView] = useState(null);

  // Modal Nhập kho WMS
  const [isReceiptModalOpen, setIsReceiptModalOpen] = useState(false);
  const [selectedBookForReceipt, setSelectedBookForReceipt] = useState(null);

  const handleOpenReceiptModal = (book = null) => {
    setSelectedBookForReceipt(book);
    setIsReceiptModalOpen(true);
  };

  // Thông báo Toast nhanh
  const [toastMessage, setToastMessage] = useState(null);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // Tải dữ liệu thật từ Backend API
  const fetchBooks = async () => {
    try {
      setIsLoading(true);
      const res = await adminService.getBooks({ size: 100 });
      const rawBooks = res?.content || res?.data?.content || (Array.isArray(res) ? res : []);
      if (rawBooks.length > 0) {
        setBooks(rawBooks.map(mapBookResponse));
      }
    } catch (err) {
      console.warn('[BookListPage] Lỗi khi tải danh sách sách từ API:', err.message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchBooks();

    adminService.getCategoryTree().then((tree) => {
      if (tree && Array.isArray(tree) && tree.length > 0) {
        setCategoriesTree(tree);
      }
    });

    adminService.getAuthors().then((res) => {
      const list = res?.data || (Array.isArray(res) ? res : []);
      if (list.length > 0) setAuthorsList(list);
    });

    adminService.getPublishers().then((res) => {
      const list = res?.data || (Array.isArray(res) ? res : []);
      if (list.length > 0) setPublishersList(list);
    });
  }, []);

  // 1. LỌC DỮ LIỆU
  const filteredBooks = useMemo(() => {
    const activeTree = categoriesTree;
    return books.filter((book) => {
      // Tìm kiếm theo Tên, SKU, ISBN, Tác giả
      const q = searchQuery.toLowerCase().trim();
      const matchSearch =
        !q ||
        book.title.toLowerCase().includes(q) ||
        book.sku.toLowerCase().includes(q) ||
        (book.isbn && book.isbn.toLowerCase().includes(q)) ||
        book.authorNames.some((author) => author.toLowerCase().includes(q));

      // Lọc theo Danh mục
      let matchCategory = true;
      if (selectedCategory !== 'all') {
        const catId = parseInt(selectedCategory, 10);
        // Kiểm tra xem ID có trùng categoryId con hoặc thuộc danh mục cha
        const parent = activeTree.find((c) => c.id === catId);
        if (parent && parent.children) {
          const childIds = parent.children.map((c) => c.id);
          matchCategory = book.categoryIds.some((id) => childIds.includes(id));
        } else {
          matchCategory = book.categoryIds.includes(catId);
        }
      }

      // Lọc theo Trạng thái
      const matchStatus =
        selectedStatus === 'all' ||
        (selectedStatus === 'out_of_stock' ? book.stockQuantity === 0 : book.status === selectedStatus);

      return matchSearch && matchCategory && matchStatus;
    });
  }, [books, searchQuery, selectedCategory, selectedStatus, categoriesTree]);

  // 2. PHÂN TRANG
  const totalItems = filteredBooks.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const validCurrentPage = Math.min(currentPage, totalPages);

  const paginatedBooks = useMemo(() => {
    const start = (validCurrentPage - 1) * pageSize;
    return filteredBooks.slice(start, start + pageSize);
  }, [filteredBooks, validCurrentPage, pageSize]);

  // 3. THAO TÁC CRUD
  // Mở modal thêm mới
  const handleOpenCreateModal = () => {
    setBookToEdit(null);
    setIsFormModalOpen(true);
  };

  // Mở modal sửa
  const handleOpenEditModal = async (book) => {
    try {
      const detail = await adminService.getBookById(book.id);
      if (detail) {
        const mappedDetail = mapBookResponse(detail);
        setBookToEdit({
          ...book,
          ...mappedDetail,
          description: detail.description ?? book.description ?? '',
          pages: detail.pages ?? book.pages ?? 0,
          dimensions: detail.dimensions ?? book.dimensions ?? '14 x 20.5 cm',
          weight: detail.weight ?? book.weight ?? 350,
          publicationYear: detail.publication_year ?? detail.publicationYear ?? book.publicationYear ?? '2024',
          previewFileUrl: detail.preview_file_url ?? detail.previewFileUrl ?? book.previewFileUrl ?? '',
          previewContent: detail.preview_content ?? detail.previewContent ?? book.previewContent ?? '',
          images: detail.images && detail.images.length > 0 ? detail.images : book.images,
          categories: detail.categories || book.categories,
          authors: detail.authors || book.authors,
          publisherId: detail.publisher?.id ?? detail.publisher_id ?? detail.publisherId ?? book.publisherId,
        });
      } else {
        setBookToEdit(book);
      }
    } catch (err) {
      console.warn('[BookListPage] Không thể lấy chi tiết sách đầy đủ, dùng dữ liệu tóm tắt:', err.message);
      setBookToEdit(book);
    }
    setIsFormModalOpen(true);
  };

  // Lưu sách (Create / Update)
  const handleSaveBook = async (savedBook) => {
    showToast(bookToEdit ? `Đang cập nhật sách [${savedBook.sku}]...` : `Đang lưu sách mới...`);
    await fetchBooks();
    showToast(bookToEdit ? `Đã cập nhật sách [${savedBook.sku}] thành công!` : `Đã thêm sách mới [${savedBook.sku}] vào kho!`);
  };

  // Xóa sách (Ràng buộc CSDL: chỉ xóa khi sách chưa có trong đơn hàng nào)
  const handleDeleteBook = async (book) => {
    if ((book.soldCount && book.soldCount > 0) || (book.ordersCount && book.ordersCount > 0)) {
      popupWarning(
        `Không thể xóa cuốn sách "${book.title}" (SKU: ${book.sku}) vì sách này đã phát sinh trong đơn hàng của khách hàng!\n\nTheo quy định toàn vẹn dữ liệu, bạn chỉ có thể chọn chuyển trạng thái sách sang "Ẩn" (Hidden) để ngừng bán.`,
        'Ràng Buộc Dữ Liệu'
      );
      return;
    }

    const isConfirmed = await popupConfirm(
      `Bạn có chắc chắn muốn xóa cuốn sách "${book.title}" (SKU: ${book.sku}) khỏi hệ thống?`,
      'Xác Nhận Xóa Sách',
      'Xóa Sách'
    );
    if (!isConfirmed) return;

    try {
      await adminService.deleteBook(book.id);
      showToast(`Đã xóa thành công sách [${book.sku}] khỏi hệ thống!`);
      await fetchBooks();
    } catch (err) {
      popupError('Không thể xóa sách lúc này. Vui lòng thử lại sau.', 'Lỗi Thao Tác');
    }
  };

  // Toggle nhanh trạng thái Hiển thị (published <-> hidden)
  const handleToggleStatus = async (bookId) => {
    const targetBook = books.find((b) => b.id === bookId);
    if (!targetBook) return;
    const newStatus = targetBook.status === 'published' ? 'hidden' : 'published';
    try {
      await adminService.updateBookStatus(bookId, newStatus);
      showToast(`Đã chuyển trạng thái sách [${targetBook.sku}] sang: ${newStatus === 'published' ? 'Đang bán' : 'Đã ẩn'}`);
      await fetchBooks();
    } catch (err) {
      console.warn('Không thể đổi trạng thái qua API, cập nhật tạm thời trên UI');
      setBooks((prev) =>
        prev.map((b) => (b.id === bookId ? { ...b, status: newStatus } : b))
      );
    }
  };

  // 4. EXPORT FILE CSV / EXCEL
  const handleExportCSV = () => {
    if (filteredBooks.length === 0) {
      popupWarning('Không có dữ liệu sách để xuất file!', 'Thông Báo');
      return;
    }

    const headers = ['ID', 'Mã SKU', 'ISBN', 'Tên Sách', 'Nhà Xuất Bản', 'Tác Giả', 'Thể Loại', 'Giá Bìa (VND)', 'Giá Bán (VND)', 'Giá Vốn (VND)', 'Tồn Kho', 'Trạng Thái', 'Ngày Tạo'];
    const rows = filteredBooks.map((b) => [
      b.id,
      `"${b.sku}"`,
      `"${b.isbn}"`,
      `"${b.title.replace(/"/g, '""')}"`,
      `"${b.publisherName}"`,
      `"${b.authorNames.join(', ')}"`,
      `"${b.categoryNames.join(', ')}"`,
      b.originalPrice,
      b.salePrice,
      b.costPrice,
      b.stockQuantity,
      b.status,
      b.createdAt,
    ]);

    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `danh_sach_sach_bookstore_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('Đã xuất file CSV danh sách sách thành công!');
  };

  // Sub-KPI counts
  const totalCount = books.length;
  const publishedCount = books.filter((b) => b.status === 'published').length;
  const lowStockCount = books.filter((b) => b.stockQuantity <= 5).length;
  const draftCount = books.filter((b) => b.status === 'draft').length;

  return (
    <div className="space-y-6 font-sans">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white text-xs font-bold px-4 py-3 rounded-2xl shadow-2xl flex items-center gap-2 border border-slate-700 animate-in fade-in slide-in-from-bottom-3 duration-200">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* ========================================================= */}
      {/* 1. HEADER & THỐNG KÊ NHANH (SUB-KPI) */}
      {/* ========================================================= */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
            Quản Lý Danh Mục Kho Sách
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Theo dõi danh sách sách, tồn kho, giá bán và cấu hình thông tin xuất bản.
          </p>
        </div>

        {/* Nút hành động chính */}
        <div className="flex items-center gap-2.5 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => handleOpenReceiptModal(null)}
            className="px-3.5 py-2.5 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-bold text-xs shadow-2xs transition-all flex items-center gap-1.5 cursor-pointer"
            title="Tạo phiếu nhập kho từ nhà cung cấp"
          >
            <Boxes className="w-4 h-4 text-emerald-600" />
            <span>+ Phiếu Nhập Kho</span>
          </button>

          <button
            type="button"
            onClick={handleExportCSV}
            className="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs shadow-2xs transition-all flex items-center gap-1.5 cursor-pointer"
            title="Xuất file CSV"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            <span>Xuất Excel/CSV</span>
          </button>

          <button
            type="button"
            onClick={handleOpenCreateModal}
            className="px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs shadow-sm shadow-sky-600/20 transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Thêm Sách Mới</span>
          </button>
        </div>
      </div>

      {/* Thẻ đếm nhanh Sub-KPI */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        <div className="p-3.5 rounded-2xl bg-white border border-slate-200/80 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Tổng Đầu Sách</p>
            <p className="text-xl font-black text-slate-900 mt-0.5">{totalCount}</p>
          </div>
          <div className="p-2.5 rounded-xl bg-sky-50 text-sky-600">
            <BookOpen className="w-4 h-4" />
          </div>
        </div>

        <div className="p-3.5 rounded-2xl bg-white border border-slate-200/80 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Đang Đăng Bán</p>
            <p className="text-xl font-black text-emerald-600 mt-0.5">{publishedCount}</p>
          </div>
          <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="w-4 h-4" />
          </div>
        </div>

        <div className="p-3.5 rounded-2xl bg-white border border-slate-200/80 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Sắp Hết / Hết Hàng</p>
            <p className="text-xl font-black text-rose-600 mt-0.5">{lowStockCount}</p>
          </div>
          <div className="p-2.5 rounded-xl bg-rose-50 text-rose-600">
            <AlertTriangle className="w-4 h-4" />
          </div>
        </div>

        <div className="p-3.5 rounded-2xl bg-white border border-slate-200/80 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Bản Nháp (Draft)</p>
            <p className="text-xl font-black text-slate-600 mt-0.5">{draftCount}</p>
          </div>
          <div className="p-2.5 rounded-xl bg-slate-100 text-slate-600">
            <FileText className="w-4 h-4" />
          </div>
        </div>
      </div>

      {/* ========================================================= */}
      {/* 2. THANH CÔNG CỤ TÌM KIẾM & BỘ LỌC ĐA CẤP */}
      {/* ========================================================= */}
      <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        {/* Ô tìm kiếm */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="Tìm theo tên sách, mã SKU (BOK-...), ISBN, tác giả..."
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm focus:border-sky-500 focus:outline-hidden transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs"
            >
              ✕
            </button>
          )}
        </div>

        {/* Bộ lọc Danh mục đa cấp & Trạng thái */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Lọc danh mục */}
          <div className="flex items-center gap-1.5 text-xs">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={selectedCategory}
              onChange={(e) => {
                setSelectedCategory(e.target.value);
                setCurrentPage(1);
              }}
              className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 focus:border-sky-500 focus:outline-hidden cursor-pointer"
            >
              <option value="all">Tất Cả Thể Loại</option>
              {categoriesTree.map((parent) => (
                <optgroup key={parent.id} label={`📁 ${parent.name}`}>
                  <option value={parent.id}>-- Toàn bộ {parent.name} --</option>
                  {(parent.children || []).map((sub) => (
                    <option key={sub.id} value={sub.id}>
                      &nbsp;&nbsp;↳ {sub.name}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </div>

          {/* Lọc trạng thái */}
          <select
            value={selectedStatus}
            onChange={(e) => {
              setSelectedStatus(e.target.value);
              setCurrentPage(1);
            }}
            className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 focus:border-sky-500 focus:outline-hidden cursor-pointer"
          >
            <option value="all">Tất Cả Trạng Thái</option>
            <option value="published">Đang Bán (Published)</option>
            <option value="out_of_stock">Hết Hàng (Tồn = 0)</option>
            <option value="draft">Bản Nháp (Draft)</option>
            <option value="hidden">Đã Ẩn (Hidden)</option>
          </select>

          {/* Nút reset bộ lọc */}
          {(searchQuery || selectedCategory !== 'all' || selectedStatus !== 'all') && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('all');
                setSelectedStatus('all');
                setCurrentPage(1);
              }}
              className="px-2.5 py-2 text-xs font-bold text-sky-600 hover:bg-sky-50 rounded-xl transition-colors cursor-pointer"
            >
              Xóa lọc
            </button>
          )}
        </div>
      </div>

      {/* ========================================================= */}
      {/* 3. BẢNG DỮ LIỆU SÁCH (DATA TABLE) */}
      {/* ========================================================= */}
      <div className="rounded-2xl bg-white border border-slate-200/90 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50/70 text-slate-500 font-bold border-b border-slate-100 uppercase tracking-wider text-[10px]">
              <tr>
                <th className="py-3 px-4 w-12 text-center">#</th>
                <th className="py-3 px-4 min-w-[260px]">Thông Tin Sách</th>
                <th className="py-3 px-4 min-w-[130px]">Thể Loại</th>
                <th className="py-3 px-4 min-w-[155px]">Đơn Giá & Vốn</th>
                <th className="py-3 px-4 text-center min-w-[110px]">Tồn Kho</th>
                <th className="py-3 px-4 text-center min-w-[110px]">Hiển Thị</th>
                <th className="py-3 px-4 text-right min-w-[120px]">Hành Động</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {paginatedBooks.length > 0 ? (
                paginatedBooks.map((book, index) => {
                  const discount =
                    book.originalPrice > book.salePrice
                      ? Math.round(((book.originalPrice - book.salePrice) / book.originalPrice) * 100)
                      : 0;

                  return (
                    <tr key={book.id} className="hover:bg-slate-50/80 transition-colors">
                      {/* Cột 1: STT */}
                      <td className="py-3.5 px-4 text-center text-slate-400 font-mono">
                        {(validCurrentPage - 1) * pageSize + index + 1}
                      </td>

                      {/* Cột 2: Ảnh + Tên Sách + SKU + ISBN + Tác giả */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <img
                            src={book.thumbnail}
                            alt={book.title}
                            className="w-12 h-16 object-cover rounded-xl border border-slate-200/60 shadow-2xs flex-shrink-0"
                            onError={(e) => {
                              e.target.src = 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&w=200&q=80';
                            }}
                          />
                          <div className="min-w-0">
                            <p
                              onClick={() => setSelectedBookForView(book)}
                              className="font-bold text-slate-900 hover:text-sky-600 transition-colors cursor-pointer truncate max-w-xs sm:max-w-md text-xs sm:text-sm"
                              title={book.title}
                            >
                              {book.title}
                            </p>
                            <div className="flex flex-wrap items-center gap-2 mt-0.5 text-[11px] text-slate-400">
                              <span className="font-mono text-sky-700 bg-sky-50 px-1.5 py-0.5 rounded">
                                SKU: {book.sku}
                              </span>
                              <span>• ISBN: {book.isbn}</span>
                            </div>
                            <p className="text-[11px] text-slate-500 mt-0.5">
                              Tác giả: <strong className="text-slate-700">{book.authorNames.join(', ')}</strong> | NXB: {book.publisherName}
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* Cột 3: Thể Loại */}
                      <td className="py-3.5 px-4">
                        <div className="flex flex-wrap gap-1">
                          {book.categoryNames.map((cat, idx) => (
                            <span
                              key={idx}
                              className="inline-block px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[10px] font-bold"
                            >
                              {cat}
                            </span>
                          ))}
                        </div>
                      </td>

                      {/* Cột 4: Giá gốc, Giá bán & Giá vốn */}
                      <td className="py-3.5 px-4">
                        <p className="font-black text-rose-600 text-sm">
                          {book.salePrice.toLocaleString('vi-VN')} đ
                        </p>
                        {book.originalPrice > book.salePrice && (
                          <div className="flex items-center gap-1.5 text-[11px] mt-0.5">
                            <span className="line-through text-slate-400">
                              {book.originalPrice.toLocaleString('vi-VN')} đ
                            </span>
                            <span className="text-[10px] font-bold text-rose-600 bg-rose-50 px-1 py-0.2 rounded">
                              -{discount}%
                            </span>
                          </div>
                        )}
                        <p className="text-[11px] text-slate-500 mt-1">
                          Giá vốn:{' '}
                          <span className="font-mono font-bold text-slate-700">
                            {(book.costPrice ?? 0).toLocaleString('vi-VN')} đ
                          </span>
                        </p>
                      </td>

                      {/* Cột 5: Tồn kho (Highlight đỏ nếu hết hàng) */}
                      <td className="py-3.5 px-4 text-center">
                        {book.stockQuantity === 0 ? (
                          <span className="inline-block px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-rose-100 text-rose-700 animate-pulse">
                            Hết hàng
                          </span>
                        ) : book.stockQuantity <= 5 ? (
                          <span className="inline-block px-2.5 py-1 rounded-full text-[10px] font-black bg-amber-100 text-amber-800">
                            Còn {book.stockQuantity} cuốn
                          </span>
                        ) : (
                          <span className="inline-block px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                            {book.stockQuantity} cuốn
                          </span>
                        )}
                      </td>

                      {/* Cột 6: Toggle Trạng Thái Bật/Tắt */}
                      <td className="py-3.5 px-4 text-center">
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(book.id)}
                          className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-hidden ${
                            book.status === 'published' ? 'bg-sky-600' : 'bg-slate-300'
                          }`}
                          title={`Click để ${book.status === 'published' ? 'Ẩn khỏi web' : 'Hiện đăng bán'}`}
                        >
                          <span
                            className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
                              book.status === 'published' ? 'translate-x-4' : 'translate-x-0'
                            }`}
                          />
                        </button>
                        <span className="block text-[10px] text-slate-400 mt-0.5 font-medium">
                          {book.status === 'published' ? 'Đang bán' : book.status === 'draft' ? 'Bản nháp' : 'Đã ẩn'}
                        </span>
                      </td>

                      {/* Cột 7: Cột Hành Động (Xem, Sửa, Xóa) */}
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* Nhập kho nhanh */}
                          <button
                            type="button"
                            onClick={() => handleOpenReceiptModal(book)}
                            className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-emerald-600 hover:border-emerald-300 transition-colors cursor-pointer"
                            title="Tạo phiếu nhập kho cho cuốn sách này"
                          >
                            <Boxes className="w-3.5 h-3.5" />
                          </button>

                          {/* Xem nhanh */}
                          <button
                            type="button"
                            onClick={() => setSelectedBookForView(book)}
                            className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-sky-600 hover:border-sky-300 transition-colors cursor-pointer"
                            title="Xem chi tiết cuốn sách"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>

                          {/* Sửa */}
                          <button
                            type="button"
                            onClick={() => handleOpenEditModal(book)}
                            className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-indigo-600 hover:border-indigo-300 transition-colors cursor-pointer"
                            title="Chỉnh sửa thông tin sách"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>

                          {/* Xóa (Chỉ dành cho Admin) */}
                          {isAdmin && (
                            <button
                              type="button"
                              onClick={() => handleDeleteBook(book)}
                              className="p-1.5 rounded-lg border border-slate-200 text-slate-400 hover:text-rose-600 hover:border-rose-300 transition-colors cursor-pointer"
                              title="Xóa sách này"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    <BookOpen className="w-8 h-8 mx-auto mb-2 opacity-40" />
                    <p className="text-xs font-bold text-slate-600">Không tìm thấy cuốn sách nào phù hợp</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Thử điều chỉnh từ khóa tìm kiếm hoặc bỏ chọn các bộ lọc phía trên
                    </p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* ========================================================= */}
        {/* PHÂN TRANG (PAGINATION) CHUẨN */}
        {/* ========================================================= */}
        <div className="p-4 border-t border-slate-100 bg-slate-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-500">
          <div className="flex items-center gap-3">
            <span>
              Hiển thị{' '}
              <strong className="text-slate-800">
                {totalItems === 0 ? 0 : (validCurrentPage - 1) * pageSize + 1}
              </strong>{' '}
              -{' '}
              <strong className="text-slate-800">
                {Math.min(validCurrentPage * pageSize, totalItems)}
              </strong>{' '}
              trên tổng số <strong className="text-slate-800">{totalItems}</strong> cuốn sách
            </span>

            {/* Chọn số mục hiển thị trên mỗi trang */}
            <div className="flex items-center gap-1.5">
              <span>Mỗi trang:</span>
              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setCurrentPage(1);
                }}
                className="px-2 py-1 rounded-lg border border-slate-200 bg-white text-slate-700 font-bold focus:outline-hidden"
              >
                <option value={5}>5</option>
                <option value={6}>6</option>
                <option value={10}>10</option>
                <option value={20}>20</option>
              </select>
            </div>
          </div>

          {/* Các nút chuyển trang */}
          <div className="flex items-center gap-1 self-center sm:self-auto">
            <button
              type="button"
              disabled={validCurrentPage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
              <button
                key={page}
                type="button"
                onClick={() => setCurrentPage(page)}
                className={`w-8 h-8 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  validCurrentPage === page
                    ? 'bg-sky-600 text-white shadow-xs'
                    : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {page}
              </button>
            ))}

            <button
              type="button"
              disabled={validCurrentPage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* ========================================================= */}
      {/* 4. MODAL XEM NHANH CHI TIẾT SÁCH (QUICK VIEW) */}
      {/* ========================================================= */}
      {selectedBookForView && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-slate-100 overflow-hidden flex flex-col max-h-[88vh] font-sans">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
              <div className="flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-sky-600" />
                <h3 className="text-sm font-black text-slate-900 truncate max-w-md">
                  Chi Tiết Sách: {selectedBookForView.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedBookForView(null)}
                className="p-1.5 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-5 text-xs">
              <div className="flex flex-col sm:flex-row gap-5">
                <img
                  src={selectedBookForView.thumbnail}
                  alt={selectedBookForView.title}
                  className="w-32 h-44 object-cover rounded-2xl border border-slate-200 shadow-sm flex-shrink-0"
                />
                <div className="space-y-2 min-w-0">
                  <h4 className="text-base font-black text-slate-900">{selectedBookForView.title}</h4>
                  <div className="flex flex-wrap gap-2 text-[11px]">
                    <span className="font-mono bg-sky-50 text-sky-700 px-2 py-0.5 rounded font-bold">
                      SKU: {selectedBookForView.sku}
                    </span>
                    <span className="bg-slate-100 text-slate-600 px-2 py-0.5 rounded font-mono">
                      ISBN: {selectedBookForView.isbn}
                    </span>
                  </div>

                  <p className="text-slate-600">
                    Tác giả: <strong className="text-slate-900">{selectedBookForView.authorNames.join(', ')}</strong>
                  </p>
                  <p className="text-slate-600">
                    Nhà xuất bản: <strong className="text-slate-900">{selectedBookForView.publisherName}</strong> ({selectedBookForView.publicationYear})
                  </p>
                  <p className="text-slate-600">
                    Thể loại: <strong className="text-slate-900">{selectedBookForView.categoryNames.join(', ')}</strong>
                  </p>

                  <div className="pt-2 flex flex-wrap items-baseline gap-2">
                    <span className="text-lg font-black text-rose-600">
                      {selectedBookForView.salePrice.toLocaleString('vi-VN')} đ
                    </span>
                    <span className="line-through text-slate-400">
                      {selectedBookForView.originalPrice.toLocaleString('vi-VN')} đ
                    </span>
                    <span className="font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-mono">
                      Giá vốn: {(selectedBookForView.costPrice ?? 0).toLocaleString('vi-VN')} đ
                    </span>
                    <span className="font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700">
                      Tồn kho: {selectedBookForView.stockQuantity} cuốn
                    </span>
                  </div>
                </div>
              </div>

              {/* Thông số kỹ thuật */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-bold">Số Trang</span>
                  <span className="font-bold text-slate-800">{selectedBookForView.pages || 'N/A'}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-bold">Loại Bìa</span>
                  <span className="font-bold text-slate-800">
                    {selectedBookForView.coverType === 'hardcover' ? 'Bìa Cứng' : 'Bìa Mềm'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-bold">Kích Thước</span>
                  <span className="font-bold text-slate-800">{selectedBookForView.dimensions || '14 x 20 cm'}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-bold">Khối Lượng</span>
                  <span className="font-bold text-slate-800">{selectedBookForView.weight || 350}g</span>
                </div>
              </div>

              {/* Mô tả chi tiết */}
              <div>
                <p className="font-bold text-slate-700 uppercase tracking-wider text-[11px] mb-1">Mô Tả Tóm Tắt:</p>
                <p className="text-slate-600 leading-relaxed bg-slate-50/50 p-3 rounded-xl border border-slate-100">
                  {selectedBookForView.description}
                </p>
              </div>

              {/* Đọc thử */}
              {selectedBookForView.previewFileUrl && (
                <div className="p-3.5 rounded-xl bg-sky-50/60 border border-sky-100 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <FileText className="w-4 h-4 text-sky-600" />
                    <span className="font-bold text-sky-900">File PDF đọc thử đã sẵn sàng</span>
                  </div>
                  <a
                    href={selectedBookForView.previewFileUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white font-bold text-[11px] flex items-center gap-1 transition-colors"
                  >
                    <span>Mở PDF</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              )}
            </div>

            <div className="px-6 py-3.5 border-t border-slate-100 bg-slate-50/70 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setSelectedBookForView(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                Đóng
              </button>
              <button
                type="button"
                onClick={() => {
                  const b = selectedBookForView;
                  setSelectedBookForView(null);
                  handleOpenEditModal(b);
                }}
                className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Chỉnh Sửa Sách</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 5. MODAL FORM UPSERT SÁCH (TẠO MỚI / SỬA) */}
      {/* ========================================================= */}
      <BookFormModal
        isOpen={isFormModalOpen}
        onClose={() => setIsFormModalOpen(false)}
        bookToEdit={bookToEdit}
        onSave={handleSaveBook}
        categoriesTree={categoriesTree}
        authorsList={authorsList}
        publishersList={publishersList}
      />
      {/* 6. MODAL TẠO PHIẾU NHẬP KHO CHUẨN ERP */}
      <CreateGoodsReceiptModal
        isOpen={isReceiptModalOpen}
        onClose={() => setIsReceiptModalOpen(false)}
        onSuccess={() => {
          showToast('Đã tạo và xử lý phiếu nhập kho thành công!');
          fetchBooks();
        }}
        initialBook={selectedBookForReceipt}
      />
    </div>
  );
}
