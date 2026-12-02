package be.web_ban_sach.service;

import com.fasterxml.jackson.databind.JsonNode;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.*;

/** Các công cụ báo cáo CHỈ ĐỌC. Mỗi công cụ là SQL cố định, tham số truyền qua dấu ?. */
@Service
@RequiredArgsConstructor
public class AdminReportService {

    private final JdbcTemplate jdbc;

    public Object run(String name, JsonNode a) {
        LocalDate to = date(a, "to_date", LocalDate.now());
        LocalDate from = date(a, "from_date", to.minusDays(29));
        String fromTs = from.toString();
        String toTs = to.plusDays(1).toString(); // to_date tính trọn ngày

        return switch (name) {
            case "get_sales_summary" -> salesSummary(fromTs, toTs, from, to);
            case "get_top_selling_books" -> topBooks(a, fromTs, toTs, from, to);
            case "get_low_stock_books" -> lowStock(a);
            case "get_revenue_by_period" -> revenueByPeriod(a, fromTs, toTs);
            case "get_sales_by_category" -> byCategory(fromTs, toTs, from, to);
            case "find_book" -> findBook(a);
            case "get_supplier_debts" -> jdbc.queryForList(
                    "SELECT name, phone, debt_amount FROM suppliers WHERE debt_amount > 0 ORDER BY debt_amount DESC LIMIT 20");
            case "get_purchase_orders" -> purchaseOrders(a);
            case "get_recent_inventory_movements" -> movements(a);
            default -> Map.of("error", "Công cụ không tồn tại: " + name);
        };
    }

    // ---------- Các công cụ ----------

    private Object salesSummary(String fromTs, String toTs, LocalDate from, LocalDate to) {
        List<Map<String, Object>> byStatus = jdbc.queryForList(
                "SELECT order_status, COUNT(*) AS orders, COALESCE(SUM(total_amount),0) AS amount "
                        + "FROM orders WHERE created_at >= ? AND created_at < ? GROUP BY order_status", fromTs, toTs);
        Map<String, Object> valid = jdbc.queryForMap(
                "SELECT COUNT(*) AS orders, COALESCE(SUM(GREATEST(0, subtotal - COALESCE(discount_amount,0))),0) AS net_revenue, "
                        + "COALESCE(AVG(GREATEST(0, subtotal - COALESCE(discount_amount,0))),0) AS avg_order "
                        + "FROM orders WHERE order_status <> 'cancelled' AND created_at >= ? AND created_at < ?", fromTs, toTs);
        Map<String, Object> profit = jdbc.queryForMap(
                "SELECT COALESCE((SELECT SUM(GREATEST(0, o.subtotal - COALESCE(o.discount_amount,0))) FROM orders o "
                        + "WHERE o.order_status <> 'cancelled' AND o.created_at >= ? AND o.created_at < ?), 0) "
                        + "- COALESCE((SELECT SUM(oi.quantity * COALESCE(oi.cost_price, b.cost_price, 0)) "
                        + "FROM order_items oi JOIN orders o ON o.id = oi.order_id LEFT JOIN books b ON b.id = oi.book_id "
                        + "WHERE o.order_status <> 'cancelled' AND o.created_at >= ? AND o.created_at < ?), 0) AS gross_profit_estimate",
                fromTs, toTs, fromTs, toTs);
        Map<String, Object> r = new LinkedHashMap<>();
        r.put("period", from + " đến " + to);
        r.put("valid_orders_excluding_cancelled", valid);
        r.put("gross_profit_estimate_using_current_cost_price", profit.get("gross_profit_estimate"));
        r.put("orders_by_status", byStatus);
        return r;
    }

    private Object topBooks(JsonNode a, String fromTs, String toTs, LocalDate from, LocalDate to) {
        int limit = limit(a, 5);
        boolean hasRange = a.hasNonNull("from_date") || a.hasNonNull("to_date");
        if (!hasRange) { // không nói khoảng thời gian: lấy tổng bán từ trước đến nay
            return Map.of("scope", "toàn thời gian (cột sold_count)",
                    "books", jdbc.queryForList(
                            "SELECT title, sold_count, sale_price, stock_quantity FROM books ORDER BY sold_count DESC LIMIT ?", limit));
        }
        String order = "revenue".equals(a.path("sort_by").asText("")) ? "revenue" : "quantity";
        return Map.of("scope", from + " đến " + to, "sorted_by", order,
                "books", jdbc.queryForList(
                        "SELECT oi.book_title AS title, SUM(oi.quantity) AS quantity, SUM(oi.total_price) AS revenue "
                                + "FROM order_items oi JOIN orders o ON o.id = oi.order_id "
                                + "WHERE o.order_status <> 'cancelled' AND o.created_at >= ? AND o.created_at < ? "
                                + "GROUP BY oi.book_id, oi.book_title ORDER BY " + order + " DESC LIMIT ?", fromTs, toTs, limit));
    }

    private Object lowStock(JsonNode a) {
        int threshold = a.path("threshold").asInt(10);
        int limit = limit(a, 10);
        Map<String, Object> overview = jdbc.queryForMap(
                "SELECT COUNT(*) AS total_titles, COALESCE(SUM(stock_quantity),0) AS total_units, "
                        + "COALESCE(SUM(stock_quantity * cost_price),0) AS inventory_value_at_cost FROM books");
        return Map.of("overview", overview, "threshold", threshold,
                "low_stock_books", jdbc.queryForList(
                        "SELECT title, stock_quantity, sold_count FROM books WHERE stock_quantity <= ? "
                                + "ORDER BY stock_quantity ASC LIMIT ?", threshold, limit));
    }

    private Object revenueByPeriod(JsonNode a, String fromTs, String toTs) {
        String fmt = "month".equals(a.path("group_by").asText("day")) ? "%Y-%m" : "%Y-%m-%d";
        return jdbc.queryForList(
                "SELECT DATE_FORMAT(created_at, '" + fmt + "') AS period, COUNT(*) AS orders, SUM(total_amount) AS revenue "
                        + "FROM orders WHERE order_status <> 'cancelled' AND created_at >= ? AND created_at < ? "
                        + "GROUP BY period ORDER BY period LIMIT 100", fromTs, toTs);
    }

    private Object byCategory(String fromTs, String toTs, LocalDate from, LocalDate to) {
        return Map.of("period", from + " đến " + to,
                "note", "Sách thuộc nhiều danh mục sẽ được tính ở từng danh mục, nên tổng các dòng có thể lớn hơn doanh thu thực",
                "categories", jdbc.queryForList(
                        "SELECT c.name AS category, SUM(oi.quantity) AS quantity, SUM(oi.total_price) AS revenue "
                                + "FROM order_items oi JOIN orders o ON o.id = oi.order_id "
                                + "JOIN book_categories bc ON bc.book_id = oi.book_id JOIN categories c ON c.id = bc.category_id "
                                + "WHERE o.order_status <> 'cancelled' AND o.created_at >= ? AND o.created_at < ? "
                                + "GROUP BY c.id, c.name ORDER BY revenue DESC LIMIT 20", fromTs, toTs));
    }

    private Object findBook(JsonNode a) {
        String kw = "%" + a.path("keyword").asText("") + "%";
        return jdbc.queryForList(
                "SELECT id, title, sale_price, cost_price, stock_quantity, sold_count, view_count, status "
                        + "FROM books WHERE title LIKE ? ORDER BY sold_count DESC LIMIT 10", kw);
    }

    private Object purchaseOrders(JsonNode a) {
        String status = a.path("status").asText("");
        String sql = "SELECT po.receipt_code, s.name AS supplier, po.status, po.total_items, po.total_amount, "
                + "po.payment_status, po.paid_amount, po.created_at FROM purchase_orders po "
                + "JOIN suppliers s ON s.id = po.supplier_id ";
        if (List.of("draft", "pending_approval", "completed", "cancelled").contains(status)) {
            return jdbc.queryForList(sql + "WHERE po.status = ? ORDER BY po.created_at DESC LIMIT 20", status);
        }
        return jdbc.queryForList(sql + "ORDER BY po.created_at DESC LIMIT 20");
    }

    private Object movements(JsonNode a) {
        String kw = "%" + a.path("keyword").asText("") + "%";
        return jdbc.queryForList(
                "SELECT b.title, m.movement_type, m.quantity_change, m.remaining_stock, m.reference_code, m.created_at "
                        + "FROM inventory_movements m JOIN books b ON b.id = m.book_id WHERE b.title LIKE ? "
                        + "ORDER BY m.created_at DESC LIMIT ?", kw, limit(a, 10));
    }

    // ---------- Tiện ích ----------

    private int limit(JsonNode a, int def) {
        return Math.max(1, Math.min(20, a.path("limit").asInt(def)));
    }

    private LocalDate date(JsonNode a, String key, LocalDate def) {
        try {
            String s = a.path(key).asText("");
            return s.isBlank() ? def : LocalDate.parse(s);
        } catch (Exception e) {
            return def;
        }
    }
}