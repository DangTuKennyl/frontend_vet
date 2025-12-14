import { useState, useEffect, useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Button, Card, Space, message, Spin, DatePicker } from "antd";
import { SaveOutlined, ShoppingCartOutlined } from "@ant-design/icons";

import apiClient from "../core/api";
import moment from "moment";

import PurchaseItemsTable from "../components/PurchaseItemsTable";
import ProductSelectModalPurchase from "../components/ProductSelectModalPurchase";
import PaymentModal from "../components/PaymentModal";

export default function PurchaseCreate() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(false);
  const [purchaseDate, setPurchaseDate] = useState(moment());
  const [items, setItems] = useState([]);

  const [modalVisible, setModalVisible] = useState(false);
  const [pmModalVisible, setPmModalVisible] = useState(false);

  // Sửa phiếu nhập
  useEffect(() => {
    if (!id) return;
    setLoading(true);

    apiClient
      .get(`/purchases/${id}`)
      .then((res) => {
        const p = res.data.data;

        setPurchaseDate(moment(p.purchase_date));

        setItems(
          p.details.map((d) => ({
            product_id: d.product_id,
            name: d.product_name,
            quantity: d.quantity,
            unit_cost: d.unit_cost,
          }))
        );
      })
      .catch(() => message.error("Không tải được phiếu nhập"))
      .finally(() => setLoading(false));
  }, [id]);

  const totalAmount = useMemo(
    () => items.reduce((sum, i) => sum + i.quantity * i.unit_cost, 0),
    [items]
  );

  // THÊM SP
  const addProduct = (p) => {
    setItems((prev) => {
      const exists = prev.find((x) => x.product_id === p.product_id);
      return exists
        ? prev.map((x) =>
            x.product_id === p.product_id
              ? { ...x, quantity: x.quantity + 1 }
              : x
          )
        : [
            ...prev,
            {
              product_id: p.product_id,
              name: p.name,
              quantity: 1,
              unit_cost: Number(p.cost_price || 0),
            },
          ];
    });

    setModalVisible(false);
  };

  // LƯU PHIẾU — mở modal chọn phương thức
  const savePurchase = () => {
    if (!items.length) return message.warning("Chưa có sản phẩm");
    setPmModalVisible(true);
  };

  // Xác nhận phương thức thanh toán từ modal
  const handlePaymentSelect = async (methodId) => {
    if (!methodId) return;

    try {
      setLoading(true);

      const body = {
        payment_method_id: methodId,
        status: "completed",
        purchase_date: purchaseDate.format("YYYY-MM-DD"),
        details: items.map((i) => ({
          product_id: i.product_id,
          quantity: i.quantity,
          unit_cost: i.unit_cost,
        })),
      };

      if (id) {
        await apiClient.put(`/purchases/${id}`, body);
        message.success("Đã cập nhật phiếu nhập");
      } else {
        await apiClient.post(`/purchases`, body);
        message.success("Đã tạo phiếu nhập");
      }

      setPmModalVisible(false);
      navigate("/purchases");
    } catch (err) {
      console.error(err);
      message.error("Lưu phiếu thất bại");
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <Spin tip="Đang tải..." />;

  return (
    <div style={{ padding: 16 }}>
      {/* HEADER */}
      <div
        style={{
          marginBottom: 16,
          padding: "12px 16px",
          background: "#ffffff",
          borderRadius: 8,
          border: "1px solid #e5e7eb",
        }}
      >
        <h2 style={{ margin: 0, color: "#2d3748" }}>
          🧾 {id ? "Sửa phiếu nhập" : "Tạo phiếu nhập mới"}
        </h2>
        <p style={{ margin: "4px 0 0", color: "#718096", fontSize: 13 }}>
          Nhập kho thuốc, vật tư và sản phẩm cho cửa hàng thú y
        </p>
      </div>

      <Space direction="vertical" size="middle" style={{ width: "100%" }}>
        {/* NGÀY NHẬP */}
        <div
          style={{
            padding: 12,
            background: "#ffffff",
            borderRadius: 8,
            border: "1px solid #e5e7eb",
          }}
        >
          <Space align="center">
            <span style={{ fontWeight: 500 }}>📅 Ngày nhập:</span>
            <DatePicker
              value={purchaseDate}
              disabled
              onChange={setPurchaseDate}
              format="DD/MM/YYYY HH:mm"
              placeholder="Chọn ngày nhập"
            />
          </Space>
        </div>

        {/* DANH SÁCH SP */}
        <Card
          title="📦 Danh sách sản phẩm"
          bordered
          style={{ borderRadius: 8 }}
        >
          <Button
            icon={<ShoppingCartOutlined />}
            style={{ marginBottom: 12 }}
            onClick={() => setModalVisible(true)}
          >
            Chọn sản phẩm
          </Button>

          <PurchaseItemsTable items={items} setItems={setItems} />

          {/* TỔNG TIỀN */}
          <Card
            style={{
              width: 340,
              marginLeft: "auto",
              textAlign: "right",
              marginTop: 16,
              borderRadius: 8,
              border: "1px solid #e5e7eb",
              background: "#f7fafc",
            }}
            title="💰 Tổng cộng"
          >
            <h3 style={{ margin: "0 0 8px", color: "#2f855a" }}>
              {totalAmount.toLocaleString("vi-VN")} ₫
            </h3>

            <Button
              type="primary"
              icon={<SaveOutlined />}
              loading={loading}
              style={{
                width: "100%",
                background: "#38a169",
                border: "none",
              }}
              onClick={savePurchase}
            >
              {id ? "Cập nhật phiếu nhập" : "Lưu phiếu nhập"}
            </Button>
          </Card>
        </Card>
      </Space>

      {/* MODAL CHỌN SP */}
      <ProductSelectModalPurchase
        open={modalVisible}
        onClose={() => setModalVisible(false)}
        onSelect={addProduct}
      />

      {/* MODAL THANH TOÁN */}
      <PaymentModal
        visible={pmModalVisible}
        onOk={handlePaymentSelect}
        onCancel={() => setPmModalVisible(false)}
      />
    </div>
  );
}
