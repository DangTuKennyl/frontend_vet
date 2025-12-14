import { useEffect, useState } from "react";
import { Descriptions, Table, Button, message, Card } from "antd";
import { useNavigate, useParams } from "react-router-dom";
import apiClient from "../core/api";
import moment from "moment";

function OrderDetail() {
  const { id } = useParams(); // id chính là order_id hoặc order_number tùy API
  const navigate = useNavigate();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true); // eslint-disable-line no-unused-vars

  const fetchDetail = async () => {
    try {
      const res = await apiClient.get(`/orders/${id}`);
      setOrder(res.data.data);
    } catch (err) {
      message.error("Không tải được chi tiết hóa đơn");
      console.error(err);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchDetail();
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  const downloadInvoice = async () => {
    try {
      const response = await apiClient.get(`/orders/${id}/invoice`, {
        responseType: "blob",
      });
      const blob = new Blob([response.data], { type: "application/pdf" });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `invoice-${order.order_number}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error(err);
      message.error("Không thể tải hóa đơn");
    }
  };

  if (!order) return null;

  const columns = [
    { title: "Sản phẩm", dataIndex: "product_name" },
    { title: "Số lượng", dataIndex: "quantity" },
    {
      title: "Đơn giá",
      dataIndex: "price",
      render: (v) => `${Number(v).toLocaleString()} đ`,
    },
    {
      title: "Thành tiền",
      render: (_, r) => `${(r.quantity * r.price).toLocaleString()} đ`,
    },
  ];

  const total = order.details?.reduce(
    (sum, i) => sum + i.quantity * i.price,
    0
  );

  return (
    <div>
      <Button onClick={() => navigate("/orders")} style={{ marginBottom: 16 }}>
        Quay lại
      </Button>

      <Card title="Thông tin hóa đơn" style={{ marginBottom: 16 }}>
        <Descriptions bordered size="middle">
          <Descriptions.Item label="Số hóa đơn">
            {order.order_number}
          </Descriptions.Item>
          <Descriptions.Item label="Ngày tạo">
            {moment(order.order_date).format("DD/MM/YYYY")}
          </Descriptions.Item>
          <Descriptions.Item label="Trạng thái">
            {order.status}
          </Descriptions.Item>

          <Descriptions.Item label="Khách hàng" span={3}>
            {order.customer_name || "—"}
          </Descriptions.Item>
          <Descriptions.Item label="Thu ngân" span={3}>
            {order.employee_name || "—"}
          </Descriptions.Item>
          <Descriptions.Item label="Thanh toán bằng" span={3}>
            {order.payment_method || "—"}
          </Descriptions.Item>

          <Descriptions.Item label="Khuyến mãi" span={3}>
            {order.promotion_name || "Không áp dụng"}
          </Descriptions.Item>
        </Descriptions>
      </Card>

      <Card title="Danh sách sản phẩm">
        <Table
          columns={columns}
          dataSource={order.details || []}
          rowKey={(r) => r.product_name + r.price}
          pagination={false}
        />
      </Card>

      <Card style={{ width: 300, marginTop: 16 }}>
        <h3>Tổng tiền: {total?.toLocaleString()} đ</h3>
        <Button type="primary" block onClick={downloadInvoice}>
          In hóa đơn
        </Button>
      </Card>
    </div>
  );
}

export default OrderDetail;
