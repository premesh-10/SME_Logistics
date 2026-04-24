import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useParams, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

const StoreManager: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { token } = useAuth();
  const [store, setStore] = useState<any>(null);
  const [newProductName, setNewProductName] = useState('');
  const [newProductDesc, setNewProductDesc] = useState('');
  const [newProductPrice, setNewProductPrice] = useState('');

  // Delivery partner assignment state
  const [deliveryPartners, setDeliveryPartners] = useState<any[]>([]);
  const [selectedPartnerId, setSelectedPartnerId] = useState<string>('');
  const [savingPartner, setSavingPartner] = useState(false);
  const [partnerSaved, setPartnerSaved] = useState(false);

  // AI State
  const [aiInsights, setAiInsights] = useState<any>(null);
  const [loadingAi, setLoadingAi] = useState(false);
  const [aiQuestion, setAiQuestion] = useState('');
  const [aiAnswer, setAiAnswer] = useState('');
  const [askingAi, setAskingAi] = useState(false);

  useEffect(() => {
    fetchStore();
    fetchDeliveryPartners();
  }, [id]);

  const fetchStore = async () => {
    try {
      const res = await axios.get(`http://localhost:5000/api/stores/${id}`);
      setStore(res.data.data);
      setSelectedPartnerId(res.data.data.defaultDeliveryPartnerId?.toString() || '');
    } catch (err) {
      console.error(err);
    }
  };

  const fetchDeliveryPartners = async () => {
    try {
      const res = await axios.get('http://localhost:5000/api/users/partners', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setDeliveryPartners(res.data.data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleSavePartner = async () => {
    setSavingPartner(true);
    setPartnerSaved(false);
    try {
      await axios.put(
        `http://localhost:5000/api/stores/${id}`,
        { defaultDeliveryPartnerId: selectedPartnerId ? parseInt(selectedPartnerId) : null },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setPartnerSaved(true);
      fetchStore();
      setTimeout(() => setPartnerSaved(false), 3000);
    } catch (err) {
      console.error(err);
    } finally {
      setSavingPartner(false);
    }
  };

  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await axios.post(
        'http://localhost:5000/api/products',
        { storeId: parseInt(id!), name: newProductName, description: newProductDesc, price: parseFloat(newProductPrice) },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setNewProductName('');
      setNewProductDesc('');
      setNewProductPrice('');
      fetchStore();
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async (productId: number) => {
    try {
      await axios.delete(`http://localhost:5000/api/products/${productId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      fetchStore();
    } catch (err) {
      console.error(err);
    }
  };

  const fetchAiInsights = async () => {
    setLoadingAi(true);
    try {
      const res = await axios.get(`http://localhost:5000/api/ai/demand-insights/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setAiInsights(res.data.data);
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to fetch AI insights. Check API key.');
    } finally {
      setLoadingAi(false);
    }
  };

  const handleAskAi = async () => {
    if (!aiQuestion) return;
    setAskingAi(true);
    try {
      const res = await axios.post(`http://localhost:5000/api/ai/ask/${id}`, 
        { question: aiQuestion },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setAiAnswer(res.data.data);
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to ask AI. Check API key.');
    } finally {
      setAskingAi(false);
    }
  };

  if (!store) return <div className="p-8">Loading...</div>;

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-6xl mx-auto">
        <Link to="/business/dashboard" className="text-blue-600 hover:underline mb-4 inline-block">&larr; Back to Dashboard</Link>
        
        <div className="flex flex-col lg:flex-row gap-8">
          {/* Main Content */}
          <div className="lg:w-2/3">
            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 mb-8">
              <h1 className="text-3xl font-bold text-gray-800 mb-2">Manage Store: {store.name}</h1>
              <p className="text-gray-600">{store.description}</p>
            </div>

            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 mb-8">
              <h2 className="text-xl font-semibold mb-4">Add Product</h2>
              <form onSubmit={handleAddProduct} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <input type="text" placeholder="Product Name" className="px-3 py-2 border rounded-lg" value={newProductName} onChange={(e) => setNewProductName(e.target.value)} required />
                <input type="number" step="0.01" placeholder="Price" className="px-3 py-2 border rounded-lg" value={newProductPrice} onChange={(e) => setNewProductPrice(e.target.value)} required />
                <textarea placeholder="Description" className="px-3 py-2 border rounded-lg md:col-span-2" value={newProductDesc} onChange={(e) => setNewProductDesc(e.target.value)} />
                <button type="submit" className="bg-green-600 text-white px-4 py-2 rounded-lg md:col-span-2">Add Product</button>
              </form>
            </div>

            {/* Delivery Partner Assignment */}
            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 mb-8">
              <h2 className="text-xl font-semibold mb-1">🚴 Preferred Delivery Partner</h2>
              <p className="text-sm text-gray-500 mb-4">Orders from this store will be automatically assigned to this partner.</p>
              <div className="flex gap-3 items-center">
                <select
                  className="flex-1 px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                  value={selectedPartnerId}
                  onChange={(e) => setSelectedPartnerId(e.target.value)}
                >
                  <option value="">-- No preferred partner (manual dispatch) --</option>
                  {deliveryPartners.map((partner: any) => (
                    <option key={partner.id} value={partner.id.toString()}>
                      {partner.name || partner.email} ({partner.email})
                    </option>
                  ))}
                </select>
                <button
                  onClick={handleSavePartner}
                  disabled={savingPartner}
                  className="px-5 py-2 bg-blue-600 text-white rounded-lg font-bold hover:bg-blue-700 transition disabled:opacity-50 whitespace-nowrap"
                >
                  {savingPartner ? 'Saving...' : 'Save'}
                </button>
              </div>
              {partnerSaved && <p className="text-green-600 text-sm font-medium mt-2">✅ Preferred partner saved!</p>}
              {store.defaultDeliveryPartner && (
                <p className="text-gray-500 text-sm mt-2">Currently assigned: <span className="font-semibold text-gray-800">{store.defaultDeliveryPartner.name || store.defaultDeliveryPartner.email}</span></p>
              )}
            </div>

            <h2 className="text-2xl font-bold text-gray-800 mb-4">Products</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {store.products?.map((product: any) => (
                <div key={product.id} className="bg-white p-4 rounded-xl shadow-sm border border-gray-100">
                  <h3 className="text-lg font-bold text-gray-800">{product.name}</h3>
                  <p className="text-gray-600 text-sm mb-2">{product.description}</p>
                  <p className="text-green-600 font-bold mb-4">${product.price.toFixed(2)}</p>
                  <button onClick={() => handleDelete(product.id)} className="bg-red-100 text-red-700 px-3 py-1 rounded-lg text-sm font-medium mt-4 w-full">Delete</button>
                </div>
              ))}
              {(!store.products || store.products.length === 0) && <p className="text-gray-500">No products added yet.</p>}
            </div>
          </div>

          {/* AI Sidebar */}
          <div className="lg:w-1/3">
            <div className="bg-gradient-to-br from-indigo-50 to-purple-50 p-6 rounded-xl shadow-sm border border-indigo-100 mb-8">
              <h2 className="text-2xl font-bold text-indigo-900 mb-4 flex items-center">
                <span className="mr-2">✨</span> AI Demand Insights
              </h2>
              
              {!aiInsights ? (
                <button 
                  onClick={fetchAiInsights} 
                  disabled={loadingAi}
                  className="w-full bg-indigo-600 text-white py-3 rounded-lg font-bold hover:bg-indigo-700 transition"
                >
                  {loadingAi ? 'Generating Insights...' : 'Generate AI Insights'}
                </button>
              ) : (
                <div className="space-y-4">
                  <div className="bg-white p-4 rounded-lg shadow-sm">
                    <h3 className="font-bold text-indigo-800 mb-2">🔥 High Demand Products</h3>
                    <ul className="list-disc pl-5 text-sm text-gray-700">
                      {aiInsights.highDemandProducts.map((p: string, i: number) => <li key={i}>{p}</li>)}
                    </ul>
                  </div>
                  
                  <div className="bg-white p-4 rounded-lg shadow-sm">
                    <h3 className="font-bold text-indigo-800 mb-2">⏰ Peak Time Slots</h3>
                    <ul className="list-disc pl-5 text-sm text-gray-700">
                      {aiInsights.peakTimeSlots.map((t: string, i: number) => <li key={i}>{t}</li>)}
                    </ul>
                  </div>

                  <div className="bg-white p-4 rounded-lg shadow-sm">
                    <h3 className="font-bold text-indigo-800 mb-2">📈 Region Trends</h3>
                    <p className="text-sm text-gray-700">{aiInsights.regionTrends}</p>
                  </div>

                  <div className="bg-white p-4 rounded-lg shadow-sm">
                    <h3 className="font-bold text-indigo-800 mb-2">📦 Inventory Suggestions</h3>
                    <div className="space-y-2">
                      {aiInsights.suggestedInventory.map((item: any, i: number) => (
                        <div key={i} className="text-sm border-l-2 border-indigo-300 pl-2">
                          <span className="font-bold text-gray-800">{item.product}</span>: <span className={item.suggestedStockAction === 'Increase' ? 'text-green-600 font-bold' : item.suggestedStockAction === 'Decrease' ? 'text-red-600 font-bold' : 'text-gray-600 font-bold'}>{item.suggestedStockAction}</span>
                          <p className="text-xs text-gray-500 mt-1">{item.reasoning}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Ask AI Component */}
            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
              <h2 className="text-xl font-bold text-gray-800 mb-4 flex items-center">
                Ask AI Assistant
              </h2>
              <textarea 
                className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 mb-4"
                rows={3}
                placeholder="e.g. What should I stock up on tomorrow?"
                value={aiQuestion}
                onChange={(e) => setAiQuestion(e.target.value)}
              />
              <button 
                onClick={handleAskAi}
                disabled={askingAi || !aiQuestion}
                className="w-full bg-gray-800 text-white py-2 rounded-lg font-bold hover:bg-gray-900 transition disabled:opacity-50"
              >
                {askingAi ? 'Thinking...' : 'Ask'}
              </button>
              
              {aiAnswer && (
                <div className="mt-4 p-4 bg-gray-50 rounded-lg border border-gray-200 text-sm text-gray-700 whitespace-pre-wrap">
                  {aiAnswer}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StoreManager;
