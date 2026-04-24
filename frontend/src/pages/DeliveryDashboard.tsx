import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { useAuth } from '../contexts/AuthContext';
import { useSocket } from '../contexts/SocketContext';
import DeliveryRoute from '../components/DeliveryRoute';

const DeliveryDashboard: React.FC = () => {
  const { token, logout } = useAuth();
  const { socket } = useSocket();
  const [deliveries, setDeliveries] = useState<any[]>([]);
  const [earnings, setEarnings] = useState<any>(null);
  const [trackingOrderId, setTrackingOrderId] = useState<number | null>(null);
  const trackingIntervalRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    fetchDeliveries();
    fetchEarnings();
  }, [token]);

  const fetchEarnings = async () => {
    try {
      const res = await axios.get('http://localhost:5000/api/finance/earnings', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setEarnings(res.data.data);
    } catch (error) {
      console.error('Failed to fetch earnings', error);
    }
  };

  const fetchDeliveries = async () => {
    try {
      const res = await axios.get('http://localhost:5000/api/deliveries/my-deliveries', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setDeliveries(res.data.data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleStatusUpdate = async (deliveryId: number, status: string) => {
    try {
      await axios.put(`http://localhost:5000/api/deliveries/${deliveryId}/status`,
        { status },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (status === 'DELIVERED') {
        stopMockTracking();
      }
      fetchDeliveries();
    } catch (err) {
      console.error(err);
    }
  };

  const startMockTracking = (orderId: number) => {
    if (!socket) return;
    setTrackingOrderId(orderId);
    
    // Initial mock coordinates (e.g., city center)
    let lat = 51.505;
    let lng = -0.09;

    trackingIntervalRef.current = setInterval(() => {
      // Slightly change coordinates to simulate movement
      lat += (Math.random() - 0.5) * 0.001;
      lng += (Math.random() - 0.5) * 0.001;
      
      socket.emit('locationUpdate', { orderId, lat, lng });
    }, 2000);
  };

  const stopMockTracking = () => {
    if (trackingIntervalRef.current) {
      clearInterval(trackingIntervalRef.current);
      trackingIntervalRef.current = null;
    }
    setTrackingOrderId(null);
  };

  useEffect(() => {
    return () => stopMockTracking();
  }, []);

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-4xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold text-gray-800">Delivery Dashboard</h1>
          <button onClick={logout} className="px-4 py-2 bg-white text-red-600 rounded-lg shadow-sm border border-gray-200">Logout</button>
        </div>

        {/* Financial Widget */}
        {earnings && (
          <div className="bg-gradient-to-r from-blue-500 to-indigo-600 rounded-xl shadow-md p-6 mb-8 text-white">
            <h2 className="text-xl font-bold mb-4 flex items-center"><span className="mr-2">💸</span> My Payouts</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <p className="text-blue-100 text-sm font-medium">Total Lifetime Earnings</p>
                <p className="text-3xl font-black">${earnings.totalEarnings.toFixed(2)}</p>
              </div>
              <div>
                <p className="text-blue-100 text-sm font-medium">Pending Settlement</p>
                <p className="text-3xl font-black text-yellow-200">${earnings.pendingEarnings.toFixed(2)}</p>
              </div>
              <div>
                <p className="text-blue-100 text-sm font-medium">Settled & Paid</p>
                <p className="text-3xl font-black text-white">${earnings.settledEarnings.toFixed(2)}</p>
              </div>
            </div>
            <p className="text-sm text-blue-200 mt-4 font-medium">* Based on {earnings.completedDeliveries} completed deliveries.</p>
          </div>
        )}

        {/* Dynamic Route Map */}
        <DeliveryRoute />

        <h2 className="text-2xl font-bold text-gray-800 mb-4">Active Deliveries</h2>
        <div className="space-y-4">
          {deliveries.map((delivery) => (
            <div key={delivery.id} className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 flex flex-col md:flex-row justify-between">
              <div className="mb-4 md:mb-0">
                <span className={`inline-block px-3 py-1 rounded-full text-xs font-bold mb-3 ${
                  delivery.order.status === 'DELIVERED' ? 'bg-green-100 text-green-700' :
                  delivery.order.status === 'OUT_FOR_DELIVERY' ? 'bg-yellow-100 text-yellow-800' :
                  'bg-blue-100 text-blue-700'
                }`}>
                  {delivery.order.status}
                </span>
                <p className="text-sm text-gray-500 mb-1">Assigned: {new Date(delivery.assignedAt).toLocaleString()}</p>
                <p className="text-lg font-bold text-gray-800">Store: {delivery.order.store.name}</p>
                <p className="font-medium text-gray-700 mb-2">Customer: {delivery.order.customer.name || delivery.order.customer.email}</p>
                <div className="text-sm text-gray-600 bg-gray-50 p-3 rounded-lg mt-2">
                  <p className="font-bold mb-1">Order Details:</p>
                  {delivery.order.items.map((item: any) => (
                    <div key={item.id}>- {item.quantity}x {item.product.name}</div>
                  ))}
                </div>
              </div>
              <div className="flex flex-col justify-center space-y-2 md:w-48">
                {delivery.order.status !== 'DELIVERED' && delivery.order.status !== 'CANCELLED' && (
                  <>
                    <button 
                      onClick={() => handleStatusUpdate(delivery.id, 'OUT_FOR_DELIVERY')}
                      className={`px-4 py-2 rounded-lg font-bold text-sm transition ${
                        delivery.order.status === 'OUT_FOR_DELIVERY' ? 'bg-gray-200 text-gray-500 cursor-not-allowed' : 'bg-yellow-500 hover:bg-yellow-600 text-white'
                      }`}
                      disabled={delivery.order.status === 'OUT_FOR_DELIVERY'}
                    >
                      Mark Out for Delivery
                    </button>
                    
                    {delivery.order.status === 'OUT_FOR_DELIVERY' && trackingOrderId !== delivery.order.id && (
                      <button 
                        onClick={() => startMockTracking(delivery.order.id)}
                        className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg font-bold text-sm transition animate-pulse"
                      >
                        Start Mock Journey
                      </button>
                    )}
                    
                    {trackingOrderId === delivery.order.id && (
                      <div className="bg-purple-100 text-purple-700 px-4 py-2 rounded-lg font-bold text-sm text-center border border-purple-300">
                        Broadcasting Location...
                      </div>
                    )}

                    <button 
                      onClick={() => handleStatusUpdate(delivery.id, 'DELIVERED')}
                      className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg font-bold text-sm transition mt-4"
                    >
                      Mark Delivered
                    </button>
                  </>
                )}
                {delivery.order.status === 'DELIVERED' && (
                  <p className="text-center font-bold text-green-600">Successfully Delivered</p>
                )}
              </div>
            </div>
          ))}
          {deliveries.length === 0 && (
            <div className="bg-white p-8 rounded-xl text-center shadow-sm border border-gray-100">
              <p className="text-gray-500 text-lg">No active deliveries assigned.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default DeliveryDashboard;
