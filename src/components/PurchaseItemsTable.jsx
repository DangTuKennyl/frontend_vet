import { Table, InputNumber, Popconfirm, Button } from "antd";
import { DeleteOutlined } from "@ant-design/icons";

export default function PurchaseItemsTable({ items, setItems }) {
  const update = (id, key, value) => {
    setItems((prev) =>
      prev.map((i) => (i.product_id === id ? { ...i, [key]: value } : i))
    );
  };

  const remove = (id) => {
    setItems((prev) => prev.filter((i) => i.product_id !== id));
  };

  const columns = [
    { title: "Tên sản phẩm", dataIndex: "name", width: "40%" },
    {
      title: "Số lượng",
      dataIndex: "quantity",
      render: (v, r) => (
        <InputNumber
          min={1}
          value={v}
          onChange={(val) => update(r.product_id, "quantity", val)}
        />
      ),
    },
    {
      title: "Đơn giá (₫)",
      dataIndex: "unit_cost",
      render: (v, r) => (
        <InputNumber
          min={0}
          value={v}
          onChange={(val) => update(r.product_id, "unit_cost", val)}
        />
      ),
    },
    {
      title: "Thành tiền (₫)",
      render: (_, r) =>
        (r.quantity * r.unit_cost).toLocaleString("vi-VN"),
    },
    {
      title: "Hành động",
      render: (_, r) => (
        <Popconfirm
          title="Xóa sản phẩm này?"
          onConfirm={() => remove(r.product_id)}
        >
          <Button type="text" danger icon={<DeleteOutlined />} />
        </Popconfirm>
      ),
    },
  ];

  return (
    <Table
      dataSource={items}
      columns={columns}
      rowKey="product_id"
      pagination={false}
      bordered
      size="small"
    />
  );
}
