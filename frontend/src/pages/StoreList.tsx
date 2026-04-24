import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';

const StoreList: React.FC = () => {
  const [stores, setStores] = useState<any[]>([]);

  useEffect(() => {
    const fetchStores = async () => {
      try {
        const res = await axios.get('http://localhost:5000/api/stores');
        setStores(res.data.data);
      } catch (err) {
        console.error(err);
      }
    };
    fetchStores();
  }, []);

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-4xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold text-gray-800">Local Stores</h1>
          <Link to="/login" className="text-blue-600 hover:underline">Business Login</Link>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {stores.map((store) => (
            <Link key={store.id} to={`/stores/${store.id}`} className="block bg-white p-6 rounded-xl shadow-sm border border-gray-100 hover:shadow-md transition">
              <h3 className="text-xl font-bold text-gray-800 mb-2">{store.name}</h3>
              <p className="text-gray-600 mb-4">{store.description}</p>
              <p className="text-sm text-gray-400">By {store.owner?.name || 'Unknown'}</p>
            </Link>
          ))}
          {stores.length === 0 && <p className="text-gray-500">No stores available right now.</p>}
        </div>
      </div>
    </div>
  );
};

export default StoreList;
