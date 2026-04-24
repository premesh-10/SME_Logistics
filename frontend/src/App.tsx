import React from 'react';
import { Toaster } from 'react-hot-toast';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { CartProvider } from './contexts/CartContext';
import { SocketProvider } from './contexts/SocketContext';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import BusinessDashboard from './pages/BusinessDashboard';
import StoreManager from './pages/StoreManager';
import StoreList from './pages/StoreList';
import Storefront from './pages/Storefront';
import Cart from './pages/Cart';
import OrderHistory from './pages/OrderHistory';
import StoreOrders from './pages/StoreOrders';
import DeliveryDashboard from './pages/DeliveryDashboard';
import OrderTracker from './pages/OrderTracker';
import AdminDashboard from './pages/AdminDashboard';
import ProtectedRoute from './components/ProtectedRoute';

function App() {
  return (
    <AuthProvider>
      <CartProvider>
        <SocketProvider>
          <Toaster position="top-right" />
          <Router>
            <Routes>
              <Route path="/" element={<Navigate to="/stores" replace />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              
              <Route path="/stores" element={<StoreList />} />
              <Route path="/stores/:id" element={<Storefront />} />
              <Route path="/cart" element={<Cart />} />
              
              <Route element={<ProtectedRoute />}>
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/orders" element={<OrderHistory />} />
                <Route path="/orders/:id/track" element={<OrderTracker />} />
              </Route>

              <Route element={<ProtectedRoute allowedRoles={['BUSINESS_OWNER', 'ADMIN']} />}>
                <Route path="/business/dashboard" element={<BusinessDashboard />} />
                <Route path="/business/store/:id" element={<StoreManager />} />
                <Route path="/business/store/:storeId/orders" element={<StoreOrders />} />
              </Route>

              <Route element={<ProtectedRoute allowedRoles={['DELIVERY_PARTNER', 'ADMIN']} />}>
                <Route path="/delivery/dashboard" element={<DeliveryDashboard />} />
              </Route>

              <Route element={<ProtectedRoute allowedRoles={['ADMIN']} />}>
                <Route path="/admin/dashboard" element={<AdminDashboard />} />
              </Route>
            </Routes>
          </Router>
        </SocketProvider>
      </CartProvider>
    </AuthProvider>
  );
}

export default App;
