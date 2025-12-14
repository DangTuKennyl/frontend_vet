// src/containers/InventoryReport.jsx
import { useEffect, useMemo, useState } from "react";
import { Table, Input, Space, Tag, Button, message, Tooltip } from "antd";
import {
  SearchOutlined,
  FileExcelOutlined,
  FilePdfOutlined,
  ReloadOutlined,
} from "@ant-design/icons";
import apiClient from "../core/api";
import { currency } from "../utils/date"; // eslint-disable-line no-unused-vars

function downloadBlob(blob, filename) {
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  window.URL.revokeObjectURL(url);
}

export default function InventoryReport() {
  const [rows, setRows] = useState([]);
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(false);

  const fetchData = async (mode = "") => {
    setLoading(true);
    try {
      const res = await apiClient.get("/reports/inventory", {
        params: { mode },
      });
      setRows(res.data?.data || []);
    } catch {
      message.error("Lỗi tải báo cáo tồn kho");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const data = useMemo(() => {
    if (!q) return rows;
    const s = q.toLowerCase();
    return rows.filter((r) => (r.product_name || "").toLowerCase().includes(s));
  }, [rows, q]);

  const columns = [
    { title: "Sản phẩm", dataIndex: "product_name" },
    { title: "Tồn", dataIndex: "stock", width: 110 },
    { title: "Đã nhập", dataIndex: "total_purchased", width: 110 },
    { title: "Đã bán", dataIndex: "total_sold", width: 110 },
    { title: "Tồn tối thiểu", dataIndex: "minimum_inventory", width: 130 },
    // {
    //   title: "Cảnh báo",
    //   dataIndex: "alert_message",
    //   render: (v, r) => {
    //     const low = Number(r.stock) < Number(r.minimum_inventory);
    //     return v ? (
    //       <Tooltip title={v}><Tag color="orange">⚠️ {v.slice(0, 40)}{v.length > 40 ? "…" : ""}</Tag></Tooltip>
    //     ) : low ? <Tag color="red">⚠️ Sắp hết hàng</Tag> : <Tag>—</Tag>;
    //   },
    // },
  ];

  const exportCSV = async () => {
    try {
      const payload = {
        filters: { mode: q },
        displayData: data,
      };

      const res = await apiClient.post("/reports/inventory/csv", payload, {
        responseType: "blob",
      });

      downloadBlob(res.data, "bao_cao_ton_kho.csv");
    } catch {
      message.error("Export CSV thất bại");
    }
  };

  const exportPDF = async () => {
    try {
      const payload = {
        filters: { mode: q },
        displayData: data,
      };

      const res = await apiClient.post("/reports/inventory/export-pdf", payload, {
        responseType: "blob",
      });

      downloadBlob(res.data, "bao_cao_ton_kho.pdf");
    } catch {
      message.error("Export PDF thất bại");
    }
  };

  return (
    <div>
      <h2>Báo cáo tồn kho</h2>
      <Space style={{ marginBottom: 12, flexWrap: "wrap" }}>
        <Input
          placeholder="Tìm theo tên sản phẩm"
          prefix={<SearchOutlined />}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          style={{ width: 260 }}
          allowClear
        />
        <Button icon={<ReloadOutlined />} onClick={fetchData}>
          Làm mới
        </Button>

        <Button onClick={() => fetchData("day")}>Ngày</Button>
        <Button onClick={() => fetchData("month")}>Tháng</Button>
        <Button onClick={() => fetchData("year")}>Năm</Button>
        <Button onClick={() => fetchData("all")}>Tất cả năm</Button>

        <Button
          type="primary"
          style={{ background: "#52c41a", borderColor: "#52c41a" }}
          icon={<FileExcelOutlined />}
          onClick={exportCSV}
        >
          Xuất CSV
        </Button>

        <Button
          type="primary"
          style={{ background: "#ff4d4f", borderColor: "#ff4d4f" }}
          icon={<FilePdfOutlined />}
          onClick={exportPDF}
        >
          Xuất PDF
        </Button>
      </Space>

      <Table
        rowKey={(r, i) => r.product_name + i}
        loading={loading}
        columns={columns}
        dataSource={data}
        pagination={{ pageSize: 20 }}
        summary={(pageData) => {
          const totalStock = pageData.reduce(
            (s, r) => s + Number(r.stock || 0),
            0
          );
          const totalIn = pageData.reduce(
            (s, r) => s + Number(r.total_purchased || 0),
            0
          );
          const totalOut = pageData.reduce(
            (s, r) => s + Number(r.total_sold || 0),
            0
          );
          return (
            <Table.Summary.Row>
              <Table.Summary.Cell index={0}>
                <b>Tổng</b>
              </Table.Summary.Cell>
              <Table.Summary.Cell index={1}>
                <b>{totalStock}</b>
              </Table.Summary.Cell>
              <Table.Summary.Cell index={2}>
                <b>{totalIn}</b>
              </Table.Summary.Cell>
              <Table.Summary.Cell index={3}>
                <b>{totalOut}</b>
              </Table.Summary.Cell>
              <Table.Summary.Cell index={4} />
              <Table.Summary.Cell index={5} />
            </Table.Summary.Row>
          );
        }}
      />
    </div>
  );
}
