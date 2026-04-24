import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../contexts/AuthContext';
import { Link } from 'react-router-dom';

const OrderHistory: React.FC = () => {
  const { token } = useAuth();
  const [orders, setOrders] = useState<any[]>([]);

  useEffect(() => {
    const fetchOrders = async () => {
      try {
        const res = await axios.get('http://localhost:5000/api/orders/my-orders', {
          headers: { Authorization: `Bearer ${token}` }
        });
        setOrders(res.data.data);
      } catch (err) {
        console.error(err);
      }
    };
    fetchOrders();
  }, [token]);

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-4xl mx-auto">
        <Link to="/dashboard" className="text-blue-600 hover:underline mb-4 inline-block">&larr; Back to Dashboard</Link>
        <h1 className="text-3xl font-bold text-gray-800 mb-8">My Orders</h1>
        
        <div className="space-y-4">
          {orders.map((order) => (
            <div key={order.id} className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 flex flex-col md:flex-row justify-between md:items-center">
              <div>
                <p className="text-sm text-gray-500 mb-1">Order #{order.id} - {new Date(order.createdAt).toLocaleDateString()}</p>
                <h3 className="text-xl font-bold text-gray-800 mb-2">{order.store.name}</h3>
                <div className="text-sm text-gray-600 mb-4 md:mb-0">
                  {order.items.map((item: any) => (
                    <span key={item.id} className="mr-3">{item.quantity}x {item.product.name}</span>
                  ))}
                </div>
              </div>
              <div className="flex flex-col items-end">
                <span className={`px-3 py-1 rounded-full text-sm font-bold mb-2 ${
                  order.status === 'DELIVERED' ? 'bg-green-100 text-green-700' :
                  order.status === 'CANCELLED' ? 'bg-red-100 text-red-700' :
                  'bg-blue-100 text-blue-700'
                }`}>
                  {order.status}
                </span>
                <span className="font-bold text-lg mb-2">${order.total.toFixed(2)}</span>
                {order.status !== 'DELIVERED' && order.status !== 'CANCELLED' && (
                  <Link to={`/orders/${order.id}/track`} className="bg-purple-100 text-purple-700 px-3 py-1 rounded-lg text-sm font-medium hover:bg-purple-200">
                    Live Track
                  </Link>
                )}
              </div>
            </div>
          ))}
          {orders.length === 0 && <p className="text-gray-500">You have no past orders.</p>}
        </div>
      </div>
    </div>
  );
};

export default OrderHistory;
