import { useEffect, useState, useCallback, useMemo } from "react";
import {
  Table,
  Input,
  Space,
  Button,
  Modal,
  Form,
  message,
  Drawer,
  Descriptions,
  Popconfirm,
  DatePicker,
} from "antd";
import { useRecoilValue } from "recoil";
import { userState } from "../core/atoms";
import apiClient from "../core/api";
import { useNavigate } from "react-router-dom";

export default function Customers() {
  const user = useRecoilValue(userState);
  const role = user?.role;
  const isAdmin = role === "admin";
  const canEdit = isAdmin || role === "cashier";
  const navigate = useNavigate();

  // ===== List state =====
  const [allCustomers, setAllCustomers] = useState([]); // raw từ /customers
  const [search, setSearch] = useState(""); // name/phone
  const [sorter, setSorter] = useState({ field: null, order: null }); // name/phone
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [loading, setLoading] = useState(false);

  // ===== Modal Create/Edit =====
  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState("create"); // create | edit
  const [editing, setEditing] = useState(null);
  const [form] = Form.useForm();

  // ===== Drawer Detail =====
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detail, setDetail] = useState(null); // từ GET /customers/:id

  // ---------- Fetch ALL customers (FE paginate) ----------
  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const out = [];
      let p = 1;
      const limit = 200;
      while (true) {
        const res = await apiClient.get("/customers", { params: { page: p, limit } });
        const items = res.data?.data || [];
        const total = res.data?.pagination?.total ?? items.length;
        out.push(...items);
        if (out.length >= total || items.length === 0) break;
        p += 1;
      }
      setAllCustomers(out);
      setPage(1);
    } catch {
      message.error("Lỗi tải danh sách khách hàng");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  // ---------- FE filter/sort ----------
  const filtered = useMemo(() => {
    let rows = [...allCustomers];

    // search by name/phone
    if (search) {
      const q = search.toLowerCase();
      rows = rows.filter(
        (r) =>
          (r.name || "").toLowerCase().includes(q) ||
          (r.phone || "").toLowerCase().includes(q)
      );
    }

    // sort
    if (sorter.field && sorter.order) {
      const dir = sorter.order === "ascend" ? 1 : -1;
      const field = sorter.field;
      rows.sort((a, b) => {
        const A = a[field];
        const B = b[field];
        if (typeof A === "string" || typeof B === "string")
          return (A || "").toString().localeCompare((B || "").toString()) * dir;
        return ((A ?? 0) - (B ?? 0)) * dir;
      });
    }

    return rows;
  }, [allCustomers, search, sorter]);

  const pageData = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, page, pageSize]);

  // ---------- CRUD ----------
  const openCreate = () => {
    if (!canEdit) return;
    setModalMode("create");
    setEditing(null);
    form.resetFields();
    setModalOpen(true);
  };

  const openEdit = (row) => {
    if (!canEdit) return;
    setModalMode("edit");
    setEditing(row);
    form.setFieldsValue({
      name: row.name,
      phone: row.phone,
    });
    setModalOpen(true);
  };

  const submitForm = async () => {
    const v = await form.validateFields();
    try {
      if (modalMode === "create") {
        await apiClient.post("/customers", {
          name: v.name,
          phone: v.phone,
          email: v.email || null,
          gender: v.gender || null,
          birthday: v.birthday ? v.birthday.format("YYYY-MM-DD") : null,
          address: v.address || null,
        });
        message.success("Đã tạo khách hàng");
      } else {
        await apiClient.put(`/customers/${editing.customer_id}`, {
          name: v.name,
          phone: v.phone,
          email: v.email || null,
          gender: v.gender || null,
          birthday: v.birthday ? v.birthday.format("YYYY-MM-DD") : null,
          address: v.address || null,
        });
        message.success("Đã cập nhật khách hàng");
      }
      setModalOpen(false);
      fetchAll();
    } catch {
      message.error("Lưu khách hàng thất bại");
    }
  };

  const deleteCustomer = async (row) => {
    if (!isAdmin) return;
    try {
      await apiClient.delete(`/customers/${row.customer_id}`);
      message.success("Đã xoá khách hàng");
      fetchAll();
      if (detail?.customer_id === row.customer_id) setDetailOpen(false);
    } catch {
      message.error("Xoá thất bại");
    }
  };

  // ---------- Detail ----------
  const openDetail = async (row) => {
    setDetailOpen(true);
    await loadDetail(row.customer_id);
  };

  const loadDetail = useCallback(async (id) => {
    setDetailLoading(true);
    try {
      const res = await apiClient.get(`/customers/${id}`);
      const data = res.data?.data || res.data;

      // chuẩn hoá orders/transactions
      data.orders = (data.orders || [])
        .filter((o) => o?.order_number)
        .map((o, idx) => ({ key: idx, order_number: o.order_number, total_amount: o.total_amount ?? 0 }));
      data.transactions = (data.transactions || [])
        .filter((t) => t?.transaction_amount !== undefined && t?.transaction_amount !== null)
        .map((t, idx) => ({ key: idx, transaction_amount: t.transaction_amount ?? 0 }));

      setDetail(data);
    } catch {
      message.error("Lỗi tải chi tiết khách hàng");
    } finally {
      setDetailLoading(false);
    }
  }, []);

  // ---------- Columns ----------
  const columns = useMemo(
    () => [
      {
        title: "Tên",
        dataIndex: "name",
        key: "name",
        sorter: true,
        render: (text, r) => (
          <Button type="link" onClick={() => openDetail(r)}>
            {text}
          </Button>
        ),
      },
      { title: "Điện thoại", dataIndex: "phone", key: "phone", sorter: true },
      {
        title: "Hành động",
        key: "action",
        render: (_, row) => (
          <Space>
            <Button onClick={() => openDetail(row)}>Chi tiết</Button>
            {canEdit && <Button onClick={() => openEdit(row)}>Sửa</Button>}
            {isAdmin && (
              <Popconfirm title="Xoá khách hàng này?" onConfirm={() => deleteCustomer(row)}>
                <Button danger>Xoá</Button>
              </Popconfirm>
            )}
          </Space>
        ),
      },
    ],
    [canEdit, isAdmin] // eslint-disable-line react-hooks/exhaustive-deps
  );

  return (
    <div>
      <h2>Quản lý Khách hàng</h2>

      {/* Filters */}
      <Space style={{ marginBottom: 12 }} wrap>
        <Input
          placeholder="Tìm theo tên / điện thoại"
          allowClear
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ width: 260 }}
        />
        {canEdit && (
          <Button type="primary" onClick={openCreate}>
            Thêm khách hàng
          </Button>
        )}
      </Space>

      {/* Table */}
      <Table
        rowKey="customer_id"
        loading={loading}
        columns={columns}
        dataSource={pageData}
        pagination={{
          current: page,
          pageSize,
          total: filtered.length,
          showSizeChanger: true,
          onChange: (p, ps) => {
            setPage(p);
            setPageSize(ps);
          },
        }}
        onChange={(_, __, s) => {
          if (!s?.field) return;
          setSorter({ field: s.field, order: s.order });
        }}
      />

      {/* Modal Create/Edit */}
      <Modal
        title={modalMode === "create" ? "Thêm khách hàng" : "Sửa khách hàng"}
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        onOk={submitForm}
        okText="Lưu"
      >
        <Form layout="vertical" form={form}>
          <Form.Item name="name" label="Tên" rules={[{ required: true, message: "Nhập tên" }]}>
            <Input />
          </Form.Item>
          <Form.Item name="phone" label="Điện thoại">
            <Input />
          </Form.Item>
          <Form.Item name="email" label="Email">
            <Input />
          </Form.Item>
          <Form.Item name="gender" label="Giới tính">
            <Input />
          </Form.Item>
          <Form.Item name="birthday" label="Ngày sinh">
            <DatePicker style={{ width: "100%" }} />
          </Form.Item>
          <Form.Item name="address" label="Địa chỉ">
            <Input />
          </Form.Item>
        </Form>
      </Modal>

      {/* Drawer Detail */}
      <Drawer
        title="Chi tiết khách hàng"
        open={detailOpen}
        onClose={() => setDetailOpen(false)}
        width={800}
      >
        {detailLoading ? (
          "Đang tải..."
        ) : detail ? (
          <>
            <Descriptions bordered size="small" column={2}>
              <Descriptions.Item label="Tên">{detail.name}</Descriptions.Item>
              <Descriptions.Item label="Điện thoại">{detail.phone || "-"}</Descriptions.Item>
              <Descriptions.Item label="Email">{detail.email || "-"}</Descriptions.Item>
              <Descriptions.Item label="Giới tính">{detail.gender || "-"}</Descriptions.Item>
              <Descriptions.Item label="Ngày sinh">
                {detail.birthday ? new Date(detail.birthday).toLocaleDateString() : "-"}
              </Descriptions.Item>
              <Descriptions.Item label="Địa chỉ" span={2}>
                {detail.address || "-"}
              </Descriptions.Item>
            </Descriptions>

            <div style={{ marginTop: 12, fontWeight: 600 }}>Hóa đơn của khách</div>
            <Table
              rowKey="key"
              columns={[
                { title: "Số hoá đơn", dataIndex: "order_number" },
                { title: "Tổng tiền", dataIndex: "total_amount" },
              ]}
              dataSource={detail.orders || []}
              pagination={false}
              size="small"
              style={{ marginBottom: 12 }}
            />

            

            <Space>
              <Button onClick={() => navigate(`/orders?customer_id=${detail.customer_id}`)}>
                Đi tới Hóa đơn của khách
              </Button>
              <Button onClick={() => navigate(`/financial-transactions?customer_id=${detail.customer_id}`)}>
                Đi tới Giao dịch tài chính
              </Button>
            </Space>
          </>
        ) : (
          <div>Không tìm thấy</div>
        )}
      </Drawer>
    </div>
  );
}
