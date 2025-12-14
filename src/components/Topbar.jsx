// src/containers/Topbar.jsx
import { useRecoilState } from "recoil";
import { userState } from "../core/atoms";
import {
  Dropdown,
  Avatar,
  Space,
  Badge,
  Button,
  Breadcrumb,
  Tooltip,
} from "antd";
import {
  UserOutlined,
  LogoutOutlined,
  HomeOutlined,
  SettingOutlined,
  RobotOutlined,
} from "@ant-design/icons";
import { useNavigate, useLocation } from "react-router-dom";
import { useEffect, useState } from "react"; // eslint-disable-line no-unused-vars
import AlertsDropdown from "../components/AlertsDropdown";

const BASE_URL = "http://localhost:3000";

function Topbar() {
  const [user, setUser] = useRecoilState(userState);
  const navigate = useNavigate();
  const location = useLocation();
  const [alertCount, setAlertCount] = useState(0);

  const buildAvatarUrl = (url) => {
    if (!url) return null;
    if (url.startsWith("http://") || url.startsWith("https://")) return url;
    return `${BASE_URL}${url}`;
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  };

  const menuItems = [
    {
      key: "logout",
      label: "Đăng xuất",
      icon: <LogoutOutlined />,
      onClick: handleLogout,
    },

    {
      key: "settings",
      label: "Cài đặt",
      icon: <SettingOutlined />,
      onClick: () => navigate("/settings"),
    },
  ];

  const breadcrumbItems = [
    {
      title: <HomeOutlined />,
      href: "/",
      onClick: () => navigate("/"),
    },
    ...(() => {
      if (
        location.pathname.startsWith("/orders/") &&
        location.pathname !== "/orders"
      ) {
        const orderId = location.pathname.split("/").pop();
        return [
          {
            title: "Lịch sử bán hàng",
            href: "/orders",
            onClick: () => navigate("/orders"),
          },
          { title: `Chi tiết hóa đơn ${orderId}` },
        ];
      }
      switch (location.pathname) {
        case "/":
          return [{ title: "Tổng quan" }];
        case "/products":
          return [{ title: "Quản lý Sản phẩm" }];
        case "/categories":
          return [{ title: "Quản lý Danh mục" }];
        case "/orders":
          return [{ title: "Lịch sử bán hàng" }];
        case "/purchases":
          return [{ title: "Quản lý Nhập kho" }];
        case "/customers":
          return [{ title: "Quản lý Khách hàng" }];
        case "/suppliers":
          return [{ title: "Quản lý Nhà cung cấp" }];
        case "/employees":
          return [{ title: "Quản lý Nhân viên" }];
        case "/promotions":
          return [{ title: "Quản lý Khuyến mãi" }];
        case "/ordersPOS":
          return [{ title: "Hóa đơn Bán hàng" }];
        case "/settings":
          return [{ title: "Cài đặt" }];
        case "/reports":
        case "/reports/inventory":
        case "/reports/revenue-expense":
        case "/reports/financial-transactions":
        case "/reports/employee-performance":
          return [{ title: "Báo cáo" }];
        case "/alerts":
          return [{ title: "Cảnh báo" }];
        default:
          return [];
      }
    })(),
  ];
  return (
    <div
      className="topbar-container"
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "10px 16px",
        background: "linear-gradient(90deg, #f7fafc 0%, #eef7f2 100%)",
        borderBottom: "1px solid #e5e7eb",
        position: "relative",
      }}
    >
      {/* ICON THÚ Y MỜ */}
      <div
        style={{
          position: "absolute",
          left: 12,
          top: "50%",
          transform: "translateY(-50%)",
          fontSize: 60,
          opacity: 0.15,
          pointerEvents: "none",
        }}
      >
        🐾
      </div>

      {/* BREADCRUMB */}
      <Breadcrumb
        items={breadcrumbItems.map((b) => ({
          title: (
            <span style={{ color: "#2d3748", fontWeight: 500 }}>{b.title}</span>
          ),
          onClick: b.onClick,
        }))}
        style={{ margin: "0 16px", zIndex: 1 }}
      />

      {/* RIGHT SIDE */}
      <div
        className="topbar-right"
        style={{
          display: "flex",
          alignItems: "center",
          gap: 12,
          zIndex: 1,
        }}
      >
        {/* AI BUTTON */}
        <Button
          type="primary"
          icon={<RobotOutlined />}
          onClick={() => navigate("/ai/predictions")}
          style={{
            background: "#38a169",
            border: "none",
            display: "flex",
            alignItems: "center",
            fontWeight: 500,
          }}
        >
          Trợ lý AI nhập kho
        </Button>

        {/* ALERT */}
        <Badge count={alertCount}>
          <AlertsDropdown onCountChange={setAlertCount} />
        </Badge>

        {/* USER */}
        <Dropdown menu={{ items: menuItems }} trigger={["click"]}>
          <Space
            style={{
              cursor: "pointer",
              padding: "4px 8px",
              borderRadius: 6,
              transition: "background 0.2s",
            }}
          >
            <Avatar
              src={buildAvatarUrl(user?.avatar)}
              icon={<UserOutlined />}
              size="large"
              style={{ backgroundColor: "#c6f6d5", color: "#2f855a" }}
            />
            <span style={{ color: "#2d3748", fontWeight: 500 }}>
              {user?.username}
            </span>
            <span style={{ fontSize: 12, color: "#718096" }}>
              ({user?.role})
            </span>
          </Space>
        </Dropdown>
      </div>
    </div>
  );
}

export default Topbar;
