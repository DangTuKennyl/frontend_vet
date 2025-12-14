import { useEffect } from 'react';
import { Routes, Route, useNavigate, Outlet, useLocation } from 'react-router-dom';
import { Layout, Spin, theme } from 'antd';
import { useRecoilState } from 'recoil';
import { userState } from './core/atoms';
import Sidebar from './components/Sidebar';
import Topbar from './components/Topbar';
import Login from './containers/Login';
import Products from './containers/Products';
import Settings from './containers/Settings';
import Categories from './containers/Categories';
import Units from './containers/Units';
import Suppliers from './containers/Suppliers';
import Customers from './containers/Customers';
import Employees from './containers/Employees';
import Promotions from './containers/Promotions';
import Orders from './containers/Orders';
import OrderPOS from './containers/OrderPOS';
import OrderDetail from './containers/OrderDetail';
import Purchases from './containers/Purchases';
import PurchaseDetail from './containers/PurchaseDetail';
import PurchaseCreate from './containers/PurchaseCreate';
import FinancialTransactions from './containers/FinancialTransactions';
import FinancialTransactionDetail from './containers/FinancialTransactionDetail';
import Alerts from './containers/Alerts';
import AlertDetail from './containers/AlertDetail';
import FinancialTransactionsReport from './containers/FinancialTransactionsReport';
import InventoryReport from './containers/InventoryReport';
import RevenueExpenseReport from './containers/RevenueExpenseReport';
import EmployeePerformanceReport from './containers/EmployeePerformanceReport';

import PredictionPage from './containers/PredictionPage';
// import FinancialTransactionsReport from './containers/FinancialTransactionsReport';
// import Reports from './containers/Reports';
// import Purchases from './containers/Purchases';
// import Reports from './containers/Reports';

const { Header, Sider, Content } = Layout;

function App() {
  // eslint-disable-next-line no-unused-vars
  const [user, setUser] = useRecoilState(userState);
  const navigate = useNavigate();
  const location = useLocation();
  const { token: { colorBgContainer } } = theme.useToken();

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token && location.pathname !== '/login') {
      navigate('/login');
    }
  }, [navigate, location]);

  if (!user && location.pathname !== '/login') {
    return <Spin size="large" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }} />;
  }

  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route
        element={
          <Layout style={{ minHeight: '100vh' }}>
            <Sider collapsible width={240} theme="dark">
              <Sidebar />
            </Sider>
            <Layout>
              <Header style={{ background: colorBgContainer, padding: 0, height: 64 }}>
                <Topbar />
              </Header>
              <Content style={{ margin: '16px' }}>
                <Outlet />
              </Content>
            </Layout>
          </Layout>
        }
      >
        <Route path="/" element={<RevenueExpenseReport />} />
        <Route path="/reports/revenue-expense" element={<RevenueExpenseReport />} />
        <Route path="/products" element={<Products />} />
        <Route path="/categories" element={<Categories />} />
        <Route path="/units" element={<Units />} />
        <Route path="/suppliers" element={<Suppliers />} />
        <Route path="/customers" element={<Customers />} />
        <Route path="/employees" element={<Employees />} />
        <Route path="/promotions" element={<Promotions />} />
        <Route path="/orders" element={<Orders />} />
        <Route path="/ordersPOS" element={<OrderPOS />} />
        <Route path="/orders/:id" element={<OrderDetail />} />
        <Route path="/purchases" element={<Purchases />} />
        <Route path="/purchases/detail/:id" element={<PurchaseDetail />} />
        <Route path="/purchases/create" element={<PurchaseCreate />} />
        <Route path="/purchases/edit/:id" element={<PurchaseCreate />} />

        <Route path="/financial-transactions" element={<FinancialTransactions />} />
        <Route path="/financial-transactions/:id" element={<FinancialTransactionDetail />} />
        <Route path="/alerts" element={<Alerts />} />
        <Route path="/alerts/:id" element={<AlertDetail />} />
        <Route path="/reports/financial-transactions" element={<FinancialTransactionsReport />} />
        <Route path="/reports/inventory" element={<InventoryReport />} />
        
        <Route path="/reports/employee-performance" element={<EmployeePerformanceReport />} />        
        <Route path="/settings" element={<Settings />} />

        <Route path="/ai/predictions" element={<PredictionPage />} />
      </Route>
    </Routes>
  );
}

export default App;