import React, { createContext, useContext, useState, useCallback, useEffect, useRef } from 'react';
import { consumerApi } from '../services/apiService';
import { useAuth } from './AuthContext';

export interface CartItem {
  id: string;
  productId: string;
  name: string;
  price: number;
  quantity: number;
  image?: string;
}

export interface Retailer {
  id: string;
  name: string;
  location: string;
  rating: number;
  distance?: number;
  is_open: boolean;
  image?: string;
  delivery_time?: string;
  minimum_order?: number;
}

interface CartContextType {
  items: CartItem[];
  selectedRetailer: Retailer | null;
  total: number;
  itemCount: number;
  addItem: (item: Omit<CartItem, 'quantity'> & { quantity?: number }) => void;
  removeItem: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  selectRetailer: (retailer: Retailer | null) => void;
  getItemQuantity: (productId: string) => number;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

const CART_STORAGE_KEY = 'bigcompany_cart';
const RETAILER_STORAGE_KEY = 'bigcompany_selected_retailer';

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, user } = useAuth();
  const [items, setItems] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [selectedRetailer, setSelectedRetailer] = useState<Retailer | null>(() => {
    try {
      const saved = localStorage.getItem(RETAILER_STORAGE_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const lastLocalMutationAtRef = useRef<number>(0);

  const refreshCartFromServer = useCallback(async () => {
    if (!isAuthenticated || user?.role !== 'consumer') return;
    const reqStartedAt = Date.now();
    try {
      const res = await consumerApi.getSyncedCart();
      if (lastLocalMutationAtRef.current >= reqStartedAt - 1500) {
        return;
      }
      if (res.data?.success && Array.isArray(res.data.items)) {
        setItems(
          res.data.items.map((item: any) => ({
            id: String(item.productId || item.id),
            productId: String(item.productId || item.id),
            name: item.name,
            price: Number(item.price) || 0,
            quantity: Number(item.quantity) || 1,
            image: item.image,
          }))
        );
      }
    } catch {
      // Non-fatal fallback to localStorage if backend cart is unavailable
    }
  }, [isAuthenticated, user?.role]);

  // Load synced cart on login/mount, when tab regains focus, and poll every 3s while visible
  useEffect(() => {
    refreshCartFromServer();
    const handleFocus = () => refreshCartFromServer();
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        refreshCartFromServer();
      }
    };
    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleVisibility);

    const intervalId =
      isAuthenticated && user?.role === 'consumer'
        ? window.setInterval(() => {
            if (document.visibilityState === 'visible') {
              refreshCartFromServer();
            }
          }, 3000)
        : undefined;

    return () => {
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleVisibility);
      if (intervalId !== undefined) {
        window.clearInterval(intervalId);
      }
    };
  }, [refreshCartFromServer, isAuthenticated, user?.role]);

  // Clear local UI cache on logout (never delete server cart on logout)
  useEffect(() => {
    if (!isAuthenticated) {
      setItems([]);
      localStorage.removeItem(CART_STORAGE_KEY);
    }
  }, [isAuthenticated]);

  // Persist cart to localStorage
  useEffect(() => {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
  }, [items]);

  // Persist selected retailer to localStorage
  useEffect(() => {
    if (selectedRetailer) {
      localStorage.setItem(RETAILER_STORAGE_KEY, JSON.stringify(selectedRetailer));
    } else {
      localStorage.removeItem(RETAILER_STORAGE_KEY);
    }
  }, [selectedRetailer]);

  const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);

  const syncItemToServer = useCallback(
    (productId: string, quantity: number) => {
      lastLocalMutationAtRef.current = Date.now();
      if (!isAuthenticated || user?.role !== 'consumer') return;
      consumerApi
        .upsertSyncedCartItem({
          productId: Number(productId) || productId,
          retailerId: selectedRetailer?.id ? Number(selectedRetailer.id) : undefined,
          quantity,
        })
        .catch(() => {});
    },
    [isAuthenticated, user?.role, selectedRetailer?.id]
  );

  const addItem = useCallback(
    (item: Omit<CartItem, 'quantity'> & { quantity?: number }) => {
      const addQty = item.quantity || 1;
      setItems((prev) => {
        const existingIndex = prev.findIndex((i) => i.productId === item.productId);
        let nextQty = addQty;
        let nextItems: CartItem[];
        if (existingIndex >= 0) {
          nextItems = [...prev];
          nextQty = nextItems[existingIndex].quantity + addQty;
          nextItems[existingIndex] = { ...nextItems[existingIndex], quantity: nextQty };
        } else {
          nextItems = [...prev, { ...item, quantity: addQty }];
        }
        syncItemToServer(item.productId, nextQty);
        return nextItems;
      });
    },
    [syncItemToServer]
  );

  const removeItem = useCallback(
    (productId: string) => {
      setItems((prev) => prev.filter((item) => item.productId !== productId));
      syncItemToServer(productId, 0);
    },
    [syncItemToServer]
  );

  const updateQuantity = useCallback(
    (productId: string, quantity: number) => {
      if (quantity <= 0) {
        setItems((prev) => prev.filter((item) => item.productId !== productId));
        syncItemToServer(productId, 0);
      } else {
        setItems((prev) =>
          prev.map((item) =>
            item.productId === productId ? { ...item, quantity } : item
          )
        );
        syncItemToServer(productId, quantity);
      }
    },
    [syncItemToServer]
  );

  const clearCart = useCallback(() => {
    lastLocalMutationAtRef.current = Date.now();
    setItems([]);
    if (isAuthenticated && user?.role === 'consumer') {
      consumerApi.clearSyncedCart().catch(() => {});
    }
  }, [isAuthenticated, user?.role]);

  const selectRetailer = useCallback(
    (retailer: Retailer | null) => {
      setSelectedRetailer(retailer);
      if (retailer && selectedRetailer && retailer.id !== selectedRetailer.id) {
        setItems([]);
        if (isAuthenticated && user?.role === 'consumer') {
          consumerApi.clearSyncedCart().catch(() => {});
        }
      }
    },
    [selectedRetailer, isAuthenticated, user?.role]
  );

  const getItemQuantity = useCallback(
    (productId: string) => {
      const item = items.find((i) => i.productId === productId);
      return item?.quantity || 0;
    },
    [items]
  );

  return (
    <CartContext.Provider
      value={{
        items,
        selectedRetailer,
        total,
        itemCount,
        addItem,
        removeItem,
        updateQuantity,
        clearCart,
        selectRetailer,
        getItemQuantity,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};
