// src/containers/FinancialTransactionsReport.jsx
import { useEffect, useMemo, useState } from "react";
import { Table, Space, Button, DatePicker, Select, Input, message } from "antd";
import { ReloadOutlined, FilePdfOutlined, FileExcelOutlined, SearchOutlined } from "@ant-design/icons";
import apiClient from "../core/api";
import { quickRanges, toYMD, fmtDateTime, currency } from "../utils/date";

const { RangePicker } = DatePicker;

function downloadBlob(blob, filename) {
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename; a.click();
  window.URL.revokeObjectURL(url);
}

export default function FinancialTransactionsReport() {
  const [rows, setRows] = useState([]);
  const [type, setType] = useState();
  const [range, setRange] = useState([]);
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(false);

  const fetchData = async (start, end, typ) => {
    setLoading(true);
    try {
      const res = await apiClient.get("/reports/financial-transactions", {
        params: {
          ...(start && end ? { start_date: start, end_date: end } : {}),
          ...(typ ? { type: typ } : {}),
        },
      });
      setRows(res.data?.data || []);
    } catch {
      message.error("Lỗi tải báo cáo thu–chi");
    } finally { setLoading(false); }
  };

  useEffect(() => { fetchData(); }, []);

  const onChangeRange = (v) => {
    if (!v || !v[0] || !v[1]) { setRange([]); fetchData(undefined, undefined, type); return; }
    const s = toYMD(v[0]?.$d || v[0]);
    const e = toYMD(v[1]?.$d || v[1]);
    setRange([s, e]);
    fetchData(s, e, type);
  };

  const onChangeType = (t) => {
    setType(t);
    fetchData(range?.[0], range?.[1], t);
  };

  const applyQuick = (fn) => {
    const [s, e] = fn();
    setRange([s, e]);
    fetchData(s, e, type);
  };

  const filtered = useMemo(() => {
    if (!q) return rows;
    const s = q.toLowerCase();
    return rows.filter(r =>
      (r.payment_method_name || "").toLowerCase().includes(s) ||
      (r.status || "").toLowerCase().includes(s) ||
      (r.employee_name || "").toLowerCase().includes(s) ||
      (r.customer_name || "").toLowerCase().includes(s) ||
      (r.supplier_name || "").toLowerCase().includes(s) ||
      (r.order_number || "").toLowerCase().includes(s) ||
      (r.purchase_number || "").toLowerCase().includes(s)
    );
  }, [rows, q]);

  const columns = [
    { title: "Loại", dataIndex: "type", width: 100 },
    { title: "Số tiền", dataIndex: "amount", width: 140, align: "right", render: currency },
    { title: "Ngày", dataIndex: "transaction_date", width: 160, render: fmtDateTime },
    { title: "PT Thanh toán", dataIndex: "payment_method_name" },
    { title: "Trạng thái", dataIndex: "status", width: 130 },
    { title: "Hóa đơn", dataIndex: "order_number", width: 140 },
    { title: "Phiếu nhập", dataIndex: "purchase_number", width: 140 },
    { title: "Nhân viên", dataIndex: "employee_name", width: 160 },
  ];

  const exportCSV = async () => {
    try {
      const res = await apiClient.get("/reports/financial-transactions/export", { responseType: "blob" });
      downloadBlob(res.data, "financial-transactions.csv");
    } catch { message.error("Export CSV thất bại"); }
  };

  const exportPDF = async () => {
    try {
      const res = await apiClient.get("/reports/financial-transactions/export-pdf", { responseType: "blob" });
      downloadBlob(res.data, "financial-transactions.pdf");
    } catch { message.error("Export PDF thất bại"); }
  };

  return (
    <div>
      <h2>Báo cáo Thu – Chi</h2>

      <Space style={{ marginBottom: 12, flexWrap: "wrap" }}>
        <RangePicker onChange={onChangeRange} />
        <Select
          allowClear
          placeholder="Loại"
          style={{ width: 160 }}
          value={type}
          onChange={onChangeType}
          options={[
            { label: "Thu (income)", value: "income" },
            { label: "Chi (expense)", value: "expense" },
          ]}
        />
        <Button onClick={() => applyQuick(quickRanges.today)}>Hôm nay</Button>
        <Button onClick={() => applyQuick(quickRanges.thisWeek)}>Tuần này</Button>
        <Button onClick={() => applyQuick(quickRanges.thisMonth)}>Tháng này</Button>
        <Button onClick={() => applyQuick(quickRanges.thisYear)}>Năm nay</Button>
        <Button icon={<ReloadOutlined />} onClick={() => { setRange([]); setType(undefined); fetchData(); }}>
          Reset
        </Button>

        <Input
          placeholder="Search nhanh (PTTT, trạng thái, NV, KH/NCC, số chứng từ)"
          prefix={<SearchOutlined />}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          style={{ width: 360 }}
          allowClear
        />
        <Button icon={<FileExcelOutlined />} onClick={exportCSV}>Export CSV</Button>
        <Button icon={<FilePdfOutlined />} onClick={exportPDF}>Export PDF</Button>
      </Space>

      <Table
        rowKey={(r, i) => (r.transaction_id ?? i)}
        loading={loading}
        columns={columns}
        dataSource={filtered}
        pagination={{ pageSize: 20 }}
      />
    </div>
  );
}
