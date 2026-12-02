import apiClient from './apiClient';

export const adminService = {
  /**
   * Lấy số liệu thống kê Dashboard (Doanh thu tháng, % tăng trưởng, đơn mới, Top 5 bán chạy, Top 5 sắp hết hàng, Biểu đồ 7 ngày)
   */
  getDashboardStats: async () => {
    try {
      const response = await apiClient.get('/admin/dashboard/stats');
      return response.data || response;
    } catch (err) {
      console.warn('[adminService] Không thể lấy Dashboard Stats từ API, dùng dữ liệu mẫu:', err.message);
      return null;
    }
  },

  /**
   * Lấy dữ liệu Báo cáo & Phân tích doanh thu theo kỳ (7days | this_month | this_quarter)
   */
  getReports: async (period = 'this_month') => {
    try {
      const response = await apiClient.get('/admin/reports', { params: { period } });
      return response.data || response;
    } catch (err) {
      console.warn('[adminService] Không thể lấy dữ liệu báo cáo từ API:', err.message);
      return null;
    }
  },

  /**
   * Lấy danh sách sách quản trị
   */
  getBooks: async (params = {}) => {
    try {
      const response = await apiClient.get('/admin/books', { params });
      return response.data || response;
    } catch (err) {
      console.warn('[adminService] Không thể lấy danh sách sách Admin từ API:', err.message);
      return null;
    }
  },

  /**
   * Lấy chi tiết sách
   */
  getBookById: async (id) => {
    const response = await apiClient.get(`/admin/books/${id}`);
    return response.data || response;
  },

  /**
   * Thêm mới sách
   */
  createBook: async (bookData) => {
    const response = await apiClient.post('/admin/books', bookData);
    return response.data || response;
  },

  /**
   * Cập nhật sách
   */
  updateBook: async (id, bookData) => {
    const response = await apiClient.put(`/admin/books/${id}`, bookData);
    return response.data || response;
  },

  /**
   * Thay đổi trạng thái hiển thị của sách (published, hidden, draft)
   */
  updateBookStatus: async (id, status) => {
    const res = await apiClient.patch(`/admin/books/${id}/status`, { status });
    return res.data?.data || res.data || res;
  },

  /**
   * Xóa / ẩn sách
   */
  deleteBook: async (id) => {
    const response = await apiClient.delete(`/admin/books/${id}`);
    return response.data || response;
  },

  /**
   * Cập nhật nhanh tồn kho sách
   */
  updateBookStock: async (id, data) => {
    const res = await apiClient.patch(`/admin/books/${id}/stock`, data);
    return res.data?.data || res.data || res;
  },

  /**
   * Lấy cây danh mục
   */
  getCategoryTree: async () => {
    try {
      const response = await apiClient.get('/admin/categories/tree', { params: { includeInactive: true } });
      const data = response.data?.data || response.data || response;
      return Array.isArray(data) ? data : [];
    } catch (err) {
      try {
        const fallback = await apiClient.get('/categories/tree');
        const data = fallback.data?.data || fallback.data || fallback;
        return Array.isArray(data) ? data : [];
      } catch (fallbackErr) {
        console.warn('[adminService] Không thể lấy cây danh mục:', fallbackErr.message || err.message);
        return [];
      }
    }
  },

  createCategory: async (data) => {
    const res = await apiClient.post('/admin/categories', data);
    return res.data?.data || res.data || res;
  },

  updateCategory: async (id, data) => {
    const res = await apiClient.put(`/admin/categories/${id}`, data);
    return res.data?.data || res.data || res;
  },

  toggleCategoryStatus: async (id) => {
    const res = await apiClient.patch(`/admin/categories/${id}/status`);
    return res.data?.data || res.data || res;
  },

  deleteCategory: async (id) => {
    const res = await apiClient.delete(`/admin/categories/${id}`);
    return res.data;
  },

  /**
   * Lấy danh sách tác giả
   */
  getAuthors: async () => {
    try {
      const response = await apiClient.get('/authors');
      return response.data || response;
    } catch (err) {
      console.warn('[adminService] Không thể lấy danh sách tác giả:', err.message);
      return [];
    }
  },

  createAuthor: async (data) => {
    const res = await apiClient.post('/admin/authors', data);
    return res.data?.data || res.data || res;
  },

  updateAuthor: async (id, data) => {
    const res = await apiClient.put(`/admin/authors/${id}`, data);
    return res.data?.data || res.data || res;
  },

  deleteAuthor: async (id) => {
    const res = await apiClient.delete(`/admin/authors/${id}`);
    return res.data;
  },

  /**
   * Lấy danh sách nhà xuất bản
   */
  getPublishers: async () => {
    try {
      const response = await apiClient.get('/publishers');
      return response.data || response;
    } catch (err) {
      console.warn('[adminService] Không thể lấy danh sách nhà xuất bản:', err.message);
      return [];
    }
  },

  createPublisher: async (data) => {
    const res = await apiClient.post('/admin/publishers', data);
    return res.data?.data || res.data || res;
  },

  updatePublisher: async (id, data) => {
    const res = await apiClient.put(`/admin/publishers/${id}`, data);
    return res.data?.data || res.data || res;
  },

  deletePublisher: async (id) => {
    const res = await apiClient.delete(`/admin/publishers/${id}`);
    return res.data;
  },

  /**
   * Lấy danh sách đơn hàng
   */
  getOrders: async (params = {}) => {
    try {
      const response = await apiClient.get('/admin/orders', { params });
      return response.data || response;
    } catch (err) {
      console.warn('[adminService] Không thể lấy đơn hàng từ API:', err.message);
      return null;
    }
  },

  /**
   * Lấy chi tiết đơn hàng theo ID
   */
  getOrderDetail: async (id) => {
    const response = await apiClient.get(`/admin/orders/${id}`);
    return response.data || response;
  },

  /**
   * Chuyển trạng thái đơn hàng
   */
  updateOrderStatus: async (id, orderStatus, note = null) => {
    const response = await apiClient.patch(`/admin/orders/${id}/status`, { orderStatus, note });
    return response.data || response;
  },

  /**
   * Xử lý khiếu nại giao hàng (CONTINUE_SHIPPING | CANCEL_REFUND | CONFIRM_DELIVERED)
   */
  resolveDeliveryIssue: async (id, action, adminNote = '') => {
    const response = await apiClient.post(`/admin/orders/${id}/resolve-issue`, { action, adminNote });
    return response.data || response;
  },

  /**
   * Lấy danh sách đánh giá
   */
  getReviews: async (params = {}) => {
    try {
      const response = await apiClient.get('/admin/reviews', { params });
      return response.data || response;
    } catch (err) {
      console.warn('[adminService] Không thể lấy đánh giá từ API:', err.message);
      return null;
    }
  },

  /**
   * Duyệt hoặc từ chối đánh giá
   */
  updateReviewStatus: async (id, status) => {
    const response = await apiClient.patch(`/admin/reviews/${id}/status`, { status });
    return response.data || response;
  },

  /**
   * Xóa đánh giá
   */
  deleteReview: async (id) => {
    const res = await apiClient.delete(`/admin/reviews/${id}`);
    return res.data;
  },

  /**
   * Quản lý Mã khuyến mãi (Coupons)
   */
  getCoupons: async () => {
    try {
      const response = await apiClient.get('/admin/coupons');
      const data = response.data?.data || response.data || response;
      return Array.isArray(data) ? data : [];
    } catch (err) {
      console.warn('[adminService] Không thể lấy danh sách mã giảm giá:', err.message);
      return [];
    }
  },

  createCoupon: async (couponData) => {
    const response = await apiClient.post('/admin/coupons', couponData);
    return response.data?.data || response.data || response;
  },

  updateCoupon: async (id, couponData) => {
    const response = await apiClient.put(`/admin/coupons/${id}`, couponData);
    return response.data?.data || response.data || response;
  },

  toggleCouponStatus: async (id) => {
    const response = await apiClient.patch(`/admin/coupons/${id}/toggle-status`);
    return response.data?.data || response.data || response;
  },

  deleteCoupon: async (id) => {
    const response = await apiClient.delete(`/admin/coupons/${id}`);
    return response.data?.data || response.data || response;
  },

  /**
   * Quản lý Người dùng (Users)
   */
  getUsers: async () => {
    try {
      const response = await apiClient.get('/admin/users');
      const data = response.data?.data || response.data || response;
      return Array.isArray(data) ? data : [];
    } catch (err) {
      console.warn('[adminService] Không thể lấy danh sách người dùng:', err.message);
      return [];
    }
  },

  getUserDetail: async (id) => {
    const response = await apiClient.get(`/admin/users/${id}`);
    return response.data?.data || response.data || response;
  },

  toggleUserStatus: async (id) => {
    const response = await apiClient.patch(`/admin/users/${id}/status`);
    return response.data?.data || response.data || response;
  },

  updateUserRole: async (id, role) => {
    const response = await apiClient.put(`/admin/users/${id}/role`, null, { params: { role } });
    return response.data?.data || response.data || response;
  },

  createUser: async (userData) => {
    const response = await apiClient.post('/admin/users', userData);
    return response.data?.data || response.data || response;
  },

  updateUser: async (id, data) => {
    const res = await apiClient.put(`/admin/users/${id}`, data);
    return res.data?.data || res.data || res;
  },

  deleteUser: async (id) => {
    const res = await apiClient.delete(`/admin/users/${id}`);
    return res.data;
  },

  /**
   * Quản lý Giao dịch (Transactions)
   */
  getTransactions: async (params = {}) => {
    try {
      const response = await apiClient.get('/admin/transactions', { params });
      const data = response.data?.data || response.data || response;
      return Array.isArray(data) ? data : [];
    } catch (err) {
      console.warn('[adminService] Không thể lấy danh sách giao dịch:', err.message);
      return [];
    }
  },

  updateTransactionStatus: async (id, status) => {
    const response = await apiClient.patch(`/admin/transactions/${id}/status`, null, { params: { status } });
    return response.data?.data || response.data || response;
  },

  /**
   * Quản lý An Ninh & IP Blacklist (Security & Rate Limiting)
   */
  getSecurityStats: async () => {
    try {
      const response = await apiClient.get('/admin/security/stats');
      return response.data?.data || response.data || response;
    } catch (err) {
      console.warn('[adminService] Không thể lấy thống kê bảo mật:', err.message);
      return { totalBanned: 0, tempBanned: 0, permanentlyBanned: 0, violationsToday: 0, logsToday: 0 };
    }
  },

  getIpBlacklist: async (params = {}) => {
    try {
      const response = await apiClient.get('/admin/security/blacklist', { params });
      return response.data?.data || response.data || response;
    } catch (err) {
      console.warn('[adminService] Không thể lấy IP blacklist:', err.message);
      return { content: [], totalElements: 0, totalPages: 0 };
    }
  },

  addIpToBlacklist: async (data) => {
    const response = await apiClient.post('/admin/security/blacklist', data);
    return response.data?.data || response.data || response;
  },

  unbanIp: async (ip) => {
    const response = await apiClient.patch(`/admin/security/blacklist/${encodeURIComponent(ip)}/unban`);
    return response.data?.data || response.data || response;
  },

  permanentBanIp: async (ip, reason) => {
    const response = await apiClient.patch(`/admin/security/blacklist/${encodeURIComponent(ip)}/permanent`, { reason });
    return response.data?.data || response.data || response;
  },

  getIpViolations: async (params = {}) => {
    try {
      const response = await apiClient.get('/admin/security/violations', { params });
      return response.data?.data || response.data || response;
    } catch (err) {
      console.warn('[adminService] Không thể lấy lịch sử vi phạm:', err.message);
      return { content: [], totalElements: 0 };
    }
  },

  getTrackingLogs: async (params = {}) => {
    try {
      const response = await apiClient.get('/admin/security/tracking-logs', { params });
      return response.data?.data || response.data || response;
    } catch (err) {
      console.warn('[adminService] Không thể lấy tracking logs:', err.message);
      return { content: [], totalElements: 0, totalPages: 0 };
    }
  },

  getUserRecommendations: async (userId, days = 30) => {
    try {
      const response = await apiClient.get(`/admin/security/recommendations/user/${userId}`, { params: { days } });
      return response.data?.data || response.data || response;
    } catch (err) {
      console.warn('[adminService] Không thể tính toán ma trận gợi ý:', err.message);
      return { preferredCategories: [], preferredAuthors: [] };
    }
  },

  getActiveRecommendationUsers: async () => {
    try {
      const response = await apiClient.get('/admin/security/recommendations/active-users');
      return response.data?.data || response.data || [];
    } catch {
      return [];
    }
  },

  cleanupTrackingLogs: async (days = 30) => {
    try {
      const response = await apiClient.post('/admin/security/tracking-logs/cleanup', null, { params: { days } });
      return response.data;
    } catch (err) {
      throw new Error(err.response?.data?.message || err.message);
    }
  },

  // =========================================================================
  // PHÂN HỆ QUẢN LÝ NHẬP KHO & NHÀ CUNG CẤP (WAREHOUSE & INVENTORY)
  // =========================================================================
  getSuppliers: async () => {
    try {
      const response = await apiClient.get('/admin/inventory/suppliers');
      return response.data?.data || response.data || [];
    } catch {
      return [];
    }
  },

  createSupplier: async (data) => {
    try {
      const response = await apiClient.post('/admin/inventory/suppliers', data);
      return response.data?.data || response.data;
    } catch (err) {
      console.warn('[adminService] Không thể kết nối API tạo NCC, tạo cục bộ:', err.message);
      return {
        id: Date.now(),
        ...data,
        status: 'active',
        debtAmount: 0,
      };
    }
  },

  toggleSupplierStatus: async (id, status) => {
    try {
      const response = await apiClient.patch(
        `/admin/inventory/suppliers/${id}/toggle-status`,
        null,
        { params: status ? { status } : {} }
      );
      return response.data?.data || response.data || response;
    } catch (err) {
      console.warn('[adminService] Không thể kết nối API toggle trạng thái NCC, dùng chế độ offline:', err.message);
      return { id, status };
    }
  },

  getPurchaseOrders: async (params = {}) => {
    try {
      const response = await apiClient.get('/admin/inventory/receipts', { params });
      return response.data?.data || response.data || response;
    } catch (err) {
      return [];
    }
  },

  getPurchaseOrderDetail: async (id) => {
    try {
      const response = await apiClient.get(`/admin/inventory/receipts/${id}`);
      return response.data?.data || response.data || response;
    } catch (err) {
      return null;
    }
  },

  createPurchaseOrder: async (data) => {
    try {
      const response = await apiClient.post('/admin/inventory/receipts', data);
      return response.data?.data || response.data || response;
    } catch (err) {
      console.warn('[adminService] Không thể kết nối API tạo phiếu nhập, tạo cục bộ:', err.message);
      return {
        id: Date.now(),
        ...data,
        createdAt: new Date().toISOString(),
      };
    }
  },

  approvePurchaseOrder: async (id) => {
    try {
      const response = await apiClient.patch(`/admin/inventory/receipts/${id}/approve`);
      return response.data?.data || response.data || response;
    } catch (err) {
      console.warn('[adminService] Không thể kết nối API duyệt phiếu nhập, dùng chế độ offline:', err.message);
      return { id, status: 'COMPLETED' };
    }
  },

  cancelPurchaseOrder: async (id, reason) => {
    try {
      const response = await apiClient.patch(
        `/admin/inventory/receipts/${id}/cancel`,
        null,
        { params: reason ? { reason } : {} }
      );
      return response.data?.data || response.data || response;
    } catch (err) {
      console.warn('[adminService] Không thể kết nối API hủy phiếu nhập, cập nhật cục bộ:', err.message);
      return { id, status: 'CANCELLED', reason };
    }
  },

  updatePurchaseOrderPaymentStatus: async (id, paymentStatus, paymentMethod) => {
    try {
      const response = await apiClient.patch(
        `/admin/inventory/receipts/${id}/payment-status`,
        null,
        {
          params: {
            paymentStatus,
            ...(paymentMethod ? { paymentMethod } : {})
          }
        }
      );
      return response.data?.data || response.data || response;
    } catch (err) {
      console.warn('[adminService] Không thể kết nối API cập nhật thanh toán, xử lý cục bộ:', err.message);
      return { id, paymentStatus, paymentMethod };
    }
  },

  getInventoryMovements: async (params = {}) => {
    const response = await apiClient.get('/admin/inventory/movements', { params });
    return response.data?.data || response.data || response;
  },
};

export default adminService;
