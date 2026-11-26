import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import ProtectedRoute from './components/ProtectedRoute';
import OrderNotifications from './components/OrderNotifications';
import Home from './pages/Home';
import Shop from './pages/Shop';
import ChangePassword from './pages/ChangePassword';
import Login from './pages/Login';
import Register from './pages/Register';
import Cart from './pages/Cart';
import UserHistory from './pages/UserHistory';
import CashierDashboard from './pages/cashier/CashierDashboard';
import CashierPOS from './pages/cashier/CashierPOS';
import CashierOrders from './pages/cashier/CashierOrders';
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminPnL from './pages/admin/AdminPnL';
import AdminCategories from './pages/admin/AdminCategories';
import AdminProducts from './pages/admin/AdminProducts';
import AdminUsers from './pages/admin/AdminUsers';
import AdminOrders from './pages/admin/AdminOrders';
import AdminVouchers from './pages/admin/AdminVouchers';
import MenuSalesReport from './pages/staff/MenuSalesReport';
import StaffCreateCustomer from './pages/staff/StaffCreateCustomer';
import Payment from './pages/Payment';
import PaymentFinish from './pages/PaymentFinish';
import Reservasi from './pages/Reservasi';
import Location from './pages/Location';
import AdminRooms from './pages/admin/AdminRooms';
import StaffReservations from './pages/staff/StaffReservations';
import QueueStatus from './pages/QueueStatus';
import TrackOrder from './pages/TrackOrder';
import LogisticsDashboard from './pages/logistics/LogisticsDashboard';
import LogisticsIngredients from './pages/logistics/LogisticsIngredients';
import LogisticsRecipes from './pages/logistics/LogisticsRecipes';
import LogisticsMutations from './pages/logistics/LogisticsMutations';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <OrderNotifications />
        <CartProvider>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/shop" element={<Shop />} />
            <Route path="/login" element={<Login />} />
            <Route path="/akun/password" element={<ProtectedRoute><ChangePassword /></ProtectedRoute>} />
            <Route path="/register" element={<Register />} />
            <Route path="/reservasi" element={<Navigate to="/" replace />} />
            <Route path="/lokasi" element={<Location />} />
            <Route path="/pantau-pesanan" element={<TrackOrder />} />
            <Route path="/pantau" element={<TrackOrder />} />
            <Route path="/antrian" element={<TrackOrder />} />
            <Route path="/lacak-pesanan" element={<TrackOrder />} />
            <Route path="/keranjang" element={
              <ProtectedRoute roles={['user', 'cashier', 'superadmin']}>
                <Cart />
              </ProtectedRoute>
            } />
            <Route path="/riwayat" element={
              <ProtectedRoute roles={['user']}>
                <UserHistory />
              </ProtectedRoute>
            } />
            <Route path="/pesanan" element={
              <ProtectedRoute roles={['user']}>
                <UserHistory />
              </ProtectedRoute>
            } />
            <Route path="/reservasi/saya" element={
              <ProtectedRoute roles={['user']}>
                <UserHistory />
              </ProtectedRoute>
            } />
            <Route path="/pembayaran/:orderId" element={
              <ProtectedRoute roles={['user', 'cashier', 'superadmin']}>
                <Payment />
              </ProtectedRoute>
            } />
            <Route path="/pembayaran/:orderId/selesai" element={
              <ProtectedRoute roles={['user', 'cashier', 'superadmin']}>
                <PaymentFinish />
              </ProtectedRoute>
            } />
            <Route path="/antrian/:orderId" element={<QueueStatus />} />
            <Route path="/kasir" element={
              <ProtectedRoute roles={['cashier']}>
                <CashierDashboard />
              </ProtectedRoute>
            } />
            <Route path="/kasir/laporan-menu" element={<ProtectedRoute roles={['cashier']}><MenuSalesReport /></ProtectedRoute>} />
            <Route path="/admin/laporan-menu" element={<ProtectedRoute roles={['superadmin']}><MenuSalesReport /></ProtectedRoute>} />
            <Route path="/kasir/pos" element={<ProtectedRoute roles={['cashier']}><CashierPOS /></ProtectedRoute>} />
            <Route path="/kasir/orders" element={
              <ProtectedRoute roles={['cashier']}>
                <CashierOrders />
              </ProtectedRoute>
            } />
            <Route path="/kasir/pelanggan" element={
              <ProtectedRoute roles={['cashier']}>
                <StaffCreateCustomer />
              </ProtectedRoute>
            } />
            <Route path="/kasir/reservasi" element={
              <ProtectedRoute roles={['cashier']}>
                <StaffReservations role="cashier" />
              </ProtectedRoute>
            } />
            <Route path="/admin" element={
              <ProtectedRoute roles={['superadmin']}>
                <AdminDashboard />
              </ProtectedRoute>
            } />
            <Route path="/admin/pnl" element={
              <ProtectedRoute roles={['superadmin']}>
                <AdminPnL />
              </ProtectedRoute>
            } />
            <Route path="/admin/categories" element={<ProtectedRoute roles={['superadmin']}><AdminCategories /></ProtectedRoute>} />
            <Route path="/admin/products" element={
              <ProtectedRoute roles={['superadmin']}>
                <AdminProducts />
              </ProtectedRoute>
            } />
            <Route path="/admin/vouchers" element={
              <ProtectedRoute roles={['superadmin']}>
                <AdminVouchers />
              </ProtectedRoute>
            } />
            <Route path="/admin/users" element={
              <ProtectedRoute roles={['superadmin']}>
                <AdminUsers />
              </ProtectedRoute>
            } />
            <Route path="/admin/orders" element={
              <ProtectedRoute roles={['superadmin']}>
                <AdminOrders />
              </ProtectedRoute>
            } />
            <Route path="/admin/pelanggan" element={
              <ProtectedRoute roles={['superadmin']}>
                <StaffCreateCustomer />
              </ProtectedRoute>
            } />
            <Route path="/admin/rooms" element={
              <ProtectedRoute roles={['superadmin']}>
                <AdminRooms />
              </ProtectedRoute>
            } />
            <Route path="/admin/reservasi" element={
              <ProtectedRoute roles={['superadmin']}>
                <StaffReservations role="superadmin" />
              </ProtectedRoute>
            } />

            {/* Logistics Routes */}
            <Route path="/logistik" element={
              <ProtectedRoute roles={['logistics', 'superadmin']}>
                <LogisticsDashboard />
              </ProtectedRoute>
            } />
            <Route path="/logistik/bahan" element={
              <ProtectedRoute roles={['logistics', 'superadmin']}>
                <LogisticsIngredients />
              </ProtectedRoute>
            } />
            <Route path="/logistik/resep" element={
              <ProtectedRoute roles={['logistics', 'superadmin']}>
                <LogisticsRecipes />
              </ProtectedRoute>
            } />
            <Route path="/logistik/mutasi" element={
              <ProtectedRoute roles={['logistics', 'superadmin']}>
                <LogisticsMutations />
              </ProtectedRoute>
            } />

            {/* Admin Aliases for Logistics Features */}
            <Route path="/admin/bahan" element={
              <ProtectedRoute roles={['superadmin']}>
                <LogisticsIngredients />
              </ProtectedRoute>
            } />
            <Route path="/admin/resep" element={
              <ProtectedRoute roles={['superadmin']}>
                <LogisticsRecipes />
              </ProtectedRoute>
            } />
            <Route path="/admin/mutasi" element={
              <ProtectedRoute roles={['superadmin']}>
                <LogisticsMutations />
              </ProtectedRoute>
            } />
          </Routes>
        </CartProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
