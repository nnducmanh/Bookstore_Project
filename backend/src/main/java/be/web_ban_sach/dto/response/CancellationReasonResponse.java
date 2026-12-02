package be.web_ban_sach.dto.response;

import lombok.*;

/**
 * Thống kê phân tích lý do hủy đơn hàng.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CancellationReasonResponse {

    private String reason;

    private Long count;

    private Double percent;
}
