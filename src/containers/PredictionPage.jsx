import React, { useEffect, useState, useMemo } from "react";
import {
  Table,
  Button,
  Modal,
  Tag,
  message,
  Typography,
  Card,
  Input,
  Space,
  Divider,
  Row,
  Col,
  Select,
  Tabs,
} from "antd";
import Highcharts from "highcharts";
import HighchartsReact from "highcharts-react-official";
import apiClient from "../core/api";

const { Title, Text } = Typography;
const { Search } = Input;

// ===============================
// TAG URGENCY UI
// ===============================
const urgencyTag = (level) => {
  const map = {
    high: { color: "red", label: "Cực kỳ cấp bách" },
    medium: { color: "orange", label: "Khá cấp bách" },
    low: { color: "blue", label: "Nên nhập" },
    info: { color: "green", label: "Ổn định" },
  };
  return <Tag color={map[level].color}>{map[level].label}</Tag>;
};

export default function PredictionPage() {
  const [data, setData] = useState([]);
  const [openDetail, setOpenDetail] = useState(false);
  const [detail, setDetail] = useState(null);

  // chatbot
  const [chatOpen, setChatOpen] = useState(false);
  const [chatMsg, setChatMsg] = useState("");
  const [chatReply, setChatReply] = useState("");

  // filter state
  const [searchTerm, setSearchTerm] = useState("");
  const [urgencyFilter, setUrgencyFilter] = useState("");
  const [sortOrder, setSortOrder] = useState("desc");

  // ===============================
  // FETCH DATA
  // ===============================
  const [aiStatus, setAiStatus] = useState("idle"); // idle | processing
  const fetchData = async () => {
    const start = Date.now(); // bắt đầu đo thời gian

    try {
      const res = await apiClient.get("/predictions");

      const duration = Date.now() - start; // tính thời gian trả về

      // Nếu API mất > 1500 ms, coi như AI đang xử lý ở backend
      if (duration > 1500) {
        setAiStatus("processing");
      } else {
        setAiStatus("idle");
      }

      setData(res.data.data || []);
    } catch (err) {
      console.error(err);
      message.error("Không tải được dữ liệu dự đoán!");
    }
  };

  useEffect(() => {
    fetchData();
    const timer = setInterval(fetchData, 10000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const checkAI = async () => {
      try {
        const res = await apiClient.get("/predictions/status");
        setAiStatus(res.data.status);
      } catch {
        setAiStatus("idle");
      }
    };

    checkAI();
    const interval = setInterval(checkAI, 3000);
    return () => clearInterval(interval);
  }, []);

  // ===============================
  // FILTERED DATA
  // ===============================
  const filteredData = useMemo(() => {
    return data
      .filter((d) =>
        d.product_name.toLowerCase().includes(searchTerm.toLowerCase())
      )
      .filter((d) => (urgencyFilter ? d.urgency === urgencyFilter : true))
      .sort((a, b) => {
        if (sortOrder === "desc") return b.recommended_qty - a.recommended_qty;
        return a.recommended_qty - b.recommended_qty;
      });
  }, [data, searchTerm, urgencyFilter, sortOrder]);

  // ===============================
  // TABLE COLUMNS
  // ===============================
  const columns = [
    { title: "Sản phẩm", dataIndex: "product_name" },
    { title: "Tồn kho", dataIndex: "stock" },
    { title: "Tối thiểu", dataIndex: "minimum_inventory" },
    // {
    //   title: "AI dự đoán số lượng bán tháng tới",
    //   dataIndex: "predicted_quantity",
    //   render: (v) => <b>{v}</b>,
    // },
    {
      title: "Đề xuất nhập",
      dataIndex: "recommended_qty",
      render: (qty) => <b style={{ color: "#d48806" }}>{qty}</b>,
    },
    { title: "Ngày đề xuất", dataIndex: "recommended_date" },
    {
      title: "Mức độ",
      dataIndex: "urgency",
      render: urgencyTag,
    },
    {
      title: "Chi tiết",
      render: (_, r) => (
        <Button
          type="link"
          onClick={() => {
            setDetail(r);
            setOpenDetail(true);
          }}
        >
          Xem
        </Button>
      ),
    },
  ];

  // ===============================
  // CHART - HIGHCHARTS
  // ===============================
  const chartOptions = {
    title: { text: "Xu hướng đề xuất nhập kho theo sản phẩm" },
    xAxis: {
      categories: filteredData.map((d) => d.product_name),
    },
    yAxis: { title: { text: "Số lượng cần nhập" } },
    series: [
      {
        name: "Số lượng đề xuất",
        data: filteredData.map((d) => d.recommended_qty),
        type: "column",
        color: "#fa8c16",
      },
    ],
    credits: { enabled: false },
  };

  // ===============================
  // CHATBOT SEND
  // ===============================
  const sendChat = async () => {
    try {
      const res = await apiClient.post("/chatbot", { message: chatMsg });
      setChatReply(res.data.reply);
    } catch {
      setChatReply("AI hiện không trả lời được!");
    }
  };

  return (
    <div style={{ padding: 25, opacity: aiStatus === "processing" ? 0.5 : 1 }}>
      <Title level={3}>🤖 Dự Đoán Nhập Kho Bằng AI</Title>
      {aiStatus === "processing" ? (
        <div
          style={{
            background: "#fffbe6",
            padding: 10,
            borderRadius: 6,
            border: "1px solid #ffe58f",
            marginBottom: 15,
            fontWeight: 500,
            color: "#ad8b00",
          }}
        >
          ⏳ AI đang chạy dự đoán… Vui lòng chờ dữ liệu cập nhật!
        </div>
      ) : (
        <div
          style={{
            background: "#f6ffed",
            padding: 10,
            borderRadius: 6,
            border: "1px solid #b7eb8f",
            marginBottom: 15,
            fontWeight: 500,
            color: "#389e0d",
          }}
        > 
          ✅ Kết quả hiện tại là mới nhất. AI đang không tính toán.
        </div>
      )}

      {/* FILTER SECTION */}
      <Card style={{ marginBottom: 20 }}>
        <Row gutter={16}>
          <Col span={8}>
            <Search
              placeholder="Tìm theo tên sản phẩm..."
              allowClear
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </Col>

          <Col span={6}>
            <Select
              style={{ width: "100%" }}
              placeholder="Lọc mức độ"
              allowClear
              onChange={setUrgencyFilter}
            >
              <Select.Option value="high">Cực kỳ cấp bách</Select.Option>
              <Select.Option value="medium">Khá cấp bách</Select.Option>
              <Select.Option value="low">Nên nhập</Select.Option>
              <Select.Option value="info">Ổn định</Select.Option>
            </Select>
          </Col>

          <Col span={6}>
            <Select
              style={{ width: "100%" }}
              placeholder="Sắp xếp theo đề xuất nhập"
              defaultValue="desc"
              onChange={setSortOrder}
            >
              <Select.Option value="desc">Giảm dần</Select.Option>
              <Select.Option value="asc">Tăng dần</Select.Option>
            </Select>
          </Col>

          {/* <Col span={4}>
            <Button onClick={() => setChatOpen(true)} block>
              💬 Chat với AI
            </Button>
          </Col> */}
        </Row>
      </Card>

      <Tabs defaultActiveKey="1" style={{ marginTop: 10 }}>
        {/* =============================== */}
        {/* TAB 1: CARDS VIEW */}
        {/* =============================== */}
        <Tabs.TabPane tab="📦 Thẻ sản phẩm" key="1">
          <Row gutter={[16, 16]}>
            {filteredData.map((item) => (
              <Col xs={24} md={12} lg={8} key={item.prediction_id}>
                <Card
                  hoverable
                  onClick={() => {
                    setDetail(item);
                    setOpenDetail(true);
                  }}
                >
                  <Title level={5}>{item.product_name}</Title>
                  <p>
                    Tồn kho: <b>{item.stock}</b>
                  </p>
                  <p>Tối thiểu: {item.minimum_inventory}</p>
                  <p>
                    <Text strong>Ngày đề xuất nhập:</Text>{" "}
                    <span style={{ color: "#722ed1", fontWeight: 500 }}>
                      {item.recommended_date}
                    </span>
                  </p>
                  <p>
                    Đề xuất nhập:{" "}
                    <b style={{ color: "#d46b08" }}>{item.recommended_qty}</b>
                  </p>
                  {urgencyTag(item.urgency)}
                </Card>
              </Col>
            ))}
          </Row>
        </Tabs.TabPane>

        {/* =============================== */}
        {/* TAB 2: CHART VIEW */}
        {/* =============================== */}
        <Tabs.TabPane tab="📊 Biểu đồ AI" key="2">
          <Card style={{ marginBottom: 25 }}>
            <HighchartsReact highcharts={Highcharts} options={chartOptions} />
          </Card>
        </Tabs.TabPane>

        {/* =============================== */}
        {/* TAB 3: TABLE VIEW */}
        {/* =============================== */}
        <Tabs.TabPane tab="📋 Bảng chi tiết" key="3">
          <Table
            columns={columns}
            dataSource={filteredData}
            rowKey="prediction_id"
            pagination={{ pageSize: 10 }}
          />
        </Tabs.TabPane>
      </Tabs>

      {/* DETAIL MODAL */}
      <Modal
        open={openDetail}
        onCancel={() => setOpenDetail(false)}
        footer={null}
        title="📦 Chi tiết đề xuất của AI"
      >
        {detail && (
          <>
            <p>
              <Text strong>Sản phẩm: </Text> {detail.product_name}
            </p>
            <p>
              <Text strong>Ngày đề xuất: </Text> {detail.recommended_date}
            </p>
            <p>
              <Text strong>Số lượng đề xuất: </Text>
              <b style={{ color: "#d46b08" }}>{detail.recommended_qty}</b>
            </p>
            <p>
              <Text strong>Mức độ ưu tiên: </Text> {urgencyTag(detail.urgency)}
            </p>

            <Divider />

            <p>
              <Text strong>GIẢI THÍCH TỪ AI:</Text>
            </p>
            <p
              style={{ whiteSpace: "pre-line", lineHeight: 1.7, marginTop: 10 }}
            >
              {detail.explanation}
            </p>
          </>
        )}
      </Modal>

      {/* CHATBOT */}
      <Modal
        open={chatOpen}
        onCancel={() => setChatOpen(false)}
        footer={null}
        title="💬 Chat với AI"
      >
        <Input.TextArea
          rows={3}
          placeholder="Hỏi AI về tồn kho, dự đoán..."
          value={chatMsg}
          onChange={(e) => setChatMsg(e.target.value)}
        />

        <Button type="primary" style={{ marginTop: 10 }} onClick={sendChat}>
          Gửi
        </Button>

        {chatReply && (
          <Card style={{ marginTop: 15 }}>
            <b>AI:</b> <br />
            {chatReply}
          </Card>
        )}
      </Modal>
    </div>
  );
}
