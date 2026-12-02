import React, { useState, useEffect } from 'react';
import {
  X,
  BookOpen,
  FileText,
  Image as ImageIcon,
  Check,
  AlertCircle,
  Plus,
  Trash2,
  Star,
  ExternalLink,
  Layers,
  Sparkles,
  DollarSign,
  Package,
  Calendar,
  Weight,
  Maximize2
} from 'lucide-react';
import adminService from '../../services/adminService';
import { usePopup } from '../../context/PopupContext';

export default function BookFormModal({
  isOpen,
  onClose,
  bookToEdit,
  onSave,
  categoriesTree = [],
  authorsList = [],
  publishersList = [],
}) {
  const activePublishers = publishersList || [];
  const activeAuthors = authorsList || [];
  const activeCategoriesTree = categoriesTree || [];
  const { error: popupError } = usePopup();

  const [activeTab, setActiveTab] = useState('general'); // 'general' | 'attributes' | 'media'
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form State
  const [formData, setFormData] = useState({
    title: '',
    sku: '',
    isbn: '',
    publisherId: '',
    authorIds: [],
    categoryIds: [],
    originalPrice: '',
    salePrice: '',
    costPrice: '',
    stockQuantity: '',
    status: 'published',
    pages: '',
    coverType: 'paperback',
    dimensions: '14 x 20.5 cm',
    weight: '350',
    publicationYear: new Date().getFullYear().toString(),
    description: '',
    previewFileUrl: '',
    previewContent: '',
    images: [],
  });

  const [newImageUrl, setNewImageUrl] = useState('');
  const [errors, setErrors] = useState({});

  // Reset or fill form when opening
  useEffect(() => {
    if (isOpen) {
      if (bookToEdit) {
        setFormData({
          title: bookToEdit.title || '',
          sku: bookToEdit.sku || '',
          isbn: bookToEdit.isbn || '',
          publisherId: bookToEdit.publisherId ? bookToEdit.publisherId.toString() : '',
          authorIds: bookToEdit.authorIds || [],
          categoryIds: bookToEdit.categoryIds || [],
          originalPrice: bookToEdit.originalPrice ? bookToEdit.originalPrice.toString() : '',
          salePrice: bookToEdit.salePrice ? bookToEdit.salePrice.toString() : '',
          costPrice: bookToEdit.costPrice !== undefined && bookToEdit.costPrice !== null ? bookToEdit.costPrice.toString() : '0',
          stockQuantity: bookToEdit.stockQuantity !== undefined ? bookToEdit.stockQuantity.toString() : '0',
          status: bookToEdit.status || 'published',
          pages: bookToEdit.pages ? bookToEdit.pages.toString() : '',
          coverType: bookToEdit.coverType || 'paperback',
          dimensions: bookToEdit.dimensions || '14 x 20.5 cm',
          weight: bookToEdit.weight ? bookToEdit.weight.toString() : '350',
          publicationYear: bookToEdit.publicationYear ? bookToEdit.publicationYear.toString() : '2024',
          description: bookToEdit.description || '',
          previewFileUrl: bookToEdit.previewFileUrl || '',
          previewContent: bookToEdit.previewContent || '',
          images: bookToEdit.images && bookToEdit.images.length > 0
            ? bookToEdit.images.map((img, idx) => ({
                id: img.id || Date.now() + idx,
                imageUrl: img.image_url || img.imageUrl || bookToEdit.thumbnail,
                isPrimary: !!(img.is_primary ?? img.isPrimary),
                sortOrder: img.sort_order ?? img.sortOrder ?? idx + 1,
              }))
            : [
                {
                  id: Date.now(),
                  imageUrl: bookToEdit.thumbnail || 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&w=400&q=80',
                  isPrimary: true,
                  sortOrder: 1,
                },
              ],
        });
      } else {
        // Tạo mới
        const randomSku = `BOK-${Math.floor(1000 + Math.random() * 9000)}`;
        setFormData({
          title: '',
          sku: randomSku,
          isbn: '978604' + Math.floor(1000000 + Math.random() * 9000000),
          publisherId: '1',
          authorIds: [1],
          categoryIds: [101],
          originalPrice: '120000',
          salePrice: '99000',
          costPrice: '60000',
          stockQuantity: '50',
          status: 'published',
          pages: '280',
          coverType: 'paperback',
          dimensions: '14 x 20.5 cm',
          weight: '350',
          publicationYear: '2024',
          description: 'Mô tả chi tiết nội dung cuốn sách và những bài học đắt giá dành cho độc giả yêu thích thể loại này...',
          previewFileUrl: 'https://example.com/previews/preview-doc-thu.pdf',
          previewContent: 'Chương 1: Khởi đầu hành trình mới và những khám phá tri thức vượt thời gian...',
          images: [
            {
              id: Date.now(),
              imageUrl: 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&w=400&q=80',
              isPrimary: true,
              sortOrder: 1,
            },
          ],
        });
      }
      setErrors({});
      setActiveTab('general');
    }
  }, [isOpen, bookToEdit]);

  if (!isOpen) return null;

  // Tính discount %
  const orig = parseFloat(formData.originalPrice) || 0;
  const sale = parseFloat(formData.salePrice) || 0;
  const discountPercent = orig > 0 && sale < orig ? Math.round(((orig - sale) / orig) * 100) : 0;

  // Toggle Author selection
  const handleToggleAuthor = (authorId) => {
    setFormData((prev) => {
      const exists = prev.authorIds.includes(authorId);
      const updated = exists ? prev.authorIds.filter((id) => id !== authorId) : [...prev.authorIds, authorId];
      return { ...prev, authorIds: updated };
    });
  };

  // Toggle Category selection
  const handleToggleCategory = (catId) => {
    setFormData((prev) => {
      const exists = prev.categoryIds.includes(catId);
      const updated = exists ? prev.categoryIds.filter((id) => id !== catId) : [...prev.categoryIds, catId];
      return { ...prev, categoryIds: updated };
    });
  };

  // Add Image URL
  const handleAddImage = () => {
    if (!newImageUrl.trim()) return;
    const newImg = {
      id: Date.now(),
      imageUrl: newImageUrl.trim(),
      isPrimary: formData.images.length === 0,
      sortOrder: formData.images.length + 1,
    };
    setFormData((prev) => ({
      ...prev,
      images: [...prev.images, newImg],
    }));
    setNewImageUrl('');
  };

  // Set Primary Image
  const handleSetPrimaryImage = (imgId) => {
    setFormData((prev) => ({
      ...prev,
      images: prev.images.map((img) => ({
        ...img,
        isPrimary: img.id === imgId,
      })),
    }));
  };

  // Remove Image
  const handleRemoveImage = (imgId) => {
    setFormData((prev) => {
      const filtered = prev.images.filter((img) => img.id !== imgId);
      // Nếu xóa trúng ảnh chính, gán ảnh đầu tiên làm ảnh chính
      if (filtered.length > 0 && !filtered.some((img) => img.isPrimary)) {
        filtered[0].isPrimary = true;
      }
      return { ...prev, images: filtered };
    });
  };

  // VALIDATION FORM TOÀN DIỆN
  const validateForm = () => {
    const errs = {};

    // Tab 1: General
    if (!formData.title.trim()) {
      errs.title = 'Vui lòng nhập tiêu đề sách';
    } else if (formData.title.trim().length < 3) {
      errs.title = 'Tiêu đề sách phải có ít nhất 3 ký tự';
    }

    if (!formData.sku.trim()) {
      errs.sku = 'Mã SKU không được để trống';
    } else if (/\s/.test(formData.sku)) {
      errs.sku = 'Mã SKU không được chứa khoảng trắng';
    }

    if (!formData.isbn.trim()) {
      errs.isbn = 'Mã ISBN không được để trống';
    } else if (!/^[0-9-]{10,17}$/.test(formData.isbn.trim())) {
      errs.isbn = 'Mã ISBN phải gồm 10 hoặc 13 chữ số';
    }

    if (!formData.publisherId) {
      errs.publisherId = 'Vui lòng chọn Nhà xuất bản';
    }

    if (formData.authorIds.length === 0) {
      errs.authorIds = 'Vui lòng chọn ít nhất 1 Tác giả';
    }

    if (formData.categoryIds.length === 0) {
      errs.categoryIds = 'Vui lòng chọn ít nhất 1 Thể loại sách';
    }

    const origPriceNum = parseFloat(formData.originalPrice);
    if (!formData.originalPrice || isNaN(origPriceNum) || origPriceNum <= 0) {
      errs.originalPrice = 'Giá bìa phải lớn hơn 0 đ';
    }

    const salePriceNum = parseFloat(formData.salePrice);
    if (!formData.salePrice || isNaN(salePriceNum) || salePriceNum <= 0) {
      errs.salePrice = 'Giá bán phải lớn hơn 0 đ';
    } else if (salePriceNum > origPriceNum) {
      errs.salePrice = 'Giá bán khuyến mãi không được lớn hơn giá bìa';
    }

    const stockNum = parseInt(formData.stockQuantity, 10);
    if (formData.costPrice !== '') {
      const costPriceNum = parseFloat(formData.costPrice);
      if (isNaN(costPriceNum) || costPriceNum < 0) {
        errs.costPrice = 'Giá vốn phải là số ≥ 0';
      }
    }
    if (formData.stockQuantity === '' || isNaN(stockNum) || stockNum < 0) {
      errs.stockQuantity = 'Số lượng tồn kho phải là số nguyên ≥ 0';
    }

    // Tab 2: Attributes
    if (formData.pages) {
      const p = parseInt(formData.pages, 10);
      if (isNaN(p) || p <= 0) {
        errs.pages = 'Số trang phải là số dương';
      }
    }

    if (formData.weight) {
      const w = parseInt(formData.weight, 10);
      if (isNaN(w) || w <= 0) {
        errs.weight = 'Khối lượng phải là số dương (gram)';
      }
    }

    if (formData.publicationYear) {
      const y = parseInt(formData.publicationYear, 10);
      const currentYear = new Date().getFullYear();
      if (isNaN(y) || y < 1900 || y > currentYear + 2) {
        errs.publicationYear = `Năm xuất bản không hợp lệ (1900 - ${currentYear + 2})`;
      }
    }

    if (!formData.description.trim()) {
      errs.description = 'Vui lòng nhập mô tả tóm tắt nội dung sách';
    } else if (formData.description.trim().length < 20) {
      errs.description = 'Mô tả sách phải có ít nhất 20 ký tự';
    }

    // Tab 3: Media
    if (formData.images.length === 0) {
      errs.images = 'Cần ít nhất 1 hình ảnh minh họa cho cuốn sách';
    } else if (!formData.images.some((img) => img.isPrimary)) {
      errs.images = 'Vui lòng chọn 1 ảnh làm ảnh đại diện chính (Primary)';
    }

    setErrors(errs);
    return errs;
  };

  // Đếm lỗi theo Tab
  const generalErrorKeys = ['title', 'sku', 'isbn', 'publisherId', 'authorIds', 'categoryIds', 'originalPrice', 'salePrice', 'costPrice', 'stockQuantity'];
  const attributeErrorKeys = ['pages', 'weight', 'publicationYear', 'description'];
  const mediaErrorKeys = ['images'];

  const generalErrorCount = Object.keys(errors).filter((k) => generalErrorKeys.includes(k)).length;
  const attributeErrorCount = Object.keys(errors).filter((k) => attributeErrorKeys.includes(k)).length;
  const mediaErrorCount = Object.keys(errors).filter((k) => mediaErrorKeys.includes(k)).length;

  // Xử lý Submit
  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationErrors = validateForm();
    if (Object.keys(validationErrors).length > 0) {
      // Tự động nhảy sang tab đầu tiên có lỗi
      if (Object.keys(validationErrors).some((k) => generalErrorKeys.includes(k))) {
        setActiveTab('general');
      } else if (Object.keys(validationErrors).some((k) => attributeErrorKeys.includes(k))) {
        setActiveTab('attributes');
      } else if (Object.keys(validationErrors).some((k) => mediaErrorKeys.includes(k))) {
        setActiveTab('media');
      }
      return;
    }

    setIsSubmitting(true);
    try {
      // Tìm tên Publisher, Authors, Categories
      const selectedPublisher = activePublishers.find((p) => p.id.toString() === formData.publisherId.toString());
      const selectedAuthors = activeAuthors.filter((a) => formData.authorIds.includes(a.id)).map((a) => a.name);

      const allCatChildren = activeCategoriesTree.flatMap((c) => c.children || [c]);
      const selectedCategories = allCatChildren
        .filter((c) => formData.categoryIds.includes(c.id))
        .map((c) => c.name);

      const primaryImg = formData.images.find((img) => img.isPrimary)?.imageUrl || formData.images[0]?.imageUrl || '';

      const bookPayload = {
        title: formData.title.trim(),
        slug: formData.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, ''),
        sku: formData.sku.trim().toUpperCase(),
        isbn: formData.isbn.trim(),
        publisherId: parseInt(formData.publisherId, 10),
        originalPrice: parseFloat(formData.originalPrice),
        salePrice: parseFloat(formData.salePrice),
        costPrice: formData.costPrice !== '' ? parseFloat(formData.costPrice) : 0,
        stockQuantity: parseInt(formData.stockQuantity, 10) || 0,
        status: parseInt(formData.stockQuantity, 10) === 0 ? 'out_of_stock' : formData.status,
        pages: formData.pages ? parseInt(formData.pages, 10) : 0,
        coverType: formData.coverType,
        dimensions: formData.dimensions.trim(),
        weight: formData.weight ? parseInt(formData.weight, 10) : 300,
        publicationYear: formData.publicationYear ? parseInt(formData.publicationYear, 10) : 2024,
        description: formData.description.trim(),
        previewFileUrl: formData.previewFileUrl ? formData.previewFileUrl.trim() : null,
        previewContent: formData.previewContent ? formData.previewContent.trim() : null,
        categoryIds: formData.categoryIds,
        authorIds: formData.authorIds,
        images: formData.images.map((img, idx) => ({
          imageUrl: img.image_url || img.imageUrl,
          isPrimary: !!(img.is_primary ?? img.isPrimary),
          sortOrder: img.sort_order ?? img.sortOrder ?? idx + 1,
        })),
      };

      let res;
      if (bookToEdit && bookToEdit.id) {
        res = await adminService.updateBook(bookToEdit.id, bookPayload);
      } else {
        res = await adminService.createBook(bookPayload);
      }

      const savedBook = {
        ...(res?.data || res || {}),
        ...bookPayload,
        id: res?.data?.id || res?.id || bookToEdit?.id || Date.now(),
        publisherName: selectedPublisher?.name || 'Chưa xác định',
        authorNames: selectedAuthors.length > 0 ? selectedAuthors : ['Khuyết danh'],
        categoryNames: selectedCategories.length > 0 ? selectedCategories : ['Tổng hợp'],
        thumbnail: primaryImg,
      };

      onSave(savedBook);
      onClose();
    } catch (err) {
      console.error('Lỗi khi lưu sách:', err);
      popupError('Không thể lưu thông tin sách lúc này. Vui lòng kiểm tra lại.', 'Lỗi Lưu Sách');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="relative w-full max-w-4xl bg-white rounded-3xl shadow-2xl border border-slate-100 overflow-hidden flex flex-col max-h-[92vh] font-sans">
        {/* ========================================================= */}
        {/* MODAL HEADER */}
        {/* ========================================================= */}
        <div className="px-6 py-4.5 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-sky-600 to-indigo-600 text-white flex items-center justify-center shadow-sm">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black text-slate-900">
                {bookToEdit ? 'Chỉnh Sửa Thông Tin Sách' : 'Thêm Sách Mới Vào Kho'}
              </h2>
              <p className="text-xs text-slate-500">
                {bookToEdit ? `Mã SKU: ${bookToEdit.sku} • ISBN: ${bookToEdit.isbn}` : 'Thêm mới tựa sách vào kho dữ liệu bán hàng'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* ========================================================= */}
        {/* NAVIGATION TABS */}
        {/* ========================================================= */}
        <div className="px-6 pt-3 border-b border-slate-100 bg-white flex items-center gap-2 overflow-x-auto">
          {/* Tab 1: Thông tin chung */}
          <button
            type="button"
            onClick={() => setActiveTab('general')}
            className={`pb-3 px-3 text-xs sm:text-sm font-bold border-b-2 transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap ${
              activeTab === 'general'
                ? 'border-sky-600 text-sky-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>1. Thông Tin Chung</span>
            {generalErrorCount > 0 && (
              <span className="w-4 h-4 rounded-full bg-rose-500 text-white text-[10px] font-black flex items-center justify-center">
                {generalErrorCount}
              </span>
            )}
          </button>

          {/* Tab 2: Chi tiết & Thuộc tính */}
          <button
            type="button"
            onClick={() => setActiveTab('attributes')}
            className={`pb-3 px-3 text-xs sm:text-sm font-bold border-b-2 transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap ${
              activeTab === 'attributes'
                ? 'border-sky-600 text-sky-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>2. Chi Tiết & Thuộc Tính</span>
            {attributeErrorCount > 0 && (
              <span className="w-4 h-4 rounded-full bg-rose-500 text-white text-[10px] font-black flex items-center justify-center">
                {attributeErrorCount}
              </span>
            )}
          </button>

          {/* Tab 3: Media & Đọc thử */}
          <button
            type="button"
            onClick={() => setActiveTab('media')}
            className={`pb-3 px-3 text-xs sm:text-sm font-bold border-b-2 transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap ${
              activeTab === 'media'
                ? 'border-sky-600 text-sky-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <ImageIcon className="w-4 h-4" />
            <span>3. Media & Đọc Thử (Preview)</span>
            {mediaErrorCount > 0 && (
              <span className="w-4 h-4 rounded-full bg-rose-500 text-white text-[10px] font-black flex items-center justify-center">
                {mediaErrorCount}
              </span>
            )}
          </button>
        </div>

        {/* ========================================================= */}
        {/* TAB CONTENTS (FORM BODY) */}
        {/* ========================================================= */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* ========================================================= */}
          {/* TAB 1: THÔNG TIN CHUNG */}
          {/* ========================================================= */}
          {activeTab === 'general' && (
            <div className="space-y-5 animate-in fade-in duration-150">
              {/* Tiêu đề sách */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Tiêu đề cuốn sách <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => {
                    setFormData({ ...formData, title: e.target.value });
                    if (errors.title) setErrors({ ...errors, title: null });
                  }}
                  placeholder="Ví dụ: Đắc Nhân Tâm (Khổ Lớn Tái Bản 2026)"
                  className={`w-full px-4 py-2.5 rounded-xl border text-sm transition-all focus:outline-hidden ${
                    errors.title
                      ? 'border-rose-400 bg-rose-50/30 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20'
                      : 'border-slate-200 focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20'
                  }`}
                />
                {errors.title && (
                  <p className="mt-1 text-xs text-rose-500 flex items-center gap-1 font-medium">
                    <AlertCircle className="w-3.5 h-3.5" /> {errors.title}
                  </p>
                )}
              </div>

              {/* Hàng 2: SKU & ISBN */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Mã SKU quản lý kho <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.sku}
                    onChange={(e) => {
                      setFormData({ ...formData, sku: e.target.value });
                      if (errors.sku) setErrors({ ...errors, sku: null });
                    }}
                    placeholder="BOK-DNT-01"
                    className={`w-full px-4 py-2.5 rounded-xl border text-sm font-mono transition-all focus:outline-hidden ${
                      errors.sku
                        ? 'border-rose-400 bg-rose-50/30 focus:border-rose-500'
                        : 'border-slate-200 focus:border-sky-500'
                    }`}
                  />
                  {errors.sku && (
                    <p className="mt-1 text-xs text-rose-500 flex items-center gap-1 font-medium">
                      <AlertCircle className="w-3.5 h-3.5" /> {errors.sku}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Mã chuẩn quốc tế ISBN <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.isbn}
                    onChange={(e) => {
                      setFormData({ ...formData, isbn: e.target.value });
                      if (errors.isbn) setErrors({ ...errors, isbn: null });
                    }}
                    placeholder="9786045842881"
                    className={`w-full px-4 py-2.5 rounded-xl border text-sm font-mono transition-all focus:outline-hidden ${
                      errors.isbn
                        ? 'border-rose-400 bg-rose-50/30 focus:border-rose-500'
                        : 'border-slate-200 focus:border-sky-500'
                    }`}
                  />
                  {errors.isbn && (
                    <p className="mt-1 text-xs text-rose-500 flex items-center gap-1 font-medium">
                      <AlertCircle className="w-3.5 h-3.5" /> {errors.isbn}
                    </p>
                  )}
                </div>
              </div>

              {/* Hàng 3: Nhà xuất bản (dropdown) & Trạng thái */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Nhà Xuất Bản (NXB) <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={formData.publisherId}
                    onChange={(e) => {
                      setFormData({ ...formData, publisherId: e.target.value });
                      if (errors.publisherId) setErrors({ ...errors, publisherId: null });
                    }}
                    className={`w-full px-4 py-2.5 rounded-xl border text-sm transition-all focus:outline-hidden ${
                      errors.publisherId ? 'border-rose-400 bg-rose-50/30' : 'border-slate-200 focus:border-sky-500'
                    }`}
                  >
                    <option value="">-- Chọn Nhà Xuất Bản --</option>
                    {activePublishers.map((pub) => (
                      <option key={pub.id} value={pub.id}>
                        {pub.name} {pub.code ? `(${pub.code})` : ''}
                      </option>
                    ))}
                  </select>
                  {errors.publisherId && (
                    <p className="mt-1 text-xs text-rose-500 flex items-center gap-1 font-medium">
                      <AlertCircle className="w-3.5 h-3.5" /> {errors.publisherId}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Trạng Thái Đăng Bán
                  </label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:border-sky-500 focus:outline-hidden"
                  >
                    <option value="published">Đang Đăng Bán (Published)</option>
                    <option value="draft">Bản Nháp (Draft)</option>
                    <option value="out_of_stock">Hết Hàng (Out of stock)</option>
                    <option value="hidden">Ẩn Khỏi Website (Hidden)</option>
                  </select>
                </div>
              </div>

              {/* Hàng 4: Tác Giả (Multi-select) */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                    Tác Giả Sách (book_authors) <span className="text-rose-500">*</span>
                  </label>
                  <span className="text-[11px] text-slate-400">
                    Đã chọn: {formData.authorIds.length} tác giả
                  </span>
                </div>
                <div className="p-3 rounded-2xl border border-slate-200 bg-slate-50/50 flex flex-wrap gap-2 max-h-36 overflow-y-auto">
                  {activeAuthors.map((author) => {
                    const selected = formData.authorIds.includes(author.id);
                    return (
                      <button
                        key={author.id}
                        type="button"
                        onClick={() => {
                          handleToggleAuthor(author.id);
                          if (errors.authorIds) setErrors({ ...errors, authorIds: null });
                        }}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                          selected
                            ? 'bg-sky-600 text-white shadow-xs'
                            : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        {selected ? <Check className="w-3.5 h-3.5" /> : null}
                        <span>{author.name}</span>
                        {author.nationality && <span className="text-[10px] opacity-75 font-normal">({author.nationality})</span>}
                      </button>
                    );
                  })}
                </div>
                {errors.authorIds && (
                  <p className="mt-1 text-xs text-rose-500 flex items-center gap-1 font-medium">
                    <AlertCircle className="w-3.5 h-3.5" /> {errors.authorIds}
                  </p>
                )}
              </div>

              {/* Hàng 5: Thể Loại Đa Cấp (Multi-select theo cây cha-con) */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                    Thể Loại Sách (Cây Danh Mục Cha - Con) <span className="text-rose-500">*</span>
                  </label>
                  <span className="text-[11px] text-slate-400">
                    Đã chọn: {formData.categoryIds.length} thể loại
                  </span>
                </div>
                <div className="p-3.5 rounded-2xl border border-slate-200 bg-slate-50/50 max-h-48 overflow-y-auto space-y-3">
                  {activeCategoriesTree.map((parent) => (
                    <div key={parent.id} className="space-y-1.5">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-black text-slate-900 flex items-center gap-1">
                          <Layers className="w-3.5 h-3.5 text-sky-600" />
                          {parent.name}
                        </span>
                      </div>
                      <div className="ml-5 flex flex-wrap gap-1.5">
                        {(parent.children || []).map((sub) => {
                          const isChecked = formData.categoryIds.includes(sub.id);
                          return (
                            <button
                              key={sub.id}
                              type="button"
                              onClick={() => {
                                handleToggleCategory(sub.id);
                                if (errors.categoryIds) setErrors({ ...errors, categoryIds: null });
                              }}
                              className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all flex items-center gap-1 cursor-pointer ${
                                isChecked
                                  ? 'bg-indigo-600 text-white font-bold shadow-2xs'
                                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                              }`}
                            >
                              {isChecked ? <Check className="w-3 h-3" /> : null}
                              <span>{sub.name}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
                {errors.categoryIds && (
                  <p className="mt-1 text-xs text-rose-500 flex items-center gap-1 font-medium">
                    <AlertCircle className="w-3.5 h-3.5" /> {errors.categoryIds}
                  </p>
                )}
              </div>

              {/* Hàng 6: Giá bìa, Giá bán, Tồn kho */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 p-4 rounded-2xl bg-sky-50/40 border border-sky-100">
                {/* Giá bìa */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Giá Bìa Gốc (VNĐ) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="number"
                    value={formData.originalPrice}
                    onChange={(e) => {
                      setFormData({ ...formData, originalPrice: e.target.value });
                      if (errors.originalPrice) setErrors({ ...errors, originalPrice: null });
                    }}
                    placeholder="86000"
                    className={`w-full px-4 py-2.5 rounded-xl border text-sm font-bold bg-white transition-all focus:outline-hidden ${
                      errors.originalPrice ? 'border-rose-400 bg-rose-50/50' : 'border-slate-200 focus:border-sky-500'
                    }`}
                  />
                  {errors.originalPrice && (
                    <p className="mt-1 text-xs text-rose-500 font-medium">{errors.originalPrice}</p>
                  )}
                </div>

                {/* Giá bán */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                      Giá Bán (VNĐ) <span className="text-rose-500">*</span>
                    </label>
                    {discountPercent > 0 && (
                      <span className="text-[10px] font-black text-rose-600 bg-rose-100 px-1.5 py-0.5 rounded-md">
                        -{discountPercent}%
                      </span>
                    )}
                  </div>
                  <input
                    type="number"
                    value={formData.salePrice}
                    onChange={(e) => {
                      setFormData({ ...formData, salePrice: e.target.value });
                      if (errors.salePrice) setErrors({ ...errors, salePrice: null });
                    }}
                    placeholder="68000"
                    className={`w-full px-4 py-2.5 rounded-xl border text-sm font-bold text-rose-600 bg-white transition-all focus:outline-hidden ${
                      errors.salePrice ? 'border-rose-400 bg-rose-50/50' : 'border-slate-200 focus:border-sky-500'
                    }`}
                  />
                  {errors.salePrice && (
                    <p className="mt-1 text-xs text-rose-500 font-medium">{errors.salePrice}</p>
                  )}
                </div>

                {/* Giá vốn bình quân */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Giá Vốn (VNĐ)
                  </label>
                  <input
                    type="number"
                    value={formData.costPrice}
                    onChange={(e) => {
                      setFormData({ ...formData, costPrice: e.target.value });
                      if (errors.costPrice) setErrors({ ...errors, costPrice: null });
                    }}
                    placeholder="45000"
                    className={`w-full px-4 py-2.5 rounded-xl border text-sm font-bold text-slate-700 bg-white transition-all focus:outline-hidden ${
                      errors.costPrice ? 'border-rose-400 bg-rose-50/50' : 'border-slate-200 focus:border-sky-500'
                    }`}
                  />
                  {errors.costPrice && (
                    <p className="mt-1 text-xs text-rose-500 font-medium">{errors.costPrice}</p>
                  )}
                </div>

                {/* Tồn kho */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Số Lượng Tồn Kho <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="number"
                    value={formData.stockQuantity}
                    onChange={(e) => {
                      setFormData({ ...formData, stockQuantity: e.target.value });
                      if (errors.stockQuantity) setErrors({ ...errors, stockQuantity: null });
                    }}
                    placeholder="150"
                    className={`w-full px-4 py-2.5 rounded-xl border text-sm font-bold bg-white transition-all focus:outline-hidden ${
                      errors.stockQuantity ? 'border-rose-400 bg-rose-50/50' : 'border-slate-200 focus:border-sky-500'
                    }`}
                  />
                  {errors.stockQuantity && (
                    <p className="mt-1 text-xs text-rose-500 font-medium">{errors.stockQuantity}</p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ========================================================= */}
          {/* TAB 2: CHI TIẾT & THUỘC TÍNH */}
          {/* ========================================================= */}
          {activeTab === 'attributes' && (
            <div className="space-y-5 animate-in fade-in duration-150">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {/* Số trang */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Số Trang
                  </label>
                  <input
                    type="number"
                    value={formData.pages}
                    onChange={(e) => setFormData({ ...formData, pages: e.target.value })}
                    placeholder="320"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:border-sky-500 focus:outline-hidden"
                  />
                  {errors.pages && <p className="mt-1 text-xs text-rose-500">{errors.pages}</p>}
                </div>

                {/* Loại bìa */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Loại Bìa Sách
                  </label>
                  <select
                    value={formData.coverType}
                    onChange={(e) => setFormData({ ...formData, coverType: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:border-sky-500 focus:outline-hidden"
                  >
                    <option value="paperback">Bìa Mềm (Paperback)</option>
                    <option value="hardcover">Bìa Cứng Cao Cấp (Hardcover)</option>
                  </select>
                </div>

                {/* Năm xuất bản */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Năm Xuất Bản
                  </label>
                  <input
                    type="number"
                    value={formData.publicationYear}
                    onChange={(e) => setFormData({ ...formData, publicationYear: e.target.value })}
                    placeholder="2024"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:border-sky-500 focus:outline-hidden"
                  />
                  {errors.publicationYear && <p className="mt-1 text-xs text-rose-500">{errors.publicationYear}</p>}
                </div>

                {/* Kích thước */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Kích Thước (cm)
                  </label>
                  <input
                    type="text"
                    value={formData.dimensions}
                    onChange={(e) => setFormData({ ...formData, dimensions: e.target.value })}
                    placeholder="14.5 x 20.5 cm"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:border-sky-500 focus:outline-hidden"
                  />
                </div>

                {/* Khối lượng (gram) */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Khối Lượng (Gram)
                  </label>
                  <input
                    type="number"
                    value={formData.weight}
                    onChange={(e) => setFormData({ ...formData, weight: e.target.value })}
                    placeholder="350"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:border-sky-500 focus:outline-hidden"
                  />
                  {errors.weight && <p className="mt-1 text-xs text-rose-500">{errors.weight}</p>}
                </div>
              </div>

              {/* Mô tả chi tiết sách */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                    Mô Tả Chi Tiết Nội Dung Sách <span className="text-rose-500">*</span>
                  </label>
                  <span className="text-[11px] text-slate-400 font-mono">
                    {formData.description.length} ký tự
                  </span>
                </div>
                <textarea
                  rows={6}
                  value={formData.description}
                  onChange={(e) => {
                    setFormData({ ...formData, description: e.target.value });
                    if (errors.description) setErrors({ ...errors, description: null });
                  }}
                  placeholder="Giới thiệu tác giả, chủ đề, mục lục chính, bài học cốt lõi và giá trị cuốn sách mang lại cho người đọc..."
                  className={`w-full p-4 rounded-2xl border text-sm transition-all focus:outline-hidden leading-relaxed ${
                    errors.description
                      ? 'border-rose-400 bg-rose-50/30 focus:border-rose-500'
                      : 'border-slate-200 focus:border-sky-500'
                  }`}
                />
                {errors.description && (
                  <p className="mt-1 text-xs text-rose-500 flex items-center gap-1 font-medium">
                    <AlertCircle className="w-3.5 h-3.5" /> {errors.description}
                  </p>
                )}
              </div>
            </div>
          )}

          {/* ========================================================= */}
          {/* TAB 3: MEDIA & ĐỌC THỬ (PREVIEW) */}
          {/* ========================================================= */}
          {activeTab === 'media' && (
            <div className="space-y-6 animate-in fade-in duration-150">
              {/* Thư viện hình ảnh */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <div>
                    <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block">
                      Thư Viện Ảnh Bìa & Nội Dung (book_images) <span className="text-rose-500">*</span>
                    </label>
                    <p className="text-[11px] text-slate-400">
                      Đánh dấu ngôi sao vàng để chọn làm ảnh đại diện chính (is_primary = 1)
                    </p>
                  </div>
                  <span className="text-xs font-bold text-sky-600 bg-sky-50 px-2.5 py-1 rounded-full">
                    {formData.images.length} ảnh
                  </span>
                </div>

                {/* Input thêm URL ảnh */}
                <div className="flex gap-2 mb-4">
                  <input
                    type="url"
                    value={newImageUrl}
                    onChange={(e) => setNewImageUrl(e.target.value)}
                    placeholder="Dán đường dẫn ảnh (URL Unsplash, Cloudinary, S3...)"
                    className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:border-sky-500 focus:outline-hidden"
                  />
                  <button
                    type="button"
                    onClick={handleAddImage}
                    className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Thêm Ảnh</span>
                  </button>
                </div>

                {/* Grid xem trước các ảnh đã thêm */}
                {formData.images.length > 0 ? (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {formData.images.map((img) => {
                      const isPrimaryImg = !!(img.is_primary ?? img.isPrimary);
                      const imgUrl = img.image_url || img.imageUrl;
                      return (
                      <div
                        key={img.id}
                        className={`group relative rounded-2xl border-2 overflow-hidden bg-slate-50 transition-all ${
                          isPrimaryImg ? 'border-amber-400 shadow-md ring-2 ring-amber-400/20' : 'border-slate-200'
                        }`}
                      >
                        <img
                          src={imgUrl}
                          alt="Book"
                          className="w-full h-36 object-cover"
                          onError={(e) => {
                            e.target.src = 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&w=400&q=80';
                          }}
                        />

                        {/* Badge ảnh chính */}
                        {isPrimaryImg && (
                          <div className="absolute top-2 left-2 bg-amber-500 text-white text-[10px] font-black px-2 py-0.5 rounded-full flex items-center gap-1 shadow-xs">
                            <Star className="w-3 h-3 fill-current" />
                            <span>Ảnh Chính</span>
                          </div>
                        )}

                        {/* Nút hành động khi hover */}
                        <div className="absolute inset-0 bg-slate-900/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                          {!isPrimaryImg && (
                            <button
                              type="button"
                              onClick={() => handleSetPrimaryImage(img.id)}
                              className="p-2 rounded-xl bg-amber-500 text-white hover:bg-amber-600 transition-colors cursor-pointer"
                              title="Đặt làm ảnh chính"
                            >
                              <Star className="w-4 h-4" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleRemoveImage(img.id)}
                            className="p-2 rounded-xl bg-rose-600 text-white hover:bg-rose-700 transition-colors cursor-pointer"
                            title="Xóa ảnh này"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    );})}
                  </div>
                ) : (
                  <div className="p-8 rounded-2xl border-2 border-dashed border-slate-200 text-center bg-slate-50/50">
                    <ImageIcon className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                    <p className="text-xs font-bold text-slate-500">Chưa có ảnh nào được thêm</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">Dán URL ảnh vào ô bên trên và nhấn "Thêm Ảnh"</p>
                  </div>
                )}
                {errors.images && (
                  <p className="mt-2 text-xs text-rose-500 flex items-center gap-1 font-medium">
                    <AlertCircle className="w-3.5 h-3.5" /> {errors.images}
                  </p>
                )}
              </div>

              {/* Đường dẫn File PDF Đọc thử */}
              <div className="pt-4 border-t border-slate-100 space-y-4">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                      Đường Dẫn File PDF Đọc Thử (preview_file_url)
                    </label>
                    {formData.previewFileUrl && (
                      <a
                        href={formData.previewFileUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs font-bold text-sky-600 hover:underline flex items-center gap-1"
                      >
                        <span>Mở thử link</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                  <input
                    type="url"
                    value={formData.previewFileUrl}
                    onChange={(e) => setFormData({ ...formData, previewFileUrl: e.target.value })}
                    placeholder="https://cloud-storage.com/books/sample-preview.pdf"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:border-sky-500 focus:outline-hidden font-mono"
                  />
                  <p className="text-[11px] text-slate-400 mt-1">
                    Đường dẫn file PDF lưu trữ trên AWS S3, Google Cloud Storage hoặc Firebase phục vụ popup đọc thử cho khách hàng.
                  </p>
                </div>

                {/* Trích đoạn đọc thử dạng văn bản (preview_content) */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Trích Đoạn Đọc Thử Dạng Văn Bản (preview_content)
                  </label>
                  <textarea
                    rows={4}
                    value={formData.previewContent}
                    onChange={(e) => setFormData({ ...formData, previewContent: e.target.value })}
                    placeholder="Chương 1: Trích dẫn 1000 - 3000 từ đầu tiên của cuốn sách để khách hàng đọc thử trực tiếp trên web..."
                    className="w-full p-4 rounded-2xl border border-slate-200 text-sm focus:border-sky-500 focus:outline-hidden leading-relaxed"
                  />
                </div>
              </div>
            </div>
          )}

          {/* ========================================================= */}
          {/* MODAL FOOTER ACTIONS */}
          {/* ========================================================= */}
          <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              {Object.keys(errors).length > 0 && (
                <span className="text-xs font-bold text-rose-500 flex items-center gap-1">
                  <AlertCircle className="w-4 h-4" />
                  <span>Vui lòng kiểm tra lại {Object.keys(errors).length} thông tin chưa hợp lệ</span>
                </span>
              )}
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                Hủy Bỏ
              </button>

              <button
                type="submit"
                disabled={isSubmitting}
                className="px-6 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold shadow-md shadow-sky-600/20 transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {isSubmitting ? (
                  <span>Đang Lưu...</span>
                ) : (
                  <>
                    <Check className="w-4 h-4" />
                    <span>{bookToEdit ? 'Lưu Thay Đổi Sách' : 'Hoàn Tất Thêm Sách'}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
