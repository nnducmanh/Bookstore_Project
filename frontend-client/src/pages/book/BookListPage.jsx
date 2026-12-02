import React, { useState, useMemo, useEffect, useRef } from 'react';
import { useParams, useSearchParams, Link } from 'react-router-dom';
import {
  Filter,
  SlidersHorizontal,
  ChevronRight,
  RotateCcw,
  Search,
  BookOpen,
  ChevronLeft,
  X
} from 'lucide-react';
import BookCard from '../../components/book/BookCard';
import { categoryService } from '../../services/categoryService';
import bookService from '../../services/bookService';
import { trackUserAction } from '../../services/userTracker';

export default function BookListPage() {
  const { slug } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get('q') || '';
  const queryCategory = searchParams.get('category') || '';
  const sortParam = searchParams.get('sort') || 'newest';

  // 1. STATE BỘ LỌC
  const [selectedSubCategory, setSelectedSubCategory] = useState('all');
  const [selectedCoverTypes, setSelectedCoverTypes] = useState([]); // ['paperback', 'hardcover']
  const [selectedAuthors, setSelectedAuthors] = useState([]);
  const [selectedPublishers, setSelectedPublishers] = useState([]);
  const [pricePreset, setPricePreset] = useState('all');
  const [customMinPrice, setCustomMinPrice] = useState('');
  const [customMaxPrice, setCustomMaxPrice] = useState('');
  const [selectedSort, setSelectedSort] = useState(sortParam);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 6;

  // Dữ liệu sách động 100% từ Backend API (MySQL)
  const [allBooks, setAllBooks] = useState([]);
  const [categories, setCategories] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  // Đổi danh mục cha ở URL thì bỏ chọn danh mục con cũ
  useEffect(() => {
    setSelectedSubCategory('all');
  }, [slug, queryCategory]);

  // Tải cây danh mục một lần
  useEffect(() => {
    categoryService.getCategoryTree().then(setCategories).catch(() => setCategories([]));
  }, []);

  // Ghi log hành vi xem danh mục (VIEW_CATEGORY), tránh ghi trùng do StrictMode
  const lastTrackedCatRef = useRef(null);
  useEffect(() => {
    const activeCatSlug = selectedSubCategory !== 'all' ? selectedSubCategory : (slug || queryCategory);
    if (activeCatSlug && lastTrackedCatRef.current !== activeCatSlug) {
      lastTrackedCatRef.current = activeCatSlug;
      categoryService.getCategoryTree().then((tree) => {
        let matched = null;
        for (const root of tree) {
          if (root.slug === activeCatSlug) { matched = root; break; }
          const child = (root.children || []).find((c) => c.slug === activeCatSlug);
          if (child) { matched = child; break; }
        }
        trackUserAction('VIEW_CATEGORY', matched?.id || null, {
          slug: activeCatSlug,
          name: matched?.name || activeCatSlug,
        });
      }).catch(() => {});
    }
  }, [slug, queryCategory, selectedSubCategory]);

  // Quy đổi bộ lọc giá sang minPrice/maxPrice theo đúng tham số Backend
  const priceRange = useMemo(() => {
    switch (pricePreset) {
      case 'under100':
        return { minPrice: undefined, maxPrice: 99999 };
      case '100to200':
        return { minPrice: 100000, maxPrice: 200000 };
      case 'above200':
        return { minPrice: 200001, maxPrice: undefined };
      case 'custom':
        return {
          minPrice: customMinPrice ? Number(customMinPrice) : undefined,
          maxPrice: customMaxPrice ? Number(customMaxPrice) : undefined,
        };
      default:
        return { minPrice: undefined, maxPrice: undefined };
    }
  }, [pricePreset, customMinPrice, customMaxPrice]);

  // Gọi GET /api/books mỗi khi đổi danh mục, từ khóa, sắp xếp, khoảng giá hoặc loại bìa
  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setLoadError('');

    const timer = setTimeout(() => {
      bookService
        .getBooks({
          size: 100,
          sort: selectedSort,
          keyword: query.trim() || undefined,
          categorySlug: selectedSubCategory !== 'all' ? selectedSubCategory : (slug || queryCategory || undefined),
          coverType: selectedCoverTypes.length === 1 ? selectedCoverTypes[0] : undefined,
          ...priceRange,
        })
        .then((res) => {
          if (!cancelled) setAllBooks(res.content);
        })
        .catch((err) => {
          if (!cancelled) {
            setAllBooks([]);
            setLoadError(err?.message || 'Không thể tải danh sách sách từ máy chủ.');
          }
        })
        .finally(() => {
          if (!cancelled) setIsLoading(false);
        });
    }, 300); // debounce khi người dùng gõ khoảng giá tùy chọn

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [slug, queryCategory, query, selectedSubCategory, selectedSort, selectedCoverTypes, priceRange]);

  // Lấy thông tin danh mục cha hiện tại nếu có slug
  const currentCategory = useMemo(() => {
    const activeSlug = slug || queryCategory;
    if (!activeSlug) return null;
    return categories.find((cat) => cat.slug === activeSlug || cat.children?.some((c) => c.slug === activeSlug));
  }, [slug, queryCategory, categories]);

  // Danh mục con hiển thị ở sidebar: của danh mục đang xem, hoặc toàn bộ danh mục con nếu ở trang tất cả sách
  const subCategoryOptions = useMemo(
    () => currentCategory?.children ?? categories.flatMap((cat) => cat.children || []),
    [currentCategory, categories]
  );

  // Bộ lọc Tác giả / NXB được rút ra từ chính tập sách thật đang xem
  const authorOptions = useMemo(() => {
    const map = new Map();
    allBooks.forEach((b) => b.authors.forEach((a) => map.set(a.id, a)));
    return [...map.values()];
  }, [allBooks]);

  const publisherOptions = useMemo(() => {
    const map = new Map();
    allBooks.forEach((b) => {
      if (b.publisherId) map.set(b.publisherId, { id: b.publisherId, name: b.publisherName });
    });
    return [...map.values()];
  }, [allBooks]);

  // Reset trang về 1 khi đổi bộ lọc
  useEffect(() => {
    setCurrentPage(1);
  }, [slug, query, selectedSubCategory, selectedCoverTypes, selectedAuthors, selectedPublishers, pricePreset, customMinPrice, customMaxPrice, selectedSort]);

  // Xử lý chọn/bỏ chọn checkbox
  const toggleCheckbox = (list, setList, item) => {
    if (list.includes(item)) {
      setList(list.filter((x) => x !== item));
    } else {
      setList([...list, item]);
    }
  };

  // Reset toàn bộ bộ lọc
  const handleResetFilters = () => {
    setSelectedSubCategory('all');
    setSelectedCoverTypes([]);
    setSelectedAuthors([]);
    setSelectedPublishers([]);
    setPricePreset('all');
    setCustomMinPrice('');
    setCustomMaxPrice('');
    setSelectedSort('newest');
  };

  // 2. LỌC PHÍA CLIENT CHO CÁC BỘ LỌC ĐA LỰA CHỌN (Backend chỉ nhận 1 giá trị cho tác giả/NXB/bìa)
  // Lưu ý: sắp xếp, danh mục, từ khóa, khoảng giá đã được Backend xử lý
  const filteredBooks = useMemo(() => {
    let result = [...allBooks];

    if (selectedCoverTypes.length > 0) {
      result = result.filter((b) => selectedCoverTypes.includes(b.coverType));
    }

    if (selectedAuthors.length > 0) {
      result = result.filter((b) => b.authors.some((a) => selectedAuthors.includes(a.name)));
    }

    if (selectedPublishers.length > 0) {
      result = result.filter((b) => selectedPublishers.includes(b.publisherName));
    }

    return result;
  }, [allBooks, selectedCoverTypes, selectedAuthors, selectedPublishers]);

  // Phân trang
  const totalPages = Math.ceil(filteredBooks.length / itemsPerPage) || 1;
  const paginatedBooks = filteredBooks.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 font-sans">
      {/* 1. BREADCRUMBS */}
      <nav className="flex items-center gap-2 text-xs text-slate-500 mb-6">
        <Link to="/" className="hover:text-sky-600 transition-colors">
          Trang chủ
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
        <Link to="/books" className="hover:text-sky-600 transition-colors">
          Tất cả sách
        </Link>
        {slug && (
          <>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-slate-800 font-bold uppercase">
              {currentCategory ? currentCategory.name : slug.replace(/-/g, ' ')}
            </span>
          </>
        )}
        {query && (
          <>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-slate-800 font-bold">Tìm kiếm: "{query}"</span>
          </>
        )}
      </nav>

      {/* 2. MAIN LAYOUT: SIDEBAR + CONTENT */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* ================= CỘT TRÁI: SIDEBAR BỘ LỌC ================= */}
        <aside className="space-y-6">
          <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm space-y-6">
            {/* Header bộ lọc */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2 text-slate-900 font-extrabold text-sm">
                <SlidersHorizontal className="w-4 h-4 text-sky-600" />
                <span>Bộ Lọc Tìm Kiếm</span>
              </div>
              <button
                type="button"
                onClick={handleResetFilters}
                className="text-xs text-rose-600 hover:underline flex items-center gap-1 cursor-pointer font-medium"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Đặt lại</span>
              </button>
            </div>

            {/* BỘ LỌC 1: DANH MỤC CON */}
            <div>
              <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-3">
                Danh Mục Thể Loại
              </h4>
              <div className="space-y-2 text-xs text-slate-600 max-h-48 overflow-y-auto pr-1">
                <label className="flex items-center gap-2 cursor-pointer hover:text-sky-600">
                  <input
                    type="radio"
                    name="subCategory"
                    checked={selectedSubCategory === 'all'}
                    onChange={() => setSelectedSubCategory('all')}
                    className="accent-sky-600"
                  />
                  <span>Tất cả thể loại</span>
                </label>
                {subCategoryOptions.map((sub) => (
                  <label
                    key={sub.id}
                    className="flex items-center gap-2 cursor-pointer hover:text-sky-600"
                  >
                    <input
                      type="radio"
                      name="subCategory"
                      checked={selectedSubCategory === sub.slug}
                      onChange={() => setSelectedSubCategory(sub.slug)}
                      className="accent-sky-600"
                    />
                    <span>{sub.name}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* BỘ LỌC 2: KHOẢNG GIÁ */}
            <div className="pt-4 border-t border-slate-100">
              <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-3">
                Khoảng Giá
              </h4>
              <div className="space-y-2 text-xs text-slate-600">
                <label className="flex items-center gap-2 cursor-pointer hover:text-sky-600">
                  <input
                    type="radio"
                    name="priceRange"
                    checked={pricePreset === 'all'}
                    onChange={() => setPricePreset('all')}
                    className="accent-sky-600"
                  />
                  <span>Tất cả mức giá</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer hover:text-sky-600">
                  <input
                    type="radio"
                    name="priceRange"
                    checked={pricePreset === 'under100'}
                    onChange={() => setPricePreset('under100')}
                    className="accent-sky-600"
                  />
                  <span>Dưới 100.000đ</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer hover:text-sky-600">
                  <input
                    type="radio"
                    name="priceRange"
                    checked={pricePreset === '100to200'}
                    onChange={() => setPricePreset('100to200')}
                    className="accent-sky-600"
                  />
                  <span>100.000đ - 200.000đ</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer hover:text-sky-600">
                  <input
                    type="radio"
                    name="priceRange"
                    checked={pricePreset === 'above200'}
                    onChange={() => setPricePreset('above200')}
                    className="accent-sky-600"
                  />
                  <span>Trên 200.000đ</span>
                </label>

                {/* Nhập khoảng giá tùy chọn */}
                <div className="pt-2">
                  <label className="flex items-center gap-2 cursor-pointer hover:text-sky-600 mb-2">
                    <input
                      type="radio"
                      name="priceRange"
                      checked={pricePreset === 'custom'}
                      onChange={() => setPricePreset('custom')}
                      className="accent-sky-600"
                    />
                    <span>Tự nhập khoảng giá:</span>
                  </label>
                  {pricePreset === 'custom' && (
                    <div className="flex items-center gap-2 mt-2">
                      <input
                        type="number"
                        placeholder="Từ (đ)"
                        value={customMinPrice}
                        onChange={(e) => setCustomMinPrice(e.target.value)}
                        className="w-full px-2 py-1.5 text-xs border border-slate-200 rounded-lg outline-none focus:border-sky-500"
                      />
                      <span>-</span>
                      <input
                        type="number"
                        placeholder="Đến (đ)"
                        value={customMaxPrice}
                        onChange={(e) => setCustomMaxPrice(e.target.value)}
                        className="w-full px-2 py-1.5 text-xs border border-slate-200 rounded-lg outline-none focus:border-sky-500"
                      />
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* BỘ LỌC 3: HÌNH THỨC BÌA (cover_type: paperback / hardcover) */}
            <div className="pt-4 border-t border-slate-100">
              <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-3">
                Hình Thức Bìa
              </h4>
              <div className="space-y-2 text-xs text-slate-600">
                <label className="flex items-center gap-2 cursor-pointer hover:text-sky-600">
                  <input
                    type="checkbox"
                    checked={selectedCoverTypes.includes('paperback')}
                    onChange={() => toggleCheckbox(selectedCoverTypes, setSelectedCoverTypes, 'paperback')}
                    className="accent-sky-600 rounded"
                  />
                  <span>Bìa mềm (Paperback)</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer hover:text-sky-600">
                  <input
                    type="checkbox"
                    checked={selectedCoverTypes.includes('hardcover')}
                    onChange={() => toggleCheckbox(selectedCoverTypes, setSelectedCoverTypes, 'hardcover')}
                    className="accent-sky-600 rounded"
                  />
                  <span>Bìa cứng (Hardcover)</span>
                </label>
              </div>
            </div>

            {/* BỘ LỌC 4: TÁC GIẢ */}
            <div className="pt-4 border-t border-slate-100">
              <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-3">
                Tác Giả
              </h4>
              <div className="space-y-2 text-xs text-slate-600 max-h-40 overflow-y-auto pr-1">
                {authorOptions.map((author) => (
                  <label key={author.id} className="flex items-center gap-2 cursor-pointer hover:text-sky-600">
                    <input
                      type="checkbox"
                      checked={selectedAuthors.includes(author.name)}
                      onChange={() => toggleCheckbox(selectedAuthors, setSelectedAuthors, author.name)}
                      className="accent-sky-600 rounded"
                    />
                    <span>{author.name}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* BỘ LỌC 5: NHÀ XUẤT BẢN */}
            <div className="pt-4 border-t border-slate-100">
              <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-3">
                Nhà Xuất Bản
              </h4>
              <div className="space-y-2 text-xs text-slate-600 max-h-40 overflow-y-auto pr-1">
                {publisherOptions.map((pub) => (
                  <label key={pub.id} className="flex items-center gap-2 cursor-pointer hover:text-sky-600">
                    <input
                      type="checkbox"
                      checked={selectedPublishers.includes(pub.name)}
                      onChange={() => toggleCheckbox(selectedPublishers, setSelectedPublishers, pub.name)}
                      className="accent-sky-600 rounded"
                    />
                    <span>{pub.name}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>
        </aside>

        {/* ================= CỘT PHẢI: TOOLBAR & LƯỚI SÁCH ================= */}
        <section className="lg:col-span-3 space-y-6">
          {/* 1. TOOLBAR SẮP XẾP & ĐẾM SỐ LƯỢNG */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm flex flex-wrap items-center justify-between gap-4 text-xs">
            <div>
              <h2 className="text-sm font-bold text-slate-800">
                {query ? `Kết quả cho "${query}"` : currentCategory ? currentCategory.name : 'Tất Cả Sản Phẩm'}
              </h2>
              <p className="text-slate-400">
                Tìm thấy <strong className="text-slate-800">{filteredBooks.length}</strong> tựa sách phù hợp
              </p>
            </div>

            <div className="flex items-center gap-3">
              <span className="text-slate-500 font-medium">Sắp xếp theo:</span>
              <select
                value={selectedSort}
                onChange={(e) => setSelectedSort(e.target.value)}
                className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 outline-none focus:border-sky-500 cursor-pointer shadow-sm"
              >
                <option value="newest">Mới nhất phát hành</option>
                <option value="sold_desc">Bán chạy nhất</option>
                <option value="price_asc">Giá: Thấp đến Cao</option>
                <option value="price_desc">Giá: Cao đến Thấp</option>
              </select>
            </div>
          </div>

          {/* ACTIVE FILTER BADGES */}
          {(selectedSubCategory !== 'all' || selectedCoverTypes.length > 0 || selectedAuthors.length > 0 || selectedPublishers.length > 0 || pricePreset !== 'all') && (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-slate-400">Đang lọc:</span>
              {selectedSubCategory !== 'all' && (
                <span className="px-2.5 py-1 bg-sky-50 text-sky-700 rounded-lg flex items-center gap-1 font-semibold">
                  {subCategoryOptions.find((s) => s.slug === selectedSubCategory)?.name || selectedSubCategory}
                  <X className="w-3 h-3 cursor-pointer" onClick={() => setSelectedSubCategory('all')} />
                </span>
              )}
              {selectedCoverTypes.map((c) => (
                <span key={c} className="px-2.5 py-1 bg-sky-50 text-sky-700 rounded-lg flex items-center gap-1 font-semibold">
                  {c === 'paperback' ? 'Bìa mềm' : 'Bìa cứng'}
                  <X className="w-3 h-3 cursor-pointer" onClick={() => toggleCheckbox(selectedCoverTypes, setSelectedCoverTypes, c)} />
                </span>
              ))}
              {selectedAuthors.map((a) => (
                <span key={a} className="px-2.5 py-1 bg-sky-50 text-sky-700 rounded-lg flex items-center gap-1 font-semibold">
                  Tác giả: {a}
                  <X className="w-3 h-3 cursor-pointer" onClick={() => toggleCheckbox(selectedAuthors, setSelectedAuthors, a)} />
                </span>
              ))}
              <button
                onClick={handleResetFilters}
                className="text-xs text-rose-600 hover:underline font-bold ml-2 cursor-pointer"
              >
                Xóa tất cả
              </button>
            </div>
          )}

          {/* 2. BOOK GRID */}
          {loadError ? (
            <div className="bg-rose-50 rounded-3xl p-8 text-center border border-rose-200 text-rose-700 text-xs font-semibold">
              {loadError}
            </div>
          ) : isLoading ? (
            <div className="bg-white rounded-3xl p-12 text-center border border-slate-200/80 text-slate-400 text-xs font-semibold animate-pulse">
              Đang tải danh sách sách...
            </div>
          ) : paginatedBooks.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-5">
              {paginatedBooks.map((book) => (
                <BookCard key={book.id} book={book} />
              ))}
            </div>
          ) : (
            <div className="bg-white rounded-3xl p-12 text-center border border-slate-200/80 shadow-sm space-y-3">
              <div className="w-16 h-16 bg-slate-50 text-slate-400 rounded-2xl flex items-center justify-center mx-auto">
                <BookOpen className="w-8 h-8" />
              </div>
              <h3 className="text-base font-bold text-slate-800">Không tìm thấy sách phù hợp</h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Hãy thử nới lỏng các tiêu chí bộ lọc hoặc tìm kiếm bằng từ khóa khác.
              </p>
              <button
                onClick={handleResetFilters}
                className="px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer"
              >
                Xóa bộ lọc
              </button>
            </div>
          )}

          {/* 3. PHÂN TRANG (PAGINATION) */}
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 pt-6">
              <button
                type="button"
                disabled={currentPage === 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="p-2.5 rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                title="Trang trước"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                <button
                  key={page}
                  type="button"
                  onClick={() => setCurrentPage(page)}
                  className={`w-10 h-10 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    currentPage === page
                      ? 'bg-sky-600 text-white shadow-md shadow-sky-600/25'
                      : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {page}
                </button>
              ))}

              <button
                type="button"
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                className="p-2.5 rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                title="Trang tiếp"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
