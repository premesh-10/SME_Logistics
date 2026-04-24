import React from 'react';
import { useCart } from '../contexts/CartContext';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';

const Cart: React.FC = () => {
  const { items, total, storeId, clearCart, removeFromCart } = useCart();
  const { isAuthenticated, token } = useAuth();
  const navigate = useNavigate();

  const handleCheckout = async () => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    
    try {
      await axios.post('http://localhost:5000/api/orders', {
        storeId,
        items: items.map(i => ({ productId: i.productId, quantity: i.quantity }))
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      alert('Order placed successfully!');
      clearCart();
      navigate('/orders');
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to place order');
    }
  };

  if (items.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-8">
        <h2 className="text-2xl font-bold text-gray-800 mb-4">Your cart is empty</h2>
        <Link to="/stores" className="text-blue-600 hover:underline">Go browse stores</Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-2xl mx-auto bg-white p-8 rounded-xl shadow-sm border border-gray-100">
        <h1 className="text-3xl font-bold text-gray-800 mb-8">Your Cart</h1>
        <div className="divide-y divide-gray-100 mb-8">
          {items.map(item => (
            <div key={item.productId} className="py-4 flex justify-between items-center">
              <div>
                <p className="font-bold text-gray-800">{item.name}</p>
                <p className="text-gray-500 text-sm">Qty: {item.quantity}</p>
              </div>
              <div className="flex items-center space-x-4">
                <span className="font-bold">${(item.price * item.quantity).toFixed(2)}</span>
                <button onClick={() => removeFromCart(item.productId)} className="text-red-500 text-sm hover:underline">Remove</button>
              </div>
            </div>
          ))}
        </div>
        <div className="flex justify-between items-center text-xl font-bold mb-8">
          <span>Total:</span>
          <span>${total.toFixed(2)}</span>
        </div>
        <button 
          onClick={handleCheckout} 
          className="w-full bg-blue-600 text-white font-bold py-3 rounded-lg hover:bg-blue-700 transition"
        >
          Checkout & Place Order
        </button>
      </div>
    </div>
  );
};

export default Cart;
