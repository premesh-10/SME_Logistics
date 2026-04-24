import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../contexts/AuthContext';
import { Link } from 'react-router-dom';

const BusinessDashboard: React.FC = () => {
  const { token, logout } = useAuth();
  const [stores, setStores] = useState<any[]>([]);
  const [newStoreName, setNewStoreName] = useState('');
  const [newStoreDesc, setNewStoreDesc] = useState('');
  const [earnings, setEarnings] = useState<any>(null);

  useEffect(() => {
    fetchStores();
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

  const fetchStores = async () => {
    try {
      const res = await axios.get('http://localhost:5000/api/stores/owner/my-stores', {
        headers: { Authorization: `Bearer ${token}` },
      });
      setStores(res.data.data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleCreateStore = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await axios.post(
        'http://localhost:5000/api/stores',
        { name: newStoreName, description: newStoreDesc },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setNewStoreName('');
      setNewStoreDesc('');
      fetchStores();
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Are you sure you want to delete this store?')) return;
    try {
      await axios.delete(`http://localhost:5000/api/stores/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      fetchStores();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-4xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold text-gray-800">Business Dashboard</h1>
          <button onClick={logout} className="px-4 py-2 bg-white text-red-600 rounded-lg shadow-sm border border-gray-200">Logout</button>
        </div>

        {/* Financial Widget */}
        {earnings && (
          <div className="bg-gradient-to-r from-emerald-500 to-teal-600 rounded-xl shadow-md p-6 mb-8 text-white">
            <h2 className="text-xl font-bold mb-4 flex items-center"><span className="mr-2">💰</span> Financial Overview</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <p className="text-emerald-100 text-sm font-medium">Total Lifetime Earnings</p>
                <p className="text-3xl font-black">${earnings.totalEarnings.toFixed(2)}</p>
              </div>
              <div>
                <p className="text-emerald-100 text-sm font-medium">Pending Settlement</p>
                <p className="text-3xl font-black text-yellow-200">${earnings.pendingEarnings.toFixed(2)}</p>
              </div>
              <div>
                <p className="text-emerald-100 text-sm font-medium">Settled & Paid</p>
                <p className="text-3xl font-black text-white">${earnings.settledEarnings.toFixed(2)}</p>
              </div>
            </div>
          </div>
        )}

        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 mb-8">
          <h2 className="text-xl font-semibold mb-4">Create New Store</h2>
          <form onSubmit={handleCreateStore} className="space-y-4">
            <input
              type="text"
              placeholder="Store Name"
              className="w-full px-3 py-2 border rounded-lg"
              value={newStoreName}
              onChange={(e) => setNewStoreName(e.target.value)}
              required
            />
            <textarea
              placeholder="Description"
              className="w-full px-3 py-2 border rounded-lg"
              value={newStoreDesc}
              onChange={(e) => setNewStoreDesc(e.target.value)}
            />
            <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded-lg">Create Store</button>
          </form>
        </div>

        <h2 className="text-2xl font-bold text-gray-800 mb-4">My Stores</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {stores.map((store) => (
            <div key={store.id} className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
              <h3 className="text-xl font-bold text-gray-800 mb-2">{store.name}</h3>
              <p className="text-gray-600 mb-4">{store.description}</p>
              <div className="flex space-x-2">
                <Link to={`/business/store/${store.id}`} className="bg-blue-100 text-blue-700 px-3 py-1 rounded-lg text-sm font-medium">Manage Products</Link>
                <Link to={`/business/store/${store.id}/orders`} className="bg-green-100 text-green-700 px-3 py-1 rounded-lg text-sm font-medium">Orders</Link>
                <button onClick={() => handleDelete(store.id)} className="bg-red-100 text-red-700 px-3 py-1 rounded-lg text-sm font-medium">Delete</button>
              </div>
            </div>
          ))}
          {stores.length === 0 && <p className="text-gray-500">You don't have any stores yet.</p>}
        </div>
      </div>
    </div>
  );
};

export default BusinessDashboard;
