import { Modal, Table, Input, message } from "antd";
import { useEffect, useState } from "react";
import apiClient from "../core/api";

function CustomerSelectModal({ visible, onSelect, onCancel }) {
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState("");

  const fetchData = async () => {
    try {
      const res = await apiClient.get("/customers");
      setCustomers(res.data.data || []);
    } catch {
      message.error("Lỗi tải danh sách khách hàng");
    }
  };

  useEffect(() => {
    if (visible) fetchData();
  }, [visible]);

  const filtered = customers.filter((c) =>
    c.name.toLowerCase().includes(search.toLowerCase())
  );

  const columns = [
    { title: "Tên khách hàng", dataIndex: "name" },
    { title: "SĐT", dataIndex: "phone" },
    {
      title: "Chọn",
      render: (_, record) => (
        <a onClick={() => onSelect(record)}>Chọn</a>
      ),
    },
  ];

  return (
    <Modal title="Chọn khách hàng" open={visible} footer={null} onCancel={onCancel}>
      <Input.Search
        placeholder="Tìm khách hàng"
        onChange={(e) => setSearch(e.target.value)}
        style={{ marginBottom: 12 }}
      />
      <Table
        columns={columns}
        dataSource={filtered}
        rowKey="customer_id"
        pagination={{ pageSize: 5 }}
      />
    </Modal>
  );
}

export default CustomerSelectModal;
