import { Menu, Image } from "antd";
import { useNavigate, useLocation } from "react-router-dom";
import { useMemo, useState } from "react";
import { useRecoilValue } from "recoil";
import { userState } from "../core/atoms";
import {
  HomeOutlined,
  ShoppingOutlined,
  TagsOutlined,
  ContainerOutlined,
  ShopOutlined,
  UserOutlined,
  PercentageOutlined,
  ShoppingCartOutlined,
  HistoryOutlined,
  ImportOutlined,
  DatabaseOutlined,
  WarningOutlined,
  BarChartOutlined,
  TeamOutlined,
  SettingOutlined,
} from "@ant-design/icons";

function Sidebar() {
  const navigate = useNavigate();
  const location = useLocation();
  const [openKeys, setOpenKeys] = useState([]);
  const user = useRecoilValue(userState);
  const role = user?.role || "guest";

  const baseMenuItems = useMemo(
    () => [
      {
        key: "",
        label: "Tổng quan",
        icon: <HomeOutlined />,
        onClick: () => navigate("/"),
        roles: ["admin", "warehouse", "cashier"],
      },
      {
        key: "inventory",
        label: "Quản lý kho",
        icon: <DatabaseOutlined />,
        roles: ["admin", "warehouse"],
        children: [
          {
            key: "/products",
            label: "Sản phẩm",
            icon: <ShoppingOutlined />,
            roles: ["admin", "warehouse"],
          },
          {
            key: "/categories",
            label: "Danh mục",
            icon: <TagsOutlined />,
            roles: ["admin", "warehouse"],
          },
          {
            key: "/units",
            label: "Đơn vị",
            icon: <ContainerOutlined />,
            roles: ["admin", "warehouse"],
          },
          {
            key: "/suppliers",
            label: "Nhà cung cấp",
            icon: <ShopOutlined />,
            roles: ["admin", "warehouse"],
          },
          {
            key: "/purchases/create",
            label: "Nhập kho",
            icon: <ImportOutlined />,
            roles: ["admin", "warehouse"],
          },
          {
            key: "/purchases",
            label: "Lịch sử nhập kho",
            icon: <HistoryOutlined />,
            roles: ["admin", "warehouse"],
          },
        ],
      },
      {
        key: "sales",
        label: "Bán hàng",
        icon: <ShoppingCartOutlined />,
        roles: ["admin", "cashier"],
        children: [
          {
            key: "/ordersPOS",
            label: "Bán hàng POS",
            icon: <ShoppingCartOutlined />,
            roles: ["admin", "cashier"],
          },
          {
            key: "/orders",
            label: "Lịch sử bán hàng",
            icon: <HistoryOutlined />,
            roles: ["admin", "cashier"],
          },
          {
            key: "/customers",
            label: "Khách hàng",
            icon: <UserOutlined />,
            roles: ["admin", "cashier"],
          },
          {
            key: "/promotions",
            label: "Khuyến mãi",
            icon: <PercentageOutlined />,
            roles: ["admin", "cashier"],
          },
        ],
      },
      {
        key: "financials",
        label: "Tài chính",
        icon: <BarChartOutlined />,
        roles: ["admin", "cashier"],
        children: [
          {
            key: "/financial-transactions",
            label: "Giao dịch tài chính",
            icon: <BarChartOutlined />,
            roles: ["admin", "cashier"],
          },
        ],
      },
      {
        key: "reports",
        label: "Báo cáo",
        icon: <BarChartOutlined />,
        roles: ["admin", "warehouse", "cashier"],
        children: [
          {
            key: "/reports/inventory",
            label: "Tồn kho",
            icon: <DatabaseOutlined />,
            roles: ["admin", "warehouse"],
          },
          // { key: '/reports/revenue-expense', label: 'Doanh thu/Chi phí', icon: <BarChartOutlined />, roles: ['admin', 'cashier'] },
          {
            key: "/reports/financial-transactions",
            label: "Giao dịch tài chính",
            icon: <BarChartOutlined />,
            roles: ["admin", "cashier"],
          },
          {
            key: "/reports/employee-performance",
            label: "Hiệu suất nhân viên",
            icon: <BarChartOutlined />,
            roles: ["admin"],
          },
        ],
      },
      {
        key: "employees",
        label: "Nhân viên",
        icon: <TeamOutlined />,
        roles: ["admin"],
        children: [
          {
            key: "/employees",
            label: "Danh sách nhân viên",
            icon: <TeamOutlined />,
            roles: ["admin"],
          },
        ],
      },
      {
        key: "alerts",
        label: "Cảnh báo",
        icon: <WarningOutlined />,
        onClick: () => navigate("/alerts"),
        roles: ["admin", "warehouse", "cashier"],
      },
      {
        key: "settings",
        label: "Cài đặt",
        icon: <SettingOutlined />,
        onClick: () => navigate("/settings"),
        roles: ["admin"],
      },
    ],
    [navigate]
  );

  const filterMenuByRole = (items) => {
    return items
      .filter((item) => !item.roles || item.roles.includes(role))
      .map((item) => {
        const { roles, children, ...rest } = item; // eslint-disable-line no-unused-vars
        if (children) {
          const filteredChildren = filterMenuByRole(children);
          if (!filteredChildren.length) {
            return null;
          }
          return { ...rest, children: filteredChildren };
        }
        return rest;
      })
      .filter(Boolean);
  };

  const menuItems = useMemo(
    () => filterMenuByRole(baseMenuItems),
    [baseMenuItems, role] //eslint-disable-line react-hooks/exhaustive-deps
  );

  // Hàm tìm parent key của một key
  const getParentKey = (key) => {
    for (const item of menuItems) {
      if (item.children) {
        if (item.children.some((child) => child.key === key)) {
          return item.key;
        }
      }
    }
    return null;
  };

  // Xử lý khi chọn menu item
  const handleClick = ({ key }) => {
    const parentKey = getParentKey(key);
    if (parentKey) {
      // Nếu key thuộc dropdown, chỉ mở dropdown của parent
      setOpenKeys([parentKey]);
    } else {
      // Nếu key là menu cấp 1 (như dashboard, alerts), đóng hết dropdown
      setOpenKeys([]);
    }
    // Chỉ navigate nếu key không phải menu cha
    if (!menuItems.find((item) => item.key === key)?.children) {
      navigate(key);
    }
  };

  // Xử lý khi mở/đóng dropdown
  const handleOpenChange = (keys) => {
    // Chỉ giữ dropdown cuối cùng được mở
    setOpenKeys(keys.length > 0 ? [keys[keys.length - 1]] : []);
  };

  return (
    <div
      style={{
        height: "100vh",
        background: "#0f172a", // xanh đậm dịu hơn Ant default
        color: "#fff",
        display: "flex",
        flexDirection: "column",
        fontSize: "14px",
      }}
    >
      {/* HEADER / LOGO */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 10,
          padding: "16px 18px",
          borderBottom: "1px solid rgba(255,255,255,0.08)",
        }}
      >
        {/* ICON THÚ Y */}
        <div
          style={{
            width: 40,
            height: 40,
            borderRadius: "50%",
            background: "rgba(56,161,105,0.15)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 22,
          }}
        >
          🐾
        </div>

        <div style={{ lineHeight: 1.2 }}>
          <div style={{ fontSize: 15, fontWeight: 600 }}>PetClinic Shop</div>
          <div style={{ fontSize: 11, color: "#94a3b8" }}>Manager System</div>
        </div>
      </div>

      {/* MENU */}
      <Menu
        theme="dark"
        mode="inline"
        selectedKeys={[location.pathname]}
        openKeys={openKeys}
        onClick={handleClick}
        onOpenChange={handleOpenChange}
        items={menuItems}
        style={{
          background: "#0f172a",
          borderRight: "none",
          paddingTop: 8,
        }}
      />
    </div>
  );
}

export default Sidebar;
