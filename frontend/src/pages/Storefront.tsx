import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useParams, Link } from 'react-router-dom';
import { useCart } from '../contexts/CartContext';

const Storefront: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [store, setStore] = useState<any>(null);
  const { items, addToCart } = useCart();

  useEffect(() => {
    const fetchStore = async () => {
      try {
        const res = await axios.get(`http://localhost:5000/api/stores/${id}`);
        setStore(res.data.data);
      } catch (err) {
        console.error(err);
      }
    };
    fetchStore();
  }, [id]);

  if (!store) return <div className="p-8">Loading...</div>;

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-4xl mx-auto">
        <div className="flex justify-between items-center mb-4">
          <Link to="/stores" className="text-blue-600 hover:underline">&larr; Back to Stores</Link>
          <Link to="/cart" className="bg-blue-100 text-blue-700 px-4 py-2 rounded-lg font-bold hover:bg-blue-200 flex items-center">
            Cart ({items.reduce((acc, item) => acc + item.quantity, 0)})
          </Link>
        </div>
        
        <div className="bg-white p-8 rounded-xl shadow-sm border border-gray-100 mb-8 text-center">
          <h1 className="text-4xl font-bold text-gray-800 mb-2">{store.name}</h1>
          <p className="text-gray-600">{store.description}</p>
        </div>

        <h2 className="text-2xl font-bold text-gray-800 mb-6">Menu / Products</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {store.products?.map((product: any) => (
            <div key={product.id} className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 flex flex-col">
              <h3 className="text-lg font-bold text-gray-800 mb-1">{product.name}</h3>
              <p className="text-gray-500 text-sm mb-4 flex-grow">{product.description}</p>
              <div className="flex justify-between items-center mt-auto">
                <span className="text-green-600 font-bold text-lg">${product.price.toFixed(2)}</span>
                <button 
                  onClick={() => addToCart(store.id, { productId: product.id, name: product.name, price: product.price, quantity: 1 })}
                  className="bg-blue-100 text-blue-700 px-3 py-1 rounded-lg text-sm font-medium hover:bg-blue-200"
                >
                  Add
                </button>
              </div>
            </div>
          ))}
          {(!store.products || store.products.length === 0) && <p className="text-gray-500 col-span-full text-center py-8">No products available in this store.</p>}
        </div>
      </div>
    </div>
  );
};

export default Storefront;
