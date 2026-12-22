import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api from '../services/api';
import { useAuth } from './AuthContext';

const CartContext = createContext(null);
export const useCart = () => useContext(CartContext);

const EMPTY = { items: [], totalAmount: 0, totalItems: 0 };

export function CartProvider({ children }) {
  const { user } = useAuth();
  const [cart, setCart] = useState(EMPTY);
  const [cartLoading, setCartLoading] = useState(false);

  const refreshCart = useCallback(async () => {
    if (!user || user.role !== 'customer') { setCart(EMPTY); return; }
    setCartLoading(true);
    try { const { data } = await api.get('/cart'); setCart(data); }
    catch { setCart(EMPTY); }
    finally { setCartLoading(false); }
  }, [user]);

  // Load the cart from MongoDB whenever the user logs in / out
  useEffect(() => { refreshCart(); }, [refreshCart]);

  const addToCart = async (productId, selectedSize, quantity = 1) => {
    const { data } = await api.post('/cart', { productId, selectedSize, quantity });
    setCart(data);
  };
  const updateQuantity = async (itemId, quantity) => {
    const { data } = await api.put(`/cart/${itemId}`, { quantity });
    setCart(data);
  };
  const removeItem = async (itemId) => {
    const { data } = await api.delete(`/cart/${itemId}`);
    setCart(data);
  };

  return (
    <CartContext.Provider value={{ cart, cartLoading, refreshCart, addToCart, updateQuantity, removeItem }}>
      {children}
    </CartContext.Provider>
  );
}
