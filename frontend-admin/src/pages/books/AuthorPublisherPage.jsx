import React, { useState, useEffect } from 'react';
import {
  Users,
  Building2,
  Plus,
  Search,
  Edit3,
  Trash2,
  ExternalLink,
  BookOpen,
  CheckCircle2,
  Globe,
  FileText,
  X,
  Check,
  UserPlus,
  Loader2
} from 'lucide-react';
import adminService from '../../services/adminService';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { usePopup } from '../../context/PopupContext';

const generateSlug = (text) => {
  if (!text) return '';
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
};

export default function AuthorPublisherPage({ initialTab = 'authors' }) {
  const { user } = useAdminAuth();
  const isAdmin = user?.role === 'admin';
  const { confirm: popupConfirm, warning: popupWarning, error: popupError } = usePopup();
  const [activeTab, setActiveTab] = useState(initialTab); // 'authors' | 'publishers'

  // Authors State
  const [authors, setAuthors] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [authorSearch, setAuthorSearch] = useState('');
  const [isAuthorModalOpen, setIsAuthorModalOpen] = useState(false);
  const [editingAuthor, setEditingAuthor] = useState(null);
  const [isSlugManual, setIsSlugManual] = useState(false);
  const [authorFormData, setAuthorFormData] = useState({
    name: '',
    slug: '',
    nationality: 'Việt Nam',
    avatar: '',
    biography: '',
  });

  // Publishers State
  const [publishers, setPublishers] = useState([]);
  const [publisherSearch, setPublisherSearch] = useState('');
  const [isPublisherModalOpen, setIsPublisherModalOpen] = useState(false);
  const [editingPublisher, setEditingPublisher] = useState(null);
  const [publisherFormData, setPublisherFormData] = useState({
    name: '',
    code: '',
    website: '',
    description: '',
  });

  const loadData = async () => {
    try {
      setIsLoading(true);
      const [authorsRes, pubsRes] = await Promise.all([
        adminService.getAuthors(),
        adminService.getPublishers(),
      ]);
      const aList = authorsRes?.data || (Array.isArray(authorsRes) ? authorsRes : []);
      const pList = pubsRes?.data || (Array.isArray(pubsRes) ? pubsRes : []);

      setAuthors(aList.map((a) => ({
        id: a.id,
        name: a.name,
        slug: a.slug,
        nationality: a.nationality || 'Việt Nam',
        avatar: a.avatar_url || a.avatarUrl || a.avatar || 'https://images.unsplash.com/photo-1544717305-2782549b5136?auto=format&fit=crop&w=150&q=80',
        booksCount: a.books_count ?? a.booksCount ?? 0,
        biography: a.biography || 'Chưa cập nhật tiểu sử',
      })));

      setPublishers(pList.map((p) => ({
        id: p.id,
        name: p.name,
        code: p.code || 'NXB',
        slug: p.code ? p.code.toLowerCase() : `pub-${p.id}`,
        logoUrl: p.logo_url || p.logoUrl || 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&w=150&q=80',
        booksCount: p.books_count ?? p.booksCount ?? 0,
        description: p.description || 'Chưa cập nhật mô tả',
        website: p.website || '',
      })));
    } catch (err) {
      console.warn('Lỗi khi tải dữ liệu Tác giả / NXB:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Toast alert
  const [toastMessage, setToastMessage] = useState(null);
  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // ==========================================
  // THAO TÁC TÁC GIẢ (AUTHORS)
  // ==========================================
  const filteredAuthors = authors.filter(
    (a) =>
      a.name.toLowerCase().includes(authorSearch.toLowerCase().trim()) ||
      (a.nationality && a.nationality.toLowerCase().includes(authorSearch.toLowerCase().trim()))
  );

  const handleOpenAuthorModal = (author = null) => {
    setEditingAuthor(author);
    if (author) {
      setIsSlugManual(true);
      setAuthorFormData({
        name: author.name,
        slug: author.slug || generateSlug(author.name),
        nationality: author.nationality || 'Việt Nam',
        avatar: author.avatar || '',
        biography: author.biography || '',
      });
    } else {
      setIsSlugManual(false);
      setAuthorFormData({
        name: '',
        slug: '',
        nationality: 'Việt Nam',
        avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80',
        biography: '',
      });
    }
    setIsAuthorModalOpen(true);
  };

  const handleSubmitAuthor = async (e) => {
    e.preventDefault();
    if (!authorFormData.name.trim()) {
      popupWarning('Vui lòng nhập tên tác giả!', 'Thiếu Thông Tin');
      return;
    }

    const finalSlug = (authorFormData.slug || '').trim() || generateSlug(authorFormData.name);
    const payload = {
      name: authorFormData.name.trim(),
      slug: finalSlug,
      nationality: authorFormData.nationality.trim(),
      avatarUrl: authorFormData.avatar.trim() || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80',
      biography: authorFormData.biography.trim(),
    };

    try {
      if (editingAuthor) {
        await adminService.updateAuthor(editingAuthor.id, payload);
        showToast(`Đã cập nhật tác giả: ${payload.name}!`);
      } else {
        await adminService.createAuthor(payload);
        showToast(`Đã thêm tác giả mới: ${payload.name}!`);
      }
      setIsAuthorModalOpen(false);
      await loadData();
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Không thể lưu tác giả lúc này. Vui lòng kiểm tra lại thông tin.';
      popupError(msg, 'Lỗi Thao Tác');
    }
  };

  const handleDeleteAuthor = async (author) => {
    const isConfirmed = await popupConfirm(`Bạn có chắc chắn muốn xóa tác giả "${author.name}"?`, 'Xác Nhận Xóa');
    if (!isConfirmed) return;

    try {
      await adminService.deleteAuthor(author.id);
      showToast(`Đã xóa tác giả "${author.name}"!`);
      await loadData();
    } catch (err) {
      popupError('Không thể xóa tác giả lúc này do có ràng buộc dữ liệu sách.', 'Lỗi Thao Tác');
    }
  };

  // ==========================================
  // THAO TÁC NHÀ XUẤT BẢN (PUBLISHERS)
  // ==========================================
  const filteredPublishers = publishers.filter(
    (p) =>
      p.name.toLowerCase().includes(publisherSearch.toLowerCase().trim()) ||
      (p.code && p.code.toLowerCase().includes(publisherSearch.toLowerCase().trim()))
  );

  const handleOpenPublisherModal = (publisher = null) => {
    setEditingPublisher(publisher);
    if (publisher) {
      setPublisherFormData({
        name: publisher.name,
        code: publisher.code || '',
        website: publisher.website || '',
        description: publisher.description || '',
      });
    } else {
      setPublisherFormData({
        name: '',
        code: '',
        website: 'https://',
        description: '',
      });
    }
    setIsPublisherModalOpen(true);
  };

  const handleSubmitPublisher = async (e) => {
    e.preventDefault();
    if (!publisherFormData.name.trim()) {
      popupWarning('Vui lòng nhập tên Nhà xuất bản!', 'Thiếu Thông Tin');
      return;
    }

    const code = publisherFormData.code.toUpperCase().trim() || publisherFormData.name.slice(0, 6).toUpperCase();
    const payload = {
      name: publisherFormData.name.trim(),
      code,
      website: publisherFormData.website.trim(),
      description: publisherFormData.description.trim(),
    };

    try {
      if (editingPublisher) {
        await adminService.updatePublisher(editingPublisher.id, payload);
        showToast(`Đã cập nhật Nhà xuất bản: ${payload.name}!`);
      } else {
        await adminService.createPublisher(payload);
        showToast(`Đã thêm Nhà xuất bản mới: ${payload.name}!`);
      }
      setIsPublisherModalOpen(false);
      await loadData();
    } catch (err) {
      popupError('Không thể lưu Nhà xuất bản lúc này. Vui lòng thử lại sau.', 'Lỗi Thao Tác');
    }
  };

  const handleDeletePublisher = async (pub) => {
    const isConfirmed = await popupConfirm(`Bạn có chắc muốn xóa Nhà xuất bản "${pub.name}"?`, 'Xác Nhận Xóa');
    if (!isConfirmed) return;

    try {
      await adminService.deletePublisher(pub.id);
      showToast(`Đã xóa NXB "${pub.name}"!`);
      await loadData();
    } catch (err) {
      popupError('Không thể xóa Nhà xuất bản lúc này do có ràng buộc dữ liệu sách.', 'Lỗi Thao Tác');
    }
  };

  return (
    <div className="space-y-6 font-sans">
      {/* Toast Alert */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white text-xs font-bold px-4 py-3 rounded-2xl shadow-2xl flex items-center gap-2 border border-slate-700 animate-in fade-in duration-200">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* ========================================================= */}
      {/* 1. HEADER & CHUYỂN TAB TÁC GIẢ / NHÀ XUẤT BẢN */}
      {/* ========================================================= */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
            Quản Lý Đối Tác Xuất Bản & Tác Quyền
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Quản lý danh sách tác giả và các nhà xuất bản đối tác
          </p>
        </div>

        {/* Nút thêm mới theo Tab hiện tại */}
        {activeTab === 'authors' ? (
          <button
            type="button"
            onClick={() => handleOpenAuthorModal(null)}
            className="px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs shadow-sm shadow-sky-600/20 transition-all flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
          >
            <UserPlus className="w-4 h-4" />
            <span>Thêm Tác Giả Mới</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => handleOpenPublisherModal(null)}
            className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-sm shadow-indigo-600/20 transition-all flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" />
            <span>Thêm Nhà Xuất Bản Mới</span>
          </button>
        )}
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200">
        <button
          type="button"
          onClick={() => setActiveTab('authors')}
          className={`pb-3 px-4 font-bold text-sm transition-all border-b-2 flex items-center gap-2 cursor-pointer ${
            activeTab === 'authors'
              ? 'border-sky-600 text-sky-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>Danh Sách Tác Giả ({authors.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('publishers')}
          className={`pb-3 px-4 font-bold text-sm transition-all border-b-2 flex items-center gap-2 cursor-pointer ${
            activeTab === 'publishers'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Building2 className="w-4 h-4" />
          <span>Danh Sách Nhà Xuất Bản ({publishers.length})</span>
        </button>
      </div>

      {/* ========================================================= */}
      {/* TAB 1: DANH SÁCH TÁC GIẢ (AUTHORS) */}
      {/* ========================================================= */}
      {activeTab === 'authors' && (
        <div className="space-y-4 animate-in fade-in duration-150">
          {/* Search bar */}
          <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-xs flex items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={authorSearch}
                onChange={(e) => setAuthorSearch(e.target.value)}
                placeholder="Tìm tác giả theo họ tên, quốc tịch..."
                className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm focus:border-sky-500 focus:outline-hidden"
              />
            </div>
            <span className="text-xs font-bold text-slate-400">
              Hiển thị {filteredAuthors.length} tác giả
            </span>
          </div>

          {/* Grid tác giả */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {filteredAuthors.map((author) => (
              <div
                key={author.id}
                className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-2xs hover:shadow-md transition-all flex flex-col justify-between group"
              >
                <div>
                  <div className="flex items-center gap-3.5 mb-3">
                    <img
                      src={author.avatar}
                      alt={author.name}
                      className="w-14 h-14 rounded-2xl object-cover border border-slate-200 shadow-xs flex-shrink-0"
                      onError={(e) => {
                        e.target.src = 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80';
                      }}
                    />
                    <div className="min-w-0">
                      <h3 className="font-bold text-slate-900 text-sm truncate" title={author.name}>
                        {author.name}
                      </h3>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Quốc tịch: <strong className="text-slate-600">{author.nationality || 'N/A'}</strong>
                      </p>
                      <span className="inline-block mt-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-sky-50 text-sky-700">
                        {author.booksCount || 0} đầu sách
                      </span>
                    </div>
                  </div>

                  <p className="text-xs text-slate-500 line-clamp-3 leading-relaxed mb-4">
                    {author.biography}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => handleOpenAuthorModal(author)}
                    className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-indigo-600 hover:border-indigo-300 transition-colors cursor-pointer"
                    title="Chỉnh sửa tác giả"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => handleDeleteAuthor(author)}
                      className="p-1.5 rounded-lg border border-slate-200 text-slate-400 hover:text-rose-600 hover:border-rose-300 transition-colors cursor-pointer"
                      title="Xóa tác giả"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 2: DANH SÁCH NHÀ XUẤT BẢN (PUBLISHERS) */}
      {/* ========================================================= */}
      {activeTab === 'publishers' && (
        <div className="space-y-4 animate-in fade-in duration-150">
          {/* Search bar */}
          <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-xs flex items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={publisherSearch}
                onChange={(e) => setPublisherSearch(e.target.value)}
                placeholder="Tìm Nhà xuất bản theo tên, mã code..."
                className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm focus:border-indigo-500 focus:outline-hidden"
              />
            </div>
            <span className="text-xs font-bold text-slate-400">
              Hiển thị {filteredPublishers.length} NXB
            </span>
          </div>

          {/* Table Nhà Xuất Bản */}
          <div className="rounded-2xl bg-white border border-slate-200/90 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50/70 text-slate-500 font-bold border-b border-slate-100 uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="py-3 px-4">Tên Nhà Xuất Bản</th>
                    <th className="py-3 px-4">Mã Code</th>
                    <th className="py-3 px-4">Website Chính Thức</th>
                    <th className="py-3 px-4">Số Đầu Sách</th>
                    <th className="py-3 px-4 min-w-[200px]">Mô Tả Tóm Tắt</th>
                    <th className="py-3 px-4 text-right">Thao Tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {filteredPublishers.map((pub) => (
                    <tr key={pub.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 px-4 font-bold text-slate-900 text-sm">
                        {pub.name}
                      </td>
                      <td className="py-3.5 px-4 font-mono font-bold text-indigo-700">
                        <span className="bg-indigo-50 px-2 py-0.5 rounded-md border border-indigo-200/60">
                          {pub.code}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        {pub.website ? (
                          <a
                            href={pub.website}
                            target="_blank"
                            rel="noreferrer"
                            className="text-sky-600 font-bold hover:underline inline-flex items-center gap-1"
                          >
                            <span>{pub.website.replace('https://', '')}</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        ) : (
                          <span className="text-slate-400">Chưa cập nhật</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="font-bold text-slate-800 bg-slate-100 px-2 py-0.5 rounded-full text-[11px]">
                          {pub.booksCount || 0} sách
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-slate-500 max-w-sm truncate" title={pub.description}>
                        {pub.description}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleOpenPublisherModal(pub)}
                            className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-indigo-600 hover:border-indigo-300 transition-colors cursor-pointer"
                            title="Sửa Nhà xuất bản"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          {isAdmin && (
                            <button
                              type="button"
                              onClick={() => handleDeletePublisher(pub)}
                              className="p-1.5 rounded-lg border border-slate-200 text-slate-400 hover:text-rose-600 hover:border-rose-300 transition-colors cursor-pointer"
                              title="Xóa Nhà xuất bản"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 3. MODAL THÊM / SỬA TÁC GIẢ */}
      {/* ========================================================= */}
      {isAuthorModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-100 overflow-hidden font-sans">
            <div className="px-6 py-4.5 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-sky-600 text-white">
                  <Users className="w-5 h-5" />
                </div>
                <h3 className="text-base font-black text-slate-900">
                  {editingAuthor ? 'Chỉnh Sửa Tác Giả' : 'Thêm Tác Giả Mới'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsAuthorModalOpen(false)}
                className="p-1.5 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitAuthor} className="p-6 space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Họ Và Tên Tác Giả <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={authorFormData.name}
                  onChange={(e) => {
                    const nextName = e.target.value;
                    setAuthorFormData((prev) => ({
                      ...prev,
                      name: nextName,
                      slug: isSlugManual ? prev.slug : generateSlug(nextName),
                    }));
                  }}
                  placeholder="Vd: Nguyễn Nhật Ánh"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:border-sky-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Slug (Đường dẫn tĩnh) <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={authorFormData.slug}
                  onChange={(e) => {
                    setIsSlugManual(true);
                    setAuthorFormData({ ...authorFormData, slug: e.target.value });
                  }}
                  placeholder="vd: nguyen-nhat-anh (tự động tạo theo tên)"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 font-mono text-xs focus:border-sky-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Quốc Tịch
                </label>
                <input
                  type="text"
                  value={authorFormData.nationality}
                  onChange={(e) => setAuthorFormData({ ...authorFormData, nationality: e.target.value })}
                  placeholder="Việt Nam, Hoa Kỳ, Nhật Bản..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-sky-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Đường Dẫn Ảnh Đại Diện (Avatar URL)
                </label>
                <input
                  type="url"
                  value={authorFormData.avatar}
                  onChange={(e) => setAuthorFormData({ ...authorFormData, avatar: e.target.value })}
                  placeholder="https://images.unsplash.com/photo-..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-sky-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Tiểu Sử Tóm Tắt (Biography)
                </label>
                <textarea
                  rows={4}
                  value={authorFormData.biography}
                  onChange={(e) => setAuthorFormData({ ...authorFormData, biography: e.target.value })}
                  placeholder="Tóm tắt sự nghiệp văn chương, giải thưởng và phong cách sáng tác..."
                  className="w-full p-3 rounded-xl border border-slate-200 focus:border-sky-500 focus:outline-hidden leading-relaxed"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAuthorModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 font-bold cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold cursor-pointer shadow-xs"
                >
                  {editingAuthor ? 'Lưu Thay Đổi' : 'Thêm Tác Giả'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 4. MODAL THÊM / SỬA NHÀ XUẤT BẢN */}
      {/* ========================================================= */}
      {isPublisherModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-100 overflow-hidden font-sans">
            <div className="px-6 py-4.5 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-indigo-600 text-white">
                  <Building2 className="w-5 h-5" />
                </div>
                <h3 className="text-base font-black text-slate-900">
                  {editingPublisher ? 'Chỉnh Sửa Nhà Xuất Bản' : 'Thêm Nhà Xuất Bản Mới'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsPublisherModalOpen(false)}
                className="p-1.5 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitPublisher} className="p-6 space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Tên Nhà Xuất Bản <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={publisherFormData.name}
                  onChange={(e) => setPublisherFormData({ ...publisherFormData, name: e.target.value })}
                  placeholder="Vd: NXB Trẻ"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:border-indigo-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Mã Viết Tắt (Code)
                </label>
                <input
                  type="text"
                  value={publisherFormData.code}
                  onChange={(e) => setPublisherFormData({ ...publisherFormData, code: e.target.value.toUpperCase() })}
                  placeholder="Vd: NXBTRE"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 font-mono font-bold focus:border-indigo-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Website Chính Thức
                </label>
                <input
                  type="url"
                  value={publisherFormData.website}
                  onChange={(e) => setPublisherFormData({ ...publisherFormData, website: e.target.value })}
                  placeholder="https://nxbtre.com.vn"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-indigo-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Mô Tả / Giới Thiệu
                </label>
                <textarea
                  rows={4}
                  value={publisherFormData.description}
                  onChange={(e) => setPublisherFormData({ ...publisherFormData, description: e.target.value })}
                  placeholder="Giới thiệu sứ mệnh, các dòng sách tiêu biểu..."
                  className="w-full p-3 rounded-xl border border-slate-200 focus:border-indigo-500 focus:outline-hidden leading-relaxed"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsPublisherModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 font-bold cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold cursor-pointer shadow-xs"
                >
                  {editingPublisher ? 'Lưu Thay Đổi' : 'Thêm NXB'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
