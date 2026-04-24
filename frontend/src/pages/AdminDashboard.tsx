import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../contexts/AuthContext';
import { Navigate } from 'react-router-dom';

const AdminDashboard: React.FC = () => {
  const { token, user, logout } = useAuth();
  const [financials, setFinancials] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  if (user?.role !== 'ADMIN') return <Navigate to="/login" />;

  useEffect(() => {
    fetchFinancials();
  }, [token]);

  const fetchFinancials = async () => {
    try {
      const res = await axios.get('http://localhost:5000/api/finance/earnings', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setFinancials(res.data.data);
    } catch (err) {
      console.error('Failed to fetch admin financials', err);
    } finally {
      setLoading(false);
    }
  };

  const simulateSettlement = async () => {
    if (!window.confirm('Mark all pending transactions as settled?')) return;
    try {
      await axios.post('http://localhost:5000/api/finance/simulate-settlement', {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      alert('Settlement simulated successfully');
      fetchFinancials();
    } catch (err) {
      console.error(err);
      alert('Settlement failed');
    }
  };

  if (loading) return <div className="p-8">Loading Admin Dashboard...</div>;

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-6xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold text-gray-800">Admin Control Center</h1>
          <button onClick={logout} className="px-4 py-2 bg-white text-red-600 rounded-lg shadow-sm border border-gray-200">Logout</button>
        </div>

        {financials && (
          <>
            <div className="bg-gradient-to-r from-gray-900 to-gray-800 rounded-xl shadow-md p-6 mb-8 text-white">
              <h2 className="text-xl font-bold mb-6 flex items-center">
                <span className="mr-2">🌍</span> Platform Financial Overview
              </h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <div className="bg-white/10 p-4 rounded-lg">
                  <p className="text-gray-300 text-sm font-medium">Total GMV (Sales Volume)</p>
                  <p className="text-3xl font-black">${financials.totalGMV.toFixed(2)}</p>
                </div>
                <div className="bg-white/10 p-4 rounded-lg border-b-4 border-green-400">
                  <p className="text-green-300 text-sm font-medium">Platform Revenue (10%)</p>
                  <p className="text-3xl font-black text-green-400">${financials.totalPlatformCommission.toFixed(2)}</p>
                </div>
                <div className="bg-white/10 p-4 rounded-lg">
                  <p className="text-gray-300 text-sm font-medium">Total Pending Settlements</p>
                  <p className="text-3xl font-black text-yellow-400">${financials.pendingSettlements.toFixed(2)}</p>
                </div>
                <div className="bg-white/10 p-4 rounded-lg">
                  <p className="text-gray-300 text-sm font-medium">Total Settled & Paid Out</p>
                  <p className="text-3xl font-black">${financials.settledAmount.toFixed(2)}</p>
                </div>
              </div>
            </div>

            <div className="flex justify-end mb-8">
              <button 
                onClick={simulateSettlement}
                className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 px-6 rounded-lg shadow-sm transition"
              >
                Run Monthly Settlement Cycle
              </button>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="p-6 border-b border-gray-100">
                <h3 className="text-xl font-bold text-gray-800">Recent Ledger Transactions</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-gray-50 text-gray-600 text-sm">
                      <th className="p-4 border-b">Tx ID</th>
                      <th className="p-4 border-b">Order ID</th>
                      <th className="p-4 border-b">Total Paid</th>
                      <th className="p-4 border-b">Platform Cut</th>
                      <th className="p-4 border-b">Store Payout</th>
                      <th className="p-4 border-b">Delivery Payout</th>
                      <th className="p-4 border-b">Status</th>
                      <th className="p-4 border-b">Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {financials.recentTransactions.map((tx: any) => (
                      <tr key={tx.id} className="hover:bg-gray-50 text-sm border-b">
                        <td className="p-4 text-gray-500">#{tx.id}</td>
                        <td className="p-4 font-medium">#{tx.orderId}</td>
                        <td className="p-4 font-bold text-gray-800">${tx.totalAmount.toFixed(2)}</td>
                        <td className="p-4 text-green-600 font-bold">${tx.platformCommission.toFixed(2)}</td>
                        <td className="p-4 text-gray-600">${tx.businessEarning.toFixed(2)}</td>
                        <td className="p-4 text-gray-600">${tx.deliveryFee.toFixed(2)}</td>
                        <td className="p-4">
                          <span className={`px-2 py-1 rounded text-xs font-bold ${tx.status === 'SETTLED' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'}`}>
                            {tx.status}
                          </span>
                        </td>
                        <td className="p-4 text-gray-500">{new Date(tx.createdAt).toLocaleDateString()}</td>
                      </tr>
                    ))}
                    {financials.recentTransactions.length === 0 && (
                      <tr><td colSpan={8} className="p-8 text-center text-gray-500">No transactions recorded yet.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default AdminDashboard;
