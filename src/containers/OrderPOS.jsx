import { useState, useEffect } from "react";
import {
  Button,
  Space,
  Select,
  Card,
  message,
  Typography,
  Modal,
} from "antd";
import {
  ShoppingCartOutlined,
  CreditCardOutlined,
  DollarOutlined,
} from "@ant-design/icons";

import apiClient from "../core/api";
import ProductSelectModal from "../components/ProductSelectModal";
import CartTable from "../components/CartTable";
import usePosCalculator from "../hooks/usePosCalculator";
import OnlinePaymentModal from "../components/OnlinePaymentModal";

import "../styles/OrderPOS.css";

const { Title } = Typography;

function OrderPOS() {
  const [cart, setCart] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [promotions, setPromotions] = useState([]);

  const [selectedCustomer, setSelectedCustomer] = useState(undefined);
  const [selectedPromotion, setSelectedPromotion] = useState(undefined);

  // Modal chọn sản phẩm
  const [modalProduct, setModalProduct] = useState(false);

  // Modal chọn phương thức thanh toán (mới thêm)
  const [paymentModalVisible, setPaymentModalVisible] = useState(false);

  // Modal PayOS
  const [onlineModalOpen, setOnlineModalOpen] = useState(false);
  const [onlinePayment, setOnlinePayment] = useState(null);
  const [onlineLoading, setOnlineLoading] = useState(false);

  const { subtotal, discountPercent, discount, total } = usePosCalculator(
    cart,
    selectedPromotion,
    promotions
  );

  // Generate mã hóa đơn
  const generateOrderNumber = () => {
    const d = new Date();
    return `HD-${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}-${String(d.getHours()).padStart(2, "0")}${String(d.getMinutes()).padStart(2, "0")}${String(d.getSeconds()).padStart(2, "0")}`;
  };

  // Load khách hàng & khuyến mãi
  useEffect(() => {
    (async () => {
      try {
        const [cus, promo] = await Promise.all([
          apiClient.get("/customers", { params: { page: 1, limit: 200 } }),
          apiClient.get("/promotions", { params: { page: 1, limit: 200 } }),
        ]);
        setCustomers(cus.data.data || []);
        setPromotions(promo.data.data || []);
      } catch (err) {
        console.error(err);
        message.error("Lỗi tải danh sách khách hàng / khuyến mãi");
      }
    })();
  }, []);

  // Thêm sản phẩm vào giỏ
  const addToCart = (product) => {
    setCart((prev) => {
      const exist = prev.find((p) => p.product_id === product.product_id);

      if (exist) {
        if (product.stock && exist.quantity + 1 > product.stock) {
          message.warning("Vượt quá tồn kho");
          return prev;
        }
        return prev.map((p) =>
          p.product_id === product.product_id
            ? { ...p, quantity: exist.quantity + 1 }
            : p
        );
      }

      return [...prev, { ...product, quantity: 1 }];
    });
  };

  // Thanh toán tiền mặt
  const handleCashCheckout = async () => {
    const order_number = generateOrderNumber();

    try {
      await apiClient.post("/orders", {
        order_number,
        customer_id: selectedCustomer,
        promotion_id: selectedPromotion,
        payment_method_id: 1, // tiền mặt
        status: "completed",
        details: cart.map((p) => ({
          product_id: p.product_id,
          quantity: p.quantity,
          price: p.price,
        })),
      });

      message.success("Thanh toán tiền mặt thành công!");
      resetCart();
    } catch (err) {
      console.error(err);
      message.error("Không thể tạo hóa đơn tiền mặt");
    }
  };

  // Thanh toán Online PayOS
  const handleOnlineCheckout = async () => {
    try {
      setOnlineLoading(true);

      const order_number = generateOrderNumber();

      // 1. Tạo đơn hàng pending
      await apiClient.post("/orders", {
        order_number,
        customer_id: selectedCustomer,
        promotion_id: selectedPromotion,
        payment_method_id: 2, // PayOS
        status: "pending",
        details: cart.map((p) => ({
          product_id: p.product_id,
          quantity: p.quantity,
          price: p.price,
        })),
      });

      // 2. Tạo link PayOS
      await apiClient.post("/payments/payos", {
        orderNumber: order_number,
        amount: total,
        description: `Pay-${order_number}`.substring(0, 25),
        type: "order",
        returnUrl: `${window.location.origin}/orders`,
        cancelUrl: `${window.location.origin}/orders`,
      });

      // 3. Lấy thông tin thanh toán mới nhất
      const latestRes = await apiClient.get(
        `/payments/latest?orderNumber=${order_number}`
      );
      let p = latestRes.data?.data;

      if (!p) {
        message.error("Không tìm thấy thông tin thanh toán");
        return;
      }

      const rawQR = p.qr_base64 || p.qrCode || p.data?.qrCode || null;
      p.qrCode = rawQR;

      setOnlinePayment(p);
      setOnlineModalOpen(true);
      message.success("Đã tạo yêu cầu thanh toán online");

      // Reset giỏ hàng ngay sau khi tạo link thành công
      resetCart();
    } catch (err) {
      console.error(err);
      message.error("Không thể tạo thanh toán online");
    } finally {
      setOnlineLoading(false);
    }
  };

  // Reset giỏ hàng sau khi thanh toán thành công hoặc tạo link PayOS
  const resetCart = () => {
    setCart([]);
    setSelectedCustomer(undefined);
    setSelectedPromotion(undefined);
  };

  // Bấm nút "Thanh toán" → hiện modal chọn phương thức
  const handleCheckout = () => {
    if (!cart.length) {
      return message.warning("Giỏ hàng trống!");
    }
    setPaymentModalVisible(true);
  };

  // Khi chọn phương thức trong modal
  const proceedWithPayment = (type) => {
    setPaymentModalVisible(false);
    if (type === 1) handleCashCheckout();
    if (type === 2) handleOnlineCheckout();
  };

  // Refresh trạng thái thanh toán PayOS
  const refreshPaymentStatus = async (payCode) => {
    if (!payCode) return;
    try {
      const res = await apiClient.get(`/payments/${payCode}`);
      const updated = res.data.data;

      setOnlinePayment((prev) => ({
        ...prev,
        status: updated.status,
      }));

      if (updated.status === "completed") {
        message.success("Thanh toán thành công!");
      }
    } catch (err) {
      console.error(err);
      message.error("Không thể cập nhật trạng thái thanh toán");
    }
  };

  return (
    <div className="pos-container">
      <div className="pos-header">
        <Title level={3}>Bán hàng (POS)</Title>
      </div>

      <div className="pos-actions">
        <Space>
          <Button
            size="large"
            icon={<ShoppingCartOutlined />}
            onClick={() => setModalProduct(true)}
          >
            Chọn sản phẩm
          </Button>

          <Select
            placeholder="Khách hàng"
            style={{ width: 180 }}
            size="large"
            allowClear
            value={selectedCustomer}
            onChange={setSelectedCustomer}
            options={customers.map((c) => ({
              label: c.name,
              value: c.customer_id,
            }))}
          />

          <Select
            placeholder="Khuyến mãi"
            style={{ width: 180 }}
            size="large"
            allowClear
            value={selectedPromotion}
            onChange={setSelectedPromotion}
            options={promotions.map((p) => ({
              label: p.name,
              value: p.promotion_id,
            }))}
          />
        </Space>
      </div>

      <div className="pos-cart-wrapper">
        <CartTable cart={cart} setCart={setCart} />
      </div>

      <Card className="pos-summary">
        <div className="pos-summary-row">
          <span>Tạm tính:</span>
          <span>{subtotal.toLocaleString()} đ</span>
        </div>
        <div className="pos-summary-row">
          <span>Giảm giá ({discountPercent || 0}%):</span>
          <span>{discount.toLocaleString()} đ</span>
        </div>
        <div className="pos-summary-total">
          <span>Tổng cộng:</span>
          <span>{total.toLocaleString()} đ</span>
        </div>

        <Button
          type="primary"
          size="large"
          block
          loading={onlineLoading}
          onClick={handleCheckout}
        >
          Thanh toán
        </Button>
      </Card>

      {/* Modal chọn phương thức thanh toán */}
      <Modal
        title="Chọn phương thức thanh toán"
        open={paymentModalVisible}
        onCancel={() => setPaymentModalVisible(false)}
        footer={null}
        destroyOnClose
        width={400}
      >
        <Space direction="vertical" style={{ width: "100%" }} size="middle">
          <Button
            size="large"
            block
            icon={<DollarOutlined />}
            onClick={() => proceedWithPayment(1)}
          >
            Thanh toán tiền mặt
          </Button>

          <Button
            type="primary"
            size="large"
            block
            icon={<CreditCardOutlined />}
            loading={onlineLoading}
            onClick={() => proceedWithPayment(2)}
          >
            Thanh toán Online (PayOS)
          </Button>
        </Space>
      </Modal>

      {/* Modal chọn sản phẩm */}
      <ProductSelectModal
        visible={modalProduct}
        onClose={() => setModalProduct(false)}
        onSelect={addToCart}
      />

      {/* Modal hiển thị QR PayOS */}
      <OnlinePaymentModal
        open={onlineModalOpen}
        data={onlinePayment}
        loading={onlineLoading}
        onClose={() => setOnlineModalOpen(false)}
        onRefresh={refreshPaymentStatus}
      />
    </div>
  );
}

export default OrderPOS;