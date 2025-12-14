// src/pages/FinancialTransactions.jsx
import { useEffect, useMemo, useState } from "react";
import {
  Table,
  Input,
  DatePicker,
  Select,
  Space,
  Button,
  Tag,
  Popconfirm,
  message,
  Card,
} from "antd";
import {
  PlusOutlined,
  SearchOutlined,
  EyeOutlined,
  EditOutlined,
  DeleteOutlined,
  ReloadOutlined,
} from "@ant-design/icons";
import dayjs from "dayjs";
import apiClient from "../core/api";
import FinancialTransactionModal from "../components/FinancialTransactionModal";
import FinancialTransactionDetail from "./FinancialTransactionDetail";

const { RangePicker } = DatePicker;
const TYPE_COLORS = { income: "green", expense: "red", other: "default" };

function fmtCurrency(v) {
  return `${Number(v || 0).toLocaleString("vi-VN")} ₫`;
}
function fmtDate(d) {
  const t = d ? new Date(d) : null;
  return t && !isNaN(t) ? t.toLocaleDateString("vi-VN") : "—";
}

export default function FinancialTransactions() {
  const [rows, setRows] = useState([]);

  const [loading, setLoading] = useState(false);

  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
  });

  // Filters (client-side + server-side type/status)
  const [search, setSearch] = useState("");
  const [type, setType] = useState();
  const [status, setStatus] = useState();
  const [range, setRange] = useState([]);

  // Modal create/update
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  // Detail drawer
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailId, setDetailId] = useState(null);

  const fetchPage = async (page = 1) => {
    setLoading(true);
    try {
      const res = await apiClient.get("/financial-transactions", {
        params: {
          page,
          limit: pagination.limit,
          ...(type ? { type } : {}),
          ...(status ? { status } : {}),
        },
      });
      const data = res.data?.data || [];
      const pg = res.data?.pagination || {
        page,
        limit: pagination.limit,
        total: data.length,
      };
      setRows(data);
      setPagination(pg);
    } catch {
      message.error("Lỗi tải giao dịch tài chính");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPage(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [type, status]);

  // Client-side filter: search + date-range
  const filtered = useMemo(() => {
    let data = [...rows];

    if (search) {
      const q = search.toLowerCase();
      data = data.filter(
        (r) =>
          (r.payment_method_name || "").toLowerCase().includes(q) ||
          (r.status || "").toLowerCase().includes(q) ||
          (r.type || "").toLowerCase().includes(q) ||
          (r.payer_receiver_name || "").toLowerCase().includes(q) ||
          (r.order_number || "").toLowerCase().includes(q) ||
          (r.purchase_number || "").toLowerCase().includes(q) ||
          String(r.transaction_id || "").includes(q)
      );
    }

    if (range?.length === 2) {
      const [s, e] = range;
      const sD = dayjs(s).startOf("day");
      const eD = dayjs(e).endOf("day");

      data = data.filter((r) =>
        dayjs(r.transaction_date).isBetween(sD, eD, null, "[]")
      );
    }

    return data;
  }, [rows, search, range]);

  const remove = async (record) => {
    try {
      await apiClient.delete(
        `/financial-transactions/${record.transaction_id}`
      );
      message.success("Đã xoá giao dịch");
      fetchPage(pagination.page);
    } catch {
      message.error("Xoá thất bại");
    }
  };

  const openCreate = () => {
    setEditing(null);
    setModalOpen(true);
  };
  const openEdit = (record) => {
    setEditing(record);
    setModalOpen(true);
  };
  const openDetail = (record) => {
    setDetailId(record.transaction_id);
    setDetailOpen(true);
  };

  const columns = [
    {
      title: "Loại",
      dataIndex: "type",
      width: 110,
      render: (v) => (
        <Tag color={TYPE_COLORS[v] || "default"}>
          {v === "income" ? "Thu" : v === "expense" ? "Chi" : "Khác"}
        </Tag>
      ),
    },

    {
      title: "Số tiền",
      dataIndex: "amount",
      align: "right",
      width: 140,
      render: (v) => fmtCurrency(v),
    },
    {
      title: "Ngày",
      dataIndex: "transaction_date",
      width: 130,
      render: (v) => fmtDate(v),
    },
    { title: "PT Thanh toán", dataIndex: "payment_method_name" },
    { title: "Trạng thái", dataIndex: "status", width: 130 },
    {
      title: "Người trả/nhận",
      dataIndex: "payer_receiver_name",
      render: (v, r) => v || r.employee_name || "—",
    },
    {
      title: "Chứng từ",
      width: 200,
      render: (_, r) => r.or || r.or || "Không có",
    },
    {
      title: "Hành động",
      width: 200,
      render: (_, r) => (
        <Space>
          <Button icon={<EyeOutlined />} onClick={() => openDetail(r)}>
            Chi tiết
          </Button>
          <Button icon={<EditOutlined />} onClick={() => openEdit(r)}>
            Sửa
          </Button>
          <Popconfirm title="Xoá giao dịch này?" onConfirm={() => remove(r)}>
            <Button danger icon={<DeleteOutlined />} />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <div style={{ marginBottom: 16 }}>
        <h2 style={{ marginBottom: 4 }}>💰 Giao dịch tài chính</h2>
        <div style={{ fontSize: 13, color: "#64748b" }}>
          Theo dõi thu – chi – phiếu nhập – hóa đơn bán hàng
        </div>
      </div>

      <Card
        size="small"
        style={{
          marginBottom: 16,
          borderRadius: 8,
          background: "#fafafa",
        }}
      >
        <Space wrap>
          <Input
            placeholder="🔎 Tìm (số chứng từ, người trả/nhận, phương thức...)"
            prefix={<SearchOutlined />}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ width: 320 }}
          />

          <Select
            allowClear
            placeholder="📌 Loại giao dịch"
            value={type}
            onChange={setType}
            style={{ width: 160 }}
            options={[
              { label: "Thu", value: "income" },
              { label: "Chi", value: "expense" },
              { label: "Khác", value: "other" },
            ]}
          />

          <Select
            allowClear
            placeholder="📄 Trạng thái"
            value={status}
            onChange={setStatus}
            style={{ width: 160 }}
            options={[
              { label: "Hoàn thành", value: "completed" },
              { label: "Chờ xử lý", value: "pending" },
              { label: "Đã hủy", value: "cancelled" },
            ]}
          />

          <RangePicker />

          <Button
            icon={<ReloadOutlined />}
            onClick={() => {
              setSearch("");
              setType(undefined);
              setStatus(undefined);
              setRange([]);
              fetchPage(1);
            }}
          >
            Reset
          </Button>

          <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>
            Thêm giao dịch
          </Button>
        </Space>
      </Card>

      <Table
        rowKey={(r, i) => r.transaction_id ?? i}
        loading={loading}
        columns={columns}
        dataSource={filtered}
        pagination={{
          current: pagination.page,
          pageSize: pagination.limit,
          total: pagination.total,
          showSizeChanger: true,
          pageSizeOptions: ["10", "20", "50"],
          onChange: (p, ps) => {
            setPagination((prv) => ({ ...prv, page: p, limit: ps }));
            // tải lại trang tương ứng
            fetchPage(p);
          },
        }}
      />

      {modalOpen && (
        <FinancialTransactionModal
          open={modalOpen}
          editing={editing}
          onClose={() => setModalOpen(false)}
          onSuccess={() => {
            setModalOpen(false);
            fetchPage(pagination.page);
          }}
        />
      )}

      {detailOpen && (
        <FinancialTransactionDetail
          open={detailOpen}
          id={detailId}
          onClose={() => setDetailOpen(false)}
        />
      )}
    </div>
  );
}
