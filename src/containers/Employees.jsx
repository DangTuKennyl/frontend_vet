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
  Select,
  Upload,
  Image,
} from "antd";
import { UploadOutlined } from "@ant-design/icons";
import { useRecoilValue } from "recoil";
import { userState } from "../core/atoms";
import apiClient from "../core/api";
import { useNavigate } from "react-router-dom";

const BASE_URL = 'http://localhost:3000';

const ROLE_OPTIONS = [
  { value: "admin", label: "admin" },
  { value: "cashier", label: "cashier" },
  { value: "warehouse", label: "warehouse" },
];

export default function Employees() {
  const user = useRecoilValue(userState);
  const role = user?.role;
  const isAdmin = role === "admin";
  const navigate = useNavigate();

  const [allEmployees, setAllEmployees] = useState([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState(null);
  const [sorter, setSorter] = useState({ field: null, order: null });
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState("create");
  const [editing, setEditing] = useState(null);
  const [form] = Form.useForm();
  const [fileList, setFileList] = useState([]);
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detail, setDetail] = useState(null);

  useEffect(() => {
    if (!isAdmin) message.warning("Bạn không có quyền truy cập trang Nhân viên.");
  }, [isAdmin]);

  const fetchAll = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    try {
      const out = [];
      let p = 1;
      const limit = 200;
      while (true) {
        const res = await apiClient.get("/employees", { params: { page: p, limit } });
        const items = res.data?.data || [];
        const total = res.data?.pagination?.total ?? items.length;
        out.push(...items);
        if (out.length >= total || items.length === 0) break;
        p++;
      }
      setAllEmployees(out);
      setPage(1);
    } catch {
      message.error("Lỗi tải nhân viên");
    } finally {
      setLoading(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const filtered = useMemo(() => {
    let rows = [...allEmployees];
    if (search) {
      const q = search.toLowerCase();
      rows = rows.filter(
        (r) =>
          (r.name || "").toLowerCase().includes(q) ||
          (r.username || "").toLowerCase().includes(q)
      );
    }
    if (roleFilter) rows = rows.filter((r) => r.role === roleFilter);

    if (sorter.field && sorter.order) {
      const dir = sorter.order === "ascend" ? 1 : -1;
      rows.sort((a, b) =>
        (a[sorter.field] || "").toString().localeCompare((b[sorter.field] || "")) * dir
      );
    }

    return rows;
  }, [allEmployees, search, roleFilter, sorter]);

  const pageData = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, page, pageSize]);

  const openCreate = () => {
    setModalMode("create");
    setEditing(null);
    setFileList([]);
    form.resetFields();
    setModalOpen(true);
  };

  const openEdit = (row) => {
    setModalMode("edit");
    setEditing(row);
    form.setFieldsValue({ name: row.name, username: row.username, role: row.role });
    setFileList(
      row.avatar
        ? [{ uid: '-1', name: row.avatar.split('/').pop(), status: 'done', url: `${BASE_URL}${row.avatar}` }]
        : []
    );
    setModalOpen(true);
  };

  const submitForm = async () => {
    try {
      const v = await form.validateFields();
      const fd = new FormData();
      fd.append("name", v.name || "");
      fd.append("username", v.username || "");
      fd.append("role", v.role || "");
      if (modalMode === "create" && v.password) {
        fd.append("password", v.password);
      } else if (modalMode === "edit" && v.password) {
        fd.append("password", v.password);
      }
      if (fileList.length > 0 && fileList[0].originFileObj) {
        const uploadFd = new FormData();
        console.log('Uploading file:', fileList[0].name, fileList[0].type);
        uploadFd.append("avatar", fileList[0].originFileObj);
        const uploadResponse = await apiClient.post("/uploads/employees", uploadFd, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        console.log('Upload response:', uploadResponse.data);
        fd.append("avatar", uploadResponse.data.url);
      } else if (modalMode === "edit" && editing?.avatar) {
        fd.append("avatar", editing.avatar);
      }

      let response;
      if (modalMode === "create") {
        console.log('Creating employee with data:', [...fd.entries()]);
        response = await apiClient.post("/employees", fd, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        message.success("Đã tạo nhân viên");
      } else {
        console.log('Updating employee with data:', [...fd.entries()]);
        response = await apiClient.put(`/employees/${editing.employee_id}`, fd, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        message.success("Đã cập nhật nhân viên");
      }
      setModalOpen(false);
      fetchAll();
    } catch (error) {
      console.error("Submit error:", error.response?.data || error);
      message.error(error.response?.data?.error || "Thao tác thất bại");
    }
  };

  const deleteEmployee = async (row) => {
    try {
      await apiClient.delete(`/employees/${row.employee_id}`);
      message.success("Đã xóa");
      fetchAll();
      if (detail?.employee_id === row.employee_id) setDetailOpen(false);
    } catch {
      message.error("Xóa thất bại");
    }
  };

  const openDetail = async (row) => {
    setDetailOpen(true);
    setDetailLoading(true);
    try {
      const res = await apiClient.get(`/employees/${row.employee_id}`);
      const data = res.data?.data || res.data;

      const maxLen = Math.max(
        data.orders?.length ?? 0,
        data.purchases?.length ?? 0,
        data.transactions?.length ?? 0
      );

      const combined = [];
      for (let i = 0; i < maxLen; i++) {
        combined.push({
          key: i,
          order: data.orders?.[i]?.order_number ?? "",
          purchase: data.purchases?.[i]?.purchase_number ?? "",
          transaction: data.transactions?.[i]?.amount
            ? data.transactions[i].amount.toLocaleString()
            : "",
        });
      }

      data.combined = combined;
      setDetail(data);
    } catch {
      message.error("Lỗi tải chi tiết");
    } finally {
      setDetailLoading(false);
    }
  };

  const buildAvatarUrl = (url) => {
    if (!url) return null;
    // Nếu là URL tuyệt đối thì dùng luôn
    if (url.startsWith("http://") || url.startsWith("https://")) return url;
    // Chuẩn hóa path: backend trả dạng '/uploads/...'
    return `${BASE_URL}${url}`;
  };

  const columns = [
    {
      title: "Avatar",
      dataIndex: "avatar",
      width: 70,
      render: (url) => {
        const src = buildAvatarUrl(url);
        return src ? (
          <Image
            src={src}
            width={40}
            height={40}
            style={{ borderRadius: "50%", objectFit: "cover" }}
            preview
            onError={() => console.error(`Failed to load image: ${src}`)}
          />
        ) : (
          <div style={{ width: 40, height: 40, borderRadius: "50%", background: "#ddd" }} />
        );
      },
    },
    {
      title: "Tên",
      dataIndex: "name",
      sorter: true,
      render: (text, r) => (
        <Button type="link" onClick={() => openDetail(r)}>
          {text}
        </Button>
      ),
    },
    { title: "Username", dataIndex: "username", sorter: true },
    { title: "Role", dataIndex: "role", sorter: true },
    {
      title: "Hành động",
      render: (_, row) =>
        isAdmin && (
          <Space>
            <Button onClick={() => openDetail(row)}>Chi tiết</Button>
            <Button onClick={() => openEdit(row)}>Sửa</Button>
            <Popconfirm title="Xóa nhân viên này?" onConfirm={() => deleteEmployee(row)}>
              <Button danger>Xóa</Button>
            </Popconfirm>
          </Space>
        ),
    },
  ];

  if (!isAdmin) return <div>Bạn không có quyền truy cập trang Nhân viên.</div>;

  return (
    <div>
      <h2>Quản lý Nhân viên</h2>

      <Space style={{ marginBottom: 12 }}>
        <Input
          placeholder="Tìm theo tên / username"
          allowClear
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ width: 260 }}
        />
        <Select
          allowClear
          placeholder="Lọc theo role"
          value={roleFilter}
          onChange={setRoleFilter}
          options={ROLE_OPTIONS}
          style={{ width: 200 }}
        />
        <Button type="primary" onClick={openCreate}>
          Thêm nhân viên
        </Button>
      </Space>

      <Table
        rowKey="employee_id"
        loading={loading}
        columns={columns}
        dataSource={pageData}
        pagination={{
          current: page,
          pageSize,
          total: filtered.length,
          showSizeChanger: true,
          pageSizeOptions: ['5', '10'],
          onChange: (p, ps) => {
            setPage(p);
            setPageSize(ps);
          },
        }}
        onChange={(_, __, s) => setSorter({ field: s.field, order: s.order })}
      />

      <Modal
        title={modalMode === "create" ? "Thêm nhân viên" : "Sửa nhân viên"}
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        onOk={submitForm}
        okText="Lưu"
      >
        <Form layout="vertical" form={form}>
          <Form.Item name="name" label="Tên" rules={[{ required: true, message: "Nhập tên" }]}>
            <Input />
          </Form.Item>
          <Form.Item name="username" label="Username" rules={[{ required: true, message: "Nhập username" }]}>
            <Input />
          </Form.Item>
          <Form.Item name="role" label="Role" rules={[{ required: true, message: "Chọn role" }]}>
            <Select options={ROLE_OPTIONS} />
          </Form.Item>
          <Form.Item
            name="password"
            label="Mật khẩu"
            rules={modalMode === "create" ? [{ required: true, message: "Nhập mật khẩu" }] : []}
          >
            <Input.Password placeholder={modalMode === "edit" ? "(Để trống nếu không đổi)" : ""} />
          </Form.Item>
          <Form.Item label="Avatar">
            <Upload
              beforeUpload={() => false}
              fileList={fileList}
              onChange={({ fileList: fl }) => setFileList(fl.slice(-1))}
              maxCount={1}
              accept="image/jpeg,image/png,image/gif"
            >
              <Button icon={<UploadOutlined />}>Chọn ảnh</Button>
            </Upload>
          </Form.Item>
        </Form>
      </Modal>

      <Drawer
        title="Chi tiết nhân viên"
        open={detailOpen}
        onClose={() => setDetailOpen(false)}
        width={850}
      >
        {detailLoading ? (
          "Đang tải..."
        ) : detail ? (
          <>
            <Descriptions bordered size="small" column={2}>
              <Descriptions.Item label="Tên">{detail.name}</Descriptions.Item>
              <Descriptions.Item label="Username">{detail.username}</Descriptions.Item>
              <Descriptions.Item label="Role">{detail.role}</Descriptions.Item>
              <Descriptions.Item label="Avatar">
                {(() => {
                  const src = buildAvatarUrl(detail.avatar);
                  return src ? (
                    <Image
                      src={src}
                      width={64}
                      height={64}
                      style={{ borderRadius: "50%", objectFit: "cover" }}
                      preview
                      onError={() => console.error(`Failed to load image: ${src}`)}
                    />
                  ) : (
                    <div style={{ width: 64, height: 64, borderRadius: "50%", background: "#ddd" }} />
                  );
                })()}
              </Descriptions.Item>
            </Descriptions>

            <div style={{ marginTop: 14, fontWeight: 600 }}>Liên kết dữ liệu</div>
            <Table
              rowKey="key"
              columns={[
                { title: "Order", dataIndex: "order" },
                { title: "Purchase", dataIndex: "purchase" },
                { title: "Transaction", dataIndex: "transaction" },
              ]}
              dataSource={detail.combined}
              pagination={false}
              size="small"
              style={{ marginBottom: 12 }}
            />

            <Space>
              <Button onClick={() => navigate(`/orders?employee_id=${detail.employee_id}`)}>
                Xem Hóa đơn
              </Button>
              <Button onClick={() => navigate(`/purchases?employee_id=${detail.employee_id}`)}>
                Xem Phiếu nhập
              </Button>
              <Button
                onClick={() =>
                  navigate(`/financial-transactions?employee_id=${detail.employee_id}`)
                }
              >
                Xem Giao dịch tài chính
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