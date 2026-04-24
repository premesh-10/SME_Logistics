import React, { createContext, useContext, useState, ReactNode } from 'react';

export interface CartItem {
  productId: number;
  name: string;
  price: number;
  quantity: number;
}

interface CartContextType {
  storeId: number | null;
  items: CartItem[];
  addToCart: (storeId: number, item: CartItem) => void;
  removeFromCart: (productId: number) => void;
  clearCart: () => void;
  total: number;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export const CartProvider = ({ children }: { children: ReactNode }) => {
  const [storeId, setStoreId] = useState<number | null>(null);
  const [items, setItems] = useState<CartItem[]>([]);

  const addToCart = (newStoreId: number, item: CartItem) => {
    // Prevent adding items from different stores
    if (storeId !== null && storeId !== newStoreId && items.length > 0) {
      if (!window.confirm('Adding items from a new store will clear your current cart. Proceed?')) {
        return;
      }
      setItems([item]);
      setStoreId(newStoreId);
      return;
    }

    setStoreId(newStoreId);
    setItems((prev) => {
      const existingItem = prev.find(i => i.productId === item.productId);
      if (existingItem) {
        return prev.map(i => i.productId === item.productId ? { ...i, quantity: i.quantity + item.quantity } : i);
      }
      return [...prev, item];
    });
  };

  const removeFromCart = (productId: number) => {
    setItems((prev) => prev.filter(i => i.productId !== productId));
  };

  const clearCart = () => {
    setItems([]);
    setStoreId(null);
  };

  const total = items.reduce((acc, item) => acc + (item.price * item.quantity), 0);

  return (
    <CartContext.Provider value={{ storeId, items, addToCart, removeFromCart, clearCart, total }}>
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (context === undefined) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};
