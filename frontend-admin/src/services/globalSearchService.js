import adminService from './adminService';

const RESULT_LIMIT = 5;
const USERS_CACHE_MS = 60000;

/** Chữ thường, bỏ dấu để so khớp "don hang" với "Đơn Hàng" */
export const normalizeText = (s = '') =>
  String(s)
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase()
    .trim();

/** API người dùng trả về toàn bộ danh sách nên chỉ tải lại sau mỗi phút, tránh gọi theo từng phím gõ */
let usersCache = { at: 0, list: [] };

const getUsersCached = async () => {
  if (usersCache.list.length && Date.now() - usersCache.at < USERS_CACHE_MS) return usersCache.list;
  const list = await adminService.getUsers();
  usersCache = { at: Date.now(), list };
  return list;
};

const searchBooks = async (q) => {
  const res = await adminService.getBooks({ keyword: q, page: 0, size: RESULT_LIMIT });
  if (!res) return null;
  return (res.content || []).slice(0, RESULT_LIMIT);
};

/** API đơn hàng lọc theo từng trường riêng: đoán trường cần tìm từ nội dung gõ */
const orderFilters = (q) => {
  const compact = q.replace(/[\s.]/g, '');
  if (/^(\+84)?\d+$/.test(compact)) return [{ customerPhone: compact.replace(/^\+84/, '0') }, { orderCode: compact }];
  if (/^ord\b|^ord-|\d+-\d*/i.test(q)) return [{ orderCode: q }];
  return [{ customerName: q }];
};

const searchOrders = async (q) => {
  const pages = await Promise.all(
    orderFilters(q).map((filter) => adminService.getOrders({ ...filter, page: 0, size: RESULT_LIMIT }))
  );
  if (pages.every((p) => !p)) return null;
  const byId = new Map();
  pages.forEach((p) => (p?.content || []).forEach((o) => byId.set(o.id, o)));
  return [...byId.values()].slice(0, RESULT_LIMIT);
};

const searchUsers = async (q) => {
  const text = normalizeText(q);
  const digits = q.replace(/[\s.]/g, '');
  const users = await getUsersCached();
  return users
    .filter(
      (u) =>
        normalizeText(u.fullName).includes(text) ||
        normalizeText(u.email).includes(text) ||
        (/^\d+$/.test(digits) && String(u.phone || '').includes(digits))
    )
    .slice(0, RESULT_LIMIT);
};

/**
 * Tìm sách, đơn hàng và (chỉ admin) người dùng.
 * @returns {{ books: Array, orders: Array, users: Array, failed: boolean }}
 */
export default async function globalSearch(query, { includeUsers = false } = {}) {
  const q = query.trim();
  const [books, orders, users] = await Promise.all([
    searchBooks(q),
    searchOrders(q),
    includeUsers ? searchUsers(q) : [],
  ]);
  return {
    books: books || [],
    orders: orders || [],
    users: users || [],
    failed: books === null || orders === null,
  };
}
