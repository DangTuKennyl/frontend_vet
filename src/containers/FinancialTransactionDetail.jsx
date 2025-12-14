// src/components/FinancialTransactionDetail.jsx
import { useEffect, useState } from "react";
import { Drawer, Descriptions, Tag, message } from "antd";
import apiClient from "../core/api";

const TYPE_COLORS = { income: "green", expense: "red", other: "default" };

function fmtCurrency(v) {
  return `${Number(v || 0).toLocaleString("vi-VN")} ₫`;
}
function fmtDate(d) {
  const t = d ? new Date(d) : null;
  return t && !isNaN(t) ? t.toLocaleDateString("vi-VN") : "—";
}

export default function FinancialTransactionDetail({ open, id, onClose }) {
  const [data, setData] = useState(null);

  useEffect(() => {
    if (!open || !id) return;
    (async () => {
      try {
        const res = await apiClient.get(`/financial-transactions/${id}`);
        setData(res.data?.data || null);
      } catch {
        message.error("Không tải được chi tiết giao dịch");
      }
    })();
  }, [open, id]);

  return (
    <Drawer
      width={560}
      open={open}
      onClose={onClose}
      title="Chi tiết giao dịch tài chính"
    >
      {!data ? (
        "Đang tải..."
      ) : (
        <Descriptions bordered size="small" column={2}>
          <Descriptions.Item label="Mã GD" span={2}>
            {data.transaction_id}
          </Descriptions.Item>
          <Descriptions.Item label="Loại">
            <Tag color={TYPE_COLORS[data.type] || "default"}>{data.type}</Tag>
          </Descriptions.Item>
          <Descriptions.Item label="Trạng thái">
            {data.status || "—"}
          </Descriptions.Item>
          <Descriptions.Item label="Số tiền">
            {fmtCurrency(data.amount)}
          </Descriptions.Item>
          <Descriptions.Item label="Ngày">
            {fmtDate(data.transaction_date)}
          </Descriptions.Item>
          <Descriptions.Item label="PT Thanh toán" span={2}>
            {data.payment_method || data.payment_method_name || "—"}
          </Descriptions.Item>
          <Descriptions.Item label="Người trả/nhận" span={2}>
            {data.payer_receiver_name || data.employee_name || "—"}
          </Descriptions.Item>
          <Descriptions.Item label="Đơn hàng liên kết" span={2}>
            {data.order_number ? `${data.order_number} (order_id: ${data.related_order_id})` : "—"}
          </Descriptions.Item>
          <Descriptions.Item label="Phiếu nhập liên kết" span={2}>
            {data.purchase_number
              ? `${data.purchase_number} (purchase_id: ${data.related_purchase_id})`
              : "—"}
          </Descriptions.Item>
        </Descriptions>
      )}
    </Drawer>
  );
}
