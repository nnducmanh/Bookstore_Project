import React, { useState, useMemo, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  User,
  Quote,
  Award,
  Globe,
  Calendar,
  BookOpen,
  Star,
  SlidersHorizontal,
  ChevronDown,
  ArrowRight,
  TrendingUp,
  Search,
  RotateCcw
} from 'lucide-react';
import authorService from '../../services/authorService';
import bookService from '../../services/bookService';
import BookCard from '../../components/book/BookCard';

export default function AuthorDetailPage() {
  const { slug } = useParams();
  const [author, setAuthor] = useState(null);
  const [allAuthors, setAllAuthors] = useState([]);
  const [authorBooks, setAuthorBooks] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    setIsLoading(true);

    authorService.getAuthorBySlug(slug).then((res) => {
      const data = res?.data || res;
      if (data && isMounted) {
        const avatarUrl =
          data.avatarUrl ||
          data.avatar_url ||
          data.avatar ||
          'https://images.unsplash.com/photo-1544717305-2782549b5136?auto=format&fit=crop&w=300&q=80';
        const biography =
          data.biography || data.bio || 'Tác giả uy tín với nhiều tác phẩm được yêu thích.';
        setAuthor({
          id: data.id,
          name: data.name,
          slug: data.slug,
          avatar: avatarUrl,
          avatarUrl,
          nationality: data.nationality || 'Việt Nam',
          role: data.role || 'Tác giả',
          bio: biography,
          biography,
          birthYear: data.birthYear || data.birth_year || null,
          deathYear: data.deathYear || data.death_year || null,
          award: data.award || null,
          quote: data.quote || null,
          booksCount: data.booksCount ?? data.books_count ?? 0,
        });
      }
    }).catch((err) => {
      console.warn('Lỗi lấy tác giả:', err);
    });

    authorService.getAuthors().then((res) => {
      const list = res?.data || (Array.isArray(res) ? res : []);
      if (isMounted) {
        setAllAuthors(
          list.map((a) => {
            const avatarUrl =
              a.avatarUrl ||
              a.avatar_url ||
              a.avatar ||
              'https://images.unsplash.com/photo-1544717305-2782549b5136?auto=format&fit=crop&w=300&q=80';
            return {
              ...a,
              avatar: avatarUrl,
              avatarUrl,
              bio: a.biography || a.bio || '',
              biography: a.biography || a.bio || '',
              booksCount: a.booksCount ?? a.books_count ?? 0,
            };
          })
        );
      }
    }).catch(() => { });

    bookService.getBooks({ authorSlug: slug, size: 24 }).then((res) => {
      if (isMounted) {
        const list = res?.content || res?.data?.content || [];
        setAuthorBooks(list);
        setIsLoading(false);
      }
    }).catch(() => {
      if (isMounted) {
        setAuthorBooks([]);
        setIsLoading(false);
      }
    });

    return () => { isMounted = false; };
  }, [slug]);

  // State bộ lọc và sắp xếp
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedPriceRange, setSelectedPriceRange] = useState('all');
  const [sortBy, setSortBy] = useState('popular');
  const [isBioExpanded, setIsBioExpanded] = useState(false);

  // Danh sách thể loại duy nhất từ các sách của tác giả
  const availableCategories = useMemo(() => {
    const cats = new Map();
    authorBooks.forEach((b) => {
      if (b.categorySlug && b.categoryName) {
        cats.set(b.categorySlug, b.categoryName);
      }
    });
    return Array.from(cats.entries()).map(([cSlug, name]) => ({ slug: cSlug, name }));
  }, [authorBooks]);

  // Lọc và sắp xếp sách
  const filteredBooks = useMemo(() => {
    let result = [...authorBooks];

    // Lọc theo thể loại
    if (selectedCategory !== 'all') {
      result = result.filter((b) => b.categorySlug === selectedCategory);
    }

    // Lọc theo khoảng giá
    if (selectedPriceRange === 'under100') {
      result = result.filter((b) => b.salePrice < 100000);
    } else if (selectedPriceRange === '100to200') {
      result = result.filter((b) => b.salePrice >= 100000 && b.salePrice <= 200000);
    } else if (selectedPriceRange === 'over200') {
      result = result.filter((b) => b.salePrice > 200000);
    }

    // Sắp xếp
    if (sortBy === 'priceAsc') {
      result.sort((a, b) => a.salePrice - b.salePrice);
    } else if (sortBy === 'priceDesc') {
      result.sort((a, b) => b.salePrice - a.salePrice);
    } else if (sortBy === 'sold') {
      result.sort((a, b) => b.soldCount - a.soldCount);
    } else if (sortBy === 'newest') {
      result.sort((a, b) => b.publicationYear - a.publicationYear);
    } else {
      // 'popular'
      result.sort((a, b) => b.rating - a.rating);
    }

    return result;
  }, [authorBooks, selectedCategory, selectedPriceRange, sortBy]);

  // Các tác giả nổi bật khác
  const otherAuthors = useMemo(() => {
    if (!author) return [];
    return allAuthors.filter((a) => a.id !== author.id).slice(0, 4);
  }, [allAuthors, author]);

  // Thống kê tổng hợp
  const totalSoldCount = useMemo(() => {
    return authorBooks.reduce((sum, b) => sum + (b.soldCount || 0), 0);
  }, [authorBooks]);

  const averageRating = useMemo(() => {
    if (authorBooks.length === 0) return 5.0;
    const sum = authorBooks.reduce((acc, b) => acc + (b.rating || 5), 0);
    return (sum / authorBooks.length).toFixed(1);
  }, [authorBooks]);

  if (isLoading || !author) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-20 text-center space-y-3 font-sans">
        <div className="w-10 h-10 border-4 border-sky-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
        <p className="text-sm font-bold text-slate-700">Đang tải thông tin tác giả...</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 font-sans space-y-8">
      {/* 1. BREADCRUMBS */}
      <nav className="flex items-center gap-2 text-xs text-slate-500">
        <Link to="/" className="hover:text-sky-600 transition-colors">
          Trang chủ
        </Link>
        <span>/</span>
        <Link to="/authors" className="hover:text-sky-600 transition-colors">
          Tác giả
        </Link>
        <span>/</span>
        <span className="text-slate-800 font-semibold">{author.name}</span>
      </nav>

      {/* 2. HERO PROFILE TÁC GIẢ */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-6 sm:p-10 relative overflow-hidden">

        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start relative z-10">
          {/* Avatar tác giả */}
          <div className="md:col-span-3 flex flex-col items-center text-center">
            <div className="relative group">
              <img
                src={author.avatarUrl || author.avatar || 'https://images.unsplash.com/photo-1544717305-2782549b5136?auto=format&fit=crop&w=300&q=80'}
                alt={author.name}
                className="w-40 h-40 sm:w-48 sm:h-48 rounded-3xl object-cover shadow-lg border-4 border-white shadow-sky-900/10 group-hover:scale-105 transition-transform duration-300"
              />
              <div className="absolute -bottom-3 bg-sky-600 text-white text-[11px] font-bold px-3 py-1 rounded-full shadow-md flex items-center gap-1">
                <BookOpen className="w-3.5 h-3.5" />
                <span>{authorBooks.length} tác phẩm</span>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap justify-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1 px-3 py-1 bg-slate-100 text-slate-700 rounded-full font-medium">
                <Globe className="w-3.5 h-3.5 text-sky-600" />
                {author.nationality}
              </span>
              {author.birthYear && (
                <span className="inline-flex items-center gap-1 px-3 py-1 bg-slate-100 text-slate-700 rounded-full font-medium">
                  <Calendar className="w-3.5 h-3.5 text-amber-600" />
                  {author.birthYear} {author.deathYear ? `- ${author.deathYear}` : ''}
                </span>
              )}
            </div>
          </div>

          {/* Chi tiết tiểu sử & Trích dẫn */}
          <div className="md:col-span-9 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2.5">
                  <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                    {author.name}
                  </h1>
                  {author.award && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 text-xs font-bold border border-amber-200">
                      <Award className="w-3.5 h-3.5 text-amber-500" />
                      {author.award}
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-400 mt-0.5">
                  Tác giả sách được yêu thích hàng đầu tại BookStore
                </p>
              </div>

              {/* Quick KPI stats */}
              <div className="flex items-center gap-4 bg-slate-50 px-4 py-2.5 rounded-2xl border border-slate-100">
                <div className="text-center">
                  <span className="block text-xs font-bold text-slate-800 flex items-center justify-center gap-1">
                    <Star className="w-3.5 h-3.5 text-amber-400 fill-current" />
                    {averageRating}
                  </span>
                  <span className="text-[10px] text-slate-400">Đánh giá TB</span>
                </div>
                <div className="h-6 w-[1px] bg-slate-200"></div>
                <div className="text-center">
                  <span className="block text-xs font-bold text-slate-800">
                    {totalSoldCount.toLocaleString('vi-VN')}+
                  </span>
                  <span className="text-[10px] text-slate-400">Cuốn đã bán</span>
                </div>
              </div>
            </div>

            {/* Trích dẫn kinh điển */}
            {author.quote && (
              <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-50/80 to-amber-100/40 border border-amber-200/60 relative">
                <Quote className="w-6 h-6 text-amber-400 absolute top-3 left-3 opacity-40" />
                <p className="text-xs sm:text-sm italic text-amber-950 font-medium pl-6 leading-relaxed">
                  "{author.quote}"
                </p>
              </div>
            )}

            {/* Tiểu sử tác giả */}
            <div className="text-xs text-slate-600 leading-relaxed space-y-2">
              <p className={isBioExpanded ? '' : 'line-clamp-3'}>
                {author.bio}
              </p>
              {author.bio && author.bio.length > 200 && (
                <button
                  type="button"
                  onClick={() => setIsBioExpanded(!isBioExpanded)}
                  className="text-sky-600 font-bold hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  {isBioExpanded ? 'Thu gọn tiểu sử' : 'Đọc thêm tiểu sử tác giả'}
                  <ChevronDown className={`w-3.5 h-3.5 transition-transform ${isBioExpanded ? 'rotate-180' : ''}`} />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 3. KHU VỰC DANH SÁCH TÁC PHẨM & BỘ LỌC */}
      <div className="space-y-6">
        {/* Thanh công cụ lọc & sắp xếp */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-sky-600" />
            <h2 className="text-sm font-bold text-slate-800">
              Tác phẩm của {author.name} ({filteredBooks.length})
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs">
            {/* Lọc thể loại */}
            {availableCategories.length > 0 && (
              <div className="flex items-center gap-1.5">
                <span className="text-slate-400">Thể loại:</span>
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-700 outline-none focus:border-sky-500 cursor-pointer"
                >
                  <option value="all">Tất cả thể loại</option>
                  {availableCategories.map((c) => (
                    <option key={c.slug} value={c.slug}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Lọc giá */}
            <div className="flex items-center gap-1.5">
              <span className="text-slate-400">Khoảng giá:</span>
              <select
                value={selectedPriceRange}
                onChange={(e) => setSelectedPriceRange(e.target.value)}
                className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-700 outline-none focus:border-sky-500 cursor-pointer"
              >
                <option value="all">Tất cả giá</option>
                <option value="under100">Dưới 100.000đ</option>
                <option value="100to200">100.000đ - 200.000đ</option>
                <option value="over200">Trên 200.000đ</option>
              </select>
            </div>

            {/* Sắp xếp */}
            <div className="flex items-center gap-1.5">
              <span className="text-slate-400">Sắp xếp:</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-700 outline-none focus:border-sky-500 cursor-pointer"
              >
                <option value="popular">Đánh giá cao nhất</option>
                <option value="sold">Bán chạy nhất</option>
                <option value="newest">Mới nhất</option>
                <option value="priceAsc">Giá thấp đến cao</option>
                <option value="priceDesc">Giá cao đến thấp</option>
              </select>
            </div>

            {(selectedCategory !== 'all' || selectedPriceRange !== 'all') && (
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('all');
                  setSelectedPriceRange('all');
                }}
                className="text-rose-600 hover:underline font-bold flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Xóa bộ lọc
              </button>
            )}
          </div>
        </div>

        {/* Lưới sách */}
        {filteredBooks.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {filteredBooks.map((b) => (
              <BookCard key={b.id} book={b} />
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-3xl border border-slate-200/80 p-12 text-center space-y-3">
            <BookOpen className="w-12 h-12 text-slate-300 mx-auto" />
            <h3 className="text-sm font-bold text-slate-700">
              Không tìm thấy tác phẩm phù hợp với bộ lọc
            </h3>
            <p className="text-xs text-slate-400">
              Vui lòng thử đặt lại bộ lọc để xem đầy đủ sách của tác giả {author.name}.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('all');
                setSelectedPriceRange('all');
              }}
              className="px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold rounded-xl transition-colors inline-flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Xem tất cả sách
            </button>
          </div>
        )}
      </div>

      {/* 4. CÁC TÁC GIẢ NỔI BẬT KHÁC */}
      <div className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-8 space-y-6 shadow-sm">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Khám Phá Thêm Tác Giả Được Độc Giả Yêu Thích
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Những ngòi bút tài hoa truyền cảm hứng cho hàng triệu độc giả
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {otherAuthors.map((other) => (
            <Link
              key={other.id}
              to={`/authors/${other.slug}`}
              className="p-4 rounded-2xl border border-slate-100 hover:border-sky-300 hover:shadow-md transition-all flex flex-col items-center text-center group bg-slate-50/50 hover:bg-white"
            >
              <img
                src={
                  other.avatar ||
                  other.avatarUrl ||
                  'https://images.unsplash.com/photo-1544717305-2782549b5136?auto=format&fit=crop&w=300&q=80'
                }
                alt={other.name}
                className="w-16 h-16 rounded-full object-cover shadow-sm group-hover:scale-105 transition-transform border border-slate-200"
              />
              <h4 className="text-xs font-bold text-slate-800 mt-3 group-hover:text-sky-600 transition-colors">
                {other.name}
              </h4>
              <span className="text-[11px] text-slate-400 mt-0.5">
                {other.nationality}
              </span>
              <span className="text-[10px] text-sky-600 font-bold mt-2 flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                Xem tác phẩm &rarr;
              </span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
