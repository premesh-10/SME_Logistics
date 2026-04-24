import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useParams, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

const StoreOrders: React.FC = () => {
  const { storeId } = useParams<{ storeId: string }>();
  const { token } = useAuth();
  const [orders, setOrders] = useState<any[]>([]);
  const [partnerIdInput, setPartnerIdInput] = useState<{ [key: number]: string }>({});

  useEffect(() => {
    fetchOrders();
  }, [storeId]);

  const fetchOrders = async () => {
    try {
      const res = await axios.get(`http://localhost:5000/api/orders/store/${storeId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setOrders(res.data.data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleStatusChange = async (orderId: number, newStatus: string) => {
    try {
      await axios.put(`http://localhost:5000/api/orders/${orderId}/status`, 
        { status: newStatus },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      fetchOrders();
    } catch (err) {
      console.error(err);
    }
  };

  const handleAssignPartner = async (orderId: number) => {
    const partnerId = partnerIdInput[orderId];
    if (!partnerId) return;

    try {
      await axios.post('http://localhost:5000/api/deliveries/assign',
        { orderId, partnerId },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      alert('Delivery Partner Assigned!');
      fetchOrders();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to assign partner');
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-4xl mx-auto">
        <Link to="/business/dashboard" className="text-blue-600 hover:underline mb-4 inline-block">&larr; Back to Dashboard</Link>
        <h1 className="text-3xl font-bold text-gray-800 mb-8">Manage Orders</h1>
        
        <div className="space-y-4">
          {orders.map((order) => (
            <div key={order.id} className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 flex flex-col md:flex-row justify-between">
              <div>
                <p className="text-sm text-gray-500 mb-1">Order #{order.id} - {new Date(order.createdAt).toLocaleString()}</p>
                <p className="font-medium text-gray-800 mb-2">Customer: {order.customer.name || order.customer.email}</p>
                <div className="text-sm text-gray-600 mb-4">
                  {order.items.map((item: any) => (
                    <div key={item.id}>- {item.quantity}x {item.product.name} (${item.price})</div>
                  ))}
                </div>
                <p className="font-bold text-lg mb-4 md:mb-0">Total: ${order.total.toFixed(2)}</p>
              </div>
              <div className="flex flex-col items-end md:w-1/3">
                <div className="w-full bg-gray-50 p-4 rounded-lg mb-4">
                  <p className="text-sm font-bold text-gray-700 mb-2">Assign Delivery Partner (ID):</p>
                  <div className="flex">
                    <input 
                      type="number" 
                      placeholder="Partner ID"
                      className="px-3 py-1 border rounded-l-lg w-full text-sm focus:outline-none"
                      value={partnerIdInput[order.id] || ''}
                      onChange={(e) => setPartnerIdInput({ ...partnerIdInput, [order.id]: e.target.value })}
                    />
                    <button 
                      onClick={() => handleAssignPartner(order.id)}
                      className="bg-blue-600 text-white px-3 py-1 rounded-r-lg text-sm font-bold hover:bg-blue-700"
                    >
                      Assign
                    </button>
                  </div>
                </div>

                <p className="text-sm text-gray-500 mb-2">Update Status:</p>
                <select 
                  className="px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white mb-2"
                  value={order.status}
                  onChange={(e) => handleStatusChange(order.id, e.target.value)}
                  disabled={order.status === 'DELIVERED' || order.status === 'CANCELLED'}
                >
                  <option value="PLACED">Placed</option>
                  <option value="ACCEPTED">Accepted</option>
                  <option value="OUT_FOR_DELIVERY">Out for Delivery</option>
                  <option value="DELIVERED">Delivered</option>
                  <option value="CANCELLED">Cancelled</option>
                </select>
              </div>
            </div>
          ))}
          {orders.length === 0 && <p className="text-gray-500">No orders received yet.</p>}
        </div>
      </div>
    </div>
  );
};

export default StoreOrders;
