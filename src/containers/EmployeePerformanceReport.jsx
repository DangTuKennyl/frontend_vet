// src/containers/EmployeePerformanceReport.jsx
import { useEffect, useMemo, useState } from "react";
import { Table, Space, Button, DatePicker, Select, Card, Row, Col, message } from "antd";
import { ReloadOutlined } from "@ant-design/icons";
import Highcharts from "highcharts";
import HighchartsReact from "highcharts-react-official";
import apiClient from "../core/api";
import { quickRanges, toYMD, currency } from "../utils/date";

const { RangePicker } = DatePicker;

export default function EmployeePerformanceReport() {
  const [rows, setRows] = useState([]);
  const [emps, setEmps] = useState([]);
  const [employeeId, setEmployeeId] = useState();
  const [range, setRange] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchEmps = async () => {
    try {
      const res = await apiClient.get("/employees", { params: { page: 1, limit: 200 } });
      setEmps(res.data?.data || []);
    } catch { /* ignore */ }
  };

  const fetchData = async (start, end, empId) => {
    setLoading(true);
    try {
      const res = await apiClient.get("/reports/employee-performance", {
        params: {
          ...(start && end ? { start_date: start, end_date: end } : {}),
          ...(empId ? { employee_id: empId } : {}),
        },
      });
      setRows(res.data?.data || []);
    } catch {
      message.error("Lỗi tải báo cáo hiệu suất nhân viên");
    } finally { setLoading(false); }
  };

  useEffect(() => { fetchEmps(); fetchData(); }, []);

  const onChangeRange = (v) => {
    if (!v || !v[0] || !v[1]) { setRange([]); fetchData(undefined, undefined, employeeId); return; }
    const s = toYMD(v[0]?.$d || v[0]);
    const e = toYMD(v[1]?.$d || v[1]);
    setRange([s, e]);
    fetchData(s, e, employeeId);
  };

  const onChangeEmp = (id) => {
    setEmployeeId(id);
    fetchData(range?.[0], range?.[1], id);
  };

  const totalRevenue = useMemo(() => rows.reduce((s, r) => s + Number(r.total_revenue || 0), 0), [rows]);
  const totalOrders = useMemo(() => rows.reduce((s, r) => s + Number(r.order_count || 0), 0), [rows]);

  const columns = [
    { title: "Nhân viên", dataIndex: "employee_name" },
    { title: "Vai trò", dataIndex: "role", width: 140 },
    { title: "Số đơn", dataIndex: "order_count", width: 120 },
    { title: "Doanh thu", dataIndex: "total_revenue", width: 160, align: "right", render: currency },
  ];

  const categories = rows.map(r => r.employee_name);
  const chartOpt = {
    title: { text: "Hiệu suất theo nhân viên" },
    xAxis: { categories },
    yAxis: [{ title: { text: "Doanh thu (đ)" } }],
    series: [
      { type: "column", name: "Doanh thu", data: rows.map(r => Number(r.total_revenue || 0)) },
      { type: "line", name: "Số đơn", data: rows.map(r => Number(r.order_count || 0)), yAxis: 0 },
    ],
    credits: { enabled: false },
  };

  return (
    <div>
      <h2>Báo cáo hiệu suất nhân viên</h2>

      <Space style={{ marginBottom: 12, flexWrap: "wrap" }}>
        <RangePicker onChange={onChangeRange} />
        <Select
          allowClear
          placeholder="Chọn nhân viên"
          style={{ width: 240 }}
          value={employeeId}
          onChange={onChangeEmp}
          options={(emps || []).map(e => ({ label: `${e.name} (${e.role})`, value: e.employee_id }))}
        />
        <Button onClick={() => { const [s,e]=quickRanges.today(); setRange([s,e]); fetchData(s,e,employeeId); }}>Hôm nay</Button>
        <Button onClick={() => { const [s,e]=quickRanges.thisWeek(); setRange([s,e]); fetchData(s,e,employeeId); }}>Tuần này</Button>
        <Button onClick={() => { const [s,e]=quickRanges.thisMonth(); setRange([s,e]); fetchData(s,e,employeeId); }}>Tháng này</Button>
        <Button onClick={() => { const [s,e]=quickRanges.thisYear(); setRange([s,e]); fetchData(s,e,employeeId); }}>Năm nay</Button>
        <Button icon={<ReloadOutlined />} onClick={() => { setRange([]); setEmployeeId(undefined); fetchData(); }}>Reset</Button>
      </Space>

      <Row gutter={[12,12]} style={{ marginBottom: 12 }}>
        <Col xs={24} md={12}><Card loading={loading} title="Tổng doanh thu">{currency(totalRevenue)}</Card></Col>
        <Col xs={24} md={12}><Card loading={loading} title="Tổng số đơn">{totalOrders}</Card></Col>
      </Row>

      <Card>
        <HighchartsReact highcharts={Highcharts} options={chartOpt} />
      </Card>

      <Table
        rowKey={(r, i) => r.employee_name + i}
        loading={loading}
        columns={columns}
        dataSource={rows}
        pagination={{ pageSize: 20 }}
        style={{ marginTop: 12 }}
      />
    </div>
  );
}
