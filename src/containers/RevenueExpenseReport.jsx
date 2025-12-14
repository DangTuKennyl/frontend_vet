import { useEffect, useMemo, useState } from "react";
import {
  Card,
  Row,
  Col,
  Space,
  Button,
  DatePicker,
  Select,
  message,
} from "antd";
import { ReloadOutlined, BarChartOutlined } from "@ant-design/icons";
import Highcharts from "highcharts";
import HighchartsReact from "highcharts-react-official";
import apiClient from "../core/api";
import { quickRanges, toYMD, currency } from "../utils/date";

const { RangePicker } = DatePicker;

export default function RevenueExpenseReport() {
  const [rows, setRows] = useState([]);
  const [pmList, setPmList] = useState([]);
  const [pmId, setPmId] = useState();
  const [range, setRange] = useState([]);
  const [loading, setLoading] = useState(false);
  const [activeQuick, setActiveQuick] = useState(null);

  // ===== Lấy danh sách phương thức thanh toán =====
  useEffect(() => {
    apiClient
      .get("/payment-methods", { params: { page: 1, limit: 200 } })
      .then((res) => setPmList(res.data?.data || []))
      .catch(() => {});
  }, []);

  // ===== Lấy dữ liệu từ financial_transactions =====
  const fetchData = async (start, end, payment_method_id) => {
    setLoading(true);
    try {
      const res = await apiClient.get("/reports/revenue-expense", {
        params: {
          ...(start && end ? { start_date: start, end_date: end } : {}),
          ...(payment_method_id ? { payment_method_id } : {}),
        },
      });
      setRows(res.data?.data || []);
    } catch {
      message.error("Lỗi tải dữ liệu báo cáo");
    } finally {
      setLoading(false);
    }
  };

  // ===== Các thao tác lọc nhanh =====
  const applyQuick = (key, fn) => {
    const [s, e] = fn();
    setActiveQuick(key);
    setRange([s, e]);
    fetchData(s, e, pmId);
  };

  const onChangeRange = (v) => {
    if (!v?.[0] || !v?.[1]) {
      setRange([]);
      fetchData();
      return;
    }
    const s = toYMD(v[0]?.$d || v[0]);
    const e = toYMD(v[1]?.$d || v[1]);
    setActiveQuick(null);
    setRange([s, e]);
    fetchData(s, e, pmId);
  };

  const onChangePM = (id) => {
    setPmId(id);
    fetchData(range?.[0], range?.[1], id);
  };

  // ===== Khi load lần đầu → mặc định “Tháng này” =====
  useEffect(() => {
    const [s, e] = quickRanges.thisMonth();
    setActiveQuick("thisMonth");
    setRange([s, e]);
    fetchData(s, e);
  }, []);

  // ===== Tính tổng =====
  const totals = useMemo(() => {
    const revenue = rows.reduce((s, r) => s + Number(r.revenue || 0), 0);
    const expense = rows.reduce((s, r) => s + Number(r.expense || 0), 0);

    const debtIncome = rows.reduce((s, r) => s + Number(r.debt_income || 0), 0);
    const debtExpense = rows.reduce(
      (s, r) => s + Number(r.debt_expense || 0),
      0
    );

    return {
      revenue,
      expense,
      debtIncome, // công nợ phải thu
      debtExpense, // công nợ phải trả
      net: revenue - expense,
    };
  }, [rows]);

  // ===== Biểu đồ Highcharts =====
  const categories = rows.map((r) => r.supplier_name || "Không rõ");

  const opt = {
    chart: { type: "column" },
    title: { text: "Doanh thu – Chi phí – Công nợ theo Nhà cung cấp" },
    xAxis: { categories },
    yAxis: {
      title: { text: "Số tiền (VNĐ)" },
    },
    tooltip: {
      shared: true,
      valueSuffix: " ₫",
    },
    series: [
      {
        name: "Doanh thu",
        data: rows.map((r) => Number(r.revenue || 0)),
        color: "#52c41a",
      },
      {
        name: "Chi phí",
        data: rows.map((r) => Number(r.expense || 0)),
        color: "#ff4d4f",
      },
      {
        name: "Công nợ phải thu",
        data: rows.map((r) => Number(r.debt_income || 0)),
        color: "#1890ff",
      },
      {
        name: "Công nợ phải trả",
        data: rows.map((r) => Number(r.debt_expense || 0)),
        color: "#faad14",
      },
    ],
    credits: { enabled: false },
  };

  const cardStyle = {
    borderRadius: 12,
    padding: "16px 20px",
  };

  const valueStyle = {
    fontSize: "1.6rem",
    fontWeight: 700,
    margin: 0,
  };

  const iconStyle = {
    fontSize: "2rem",
    opacity: 0.7,
    marginBottom: 8,
  };

  return (
    <div>
      <h2>
        <BarChartOutlined /> Báo cáo Doanh thu – Chi phí
      </h2>

      <Space style={{ marginBottom: 12, flexWrap: "wrap" }}>
        <RangePicker onChange={onChangeRange} />
        <Select
          allowClear
          placeholder="Phương thức thanh toán"
          style={{ width: 240 }}
          value={pmId}
          onChange={onChangePM}
          options={pmList.map((pm) => ({
            label: pm.name,
            value: pm.payment_method_id,
          }))}
        />
        <Button
          type={activeQuick === "today" ? "primary" : "default"}
          onClick={() => applyQuick("today", quickRanges.today)}
        >
          Hôm nay
        </Button>
        <Button
          type={activeQuick === "thisWeek" ? "primary" : "default"}
          onClick={() => applyQuick("thisWeek", quickRanges.thisWeek)}
        >
          Tuần này
        </Button>
        <Button
          type={activeQuick === "thisMonth" ? "primary" : "default"}
          onClick={() => applyQuick("thisMonth", quickRanges.thisMonth)}
        >
          Tháng này
        </Button>
        <Button
          type={activeQuick === "thisYear" ? "primary" : "default"}
          onClick={() => applyQuick("thisYear", quickRanges.thisYear)}
        >
          Năm nay
        </Button>
        <Button
          icon={<ReloadOutlined />}
          onClick={() => {
            setRange([]);
            setActiveQuick(null);
            setPmId(undefined);
            fetchData();
          }}
        >
          Reset
        </Button>
      </Space>

      {/* Tổng quan doanh thu - chi phí - lợi nhuận */}
      <Row gutter={[16, 16]} style={{ marginBottom: 12 }}>
        <Col xs={12} md={6}>
          <Card style={cardStyle} loading={loading}>
            <div style={{ ...iconStyle, color: "#52c41a" }}>💰</div>
            <div style={{ fontSize: 14, opacity: 0.7 }}>Tổng Doanh thu</div>
            <h2 style={{ ...valueStyle, color: "#2ecc71" }}>
              {currency(totals.revenue)}
            </h2>
          </Card>
        </Col>

        <Col xs={12} md={6}>
          <Card style={cardStyle} loading={loading}>
            <div style={{ ...iconStyle, color: "#ff4d4f" }}>📉</div>
            <div style={{ fontSize: 14, opacity: 0.7 }}>Tổng Chi phí</div>
            <h2 style={{ ...valueStyle, color: "#e74c3c" }}>
              {currency(totals.expense)}
            </h2>
          </Card>
        </Col>

        <Col xs={12} md={6}>
          <Card style={cardStyle} loading={loading}>
            <div style={{ ...iconStyle, color: "#1890ff" }}>📘</div>
            <div style={{ fontSize: 14, opacity: 0.7 }}>Công nợ phải thu</div>
            <h2 style={{ ...valueStyle, color: "#3498db" }}>
              {currency(totals.debtIncome)}
            </h2>
          </Card>
        </Col>

        <Col xs={12} md={6}>
          <Card style={cardStyle} loading={loading}>
            <div style={{ ...iconStyle, color: "#faad14" }}>📙</div>
            <div style={{ fontSize: 14, opacity: 0.7 }}>Công nợ phải trả</div>
            <h2 style={{ ...valueStyle, color: "#f39c12" }}>
              {currency(totals.debtExpense)}
            </h2>
          </Card>
        </Col>
      </Row>

      <Row style={{ marginBottom: 12 }}>
        <Col span={24}>
          <Card
            style={{
              ...cardStyle,
              background:
                totals.net >= 0
                  ? "linear-gradient(135deg, #d4faff, #e8fff4)"
                  : "linear-gradient(135deg, #fff4d4, #ffe9e6)",
              border: "none",
            }}
            loading={loading}
          >
            <div style={{ ...iconStyle, fontSize: "2.3rem" }}>
              {totals.net >= 0 ? "🚀" : "⚠️"}
            </div>

            <div style={{ fontSize: 15, fontWeight: 600, opacity: 0.8 }}>
              Lợi nhuận (Doanh thu - Chi phí)
            </div>

            <h1
              style={{
                fontSize: "2.4rem",
                margin: 0,
                fontWeight: 800,
                color: totals.net >= 0 ? "#0f9f8a" : "#d35400",
              }}
            >
              {currency(totals.net)}
            </h1>
          </Card>
        </Col>
      </Row>

      {/* Biểu đồ */}
      <Card style={{ marginTop: 20 }}>
        <HighchartsReact highcharts={Highcharts} options={opt} />
      </Card>
    </div>
  );
}
