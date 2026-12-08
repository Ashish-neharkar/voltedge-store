'use client';

import React, { createContext, useContext, useState, useEffect, useSyncExternalStore } from 'react';
import { ProductHit } from '@/lib/algolia';

export interface CartItem {
  objectID: string;
  name: string;
  brand: string;
  price: number;
  image: string;
  quantity: number;
  free_shipping?: boolean;
}

interface CartContextType {
  items: CartItem[];
  totalCount: number;
  subtotal: number;
  addToCart: (product: ProductHit | Omit<CartItem, 'quantity'>, quantity?: number) => void;
  updateQuantity: (objectID: string, quantity: number) => void;
  removeFromCart: (objectID: string) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

const emptySubscribe = () => () => {};

export function CartProvider({ children }: { children: React.ReactNode }) {
  // Returns false on the server and during initial hydration, then true on client
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const [items, setItems] = useState<CartItem[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const saved = localStorage.getItem('voltedge_cart');
      return saved ? JSON.parse(saved) : [];
    } catch (err) {
      console.error('Failed to read cart from localStorage:', err);
      return [];
    }
  });

  useEffect(() => {
    if (!isClient) return;
    try {
      localStorage.setItem('voltedge_cart', JSON.stringify(items));
    } catch (err) {
      console.error('Failed to save cart to localStorage:', err);
    }
  }, [items, isClient]);

  const addToCart = (
    product: ProductHit | Omit<CartItem, 'quantity'>,
    quantity = 1
  ) => {
    setItems((prev) => {
      const existing = prev.find((item) => item.objectID === product.objectID);
      if (existing) {
        return prev.map((item) =>
          item.objectID === product.objectID
            ? { ...item, quantity: item.quantity + quantity }
            : item
        );
      }
      return [
        ...prev,
        {
          objectID: product.objectID,
          name: product.name,
          brand: product.brand || 'Electronics',
          price: Number(product.price || 0),
          image: product.image || '',
          free_shipping: product.free_shipping,
          quantity,
        },
      ];
    });
  };

  const updateQuantity = (objectID: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(objectID);
      return;
    }
    setItems((prev) =>
      prev.map((item) =>
        item.objectID === objectID ? { ...item, quantity } : item
      )
    );
  };

  const removeFromCart = (objectID: string) => {
    setItems((prev) => prev.filter((item) => item.objectID !== objectID));
  };

  const clearCart = () => setItems([]);

  // Expose empty array until client hydration finishes so SSR and first client render match
  const visibleItems = isClient ? items : [];
  const totalCount = visibleItems.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = visibleItems.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  return (
    <CartContext.Provider
      value={{
        items: visibleItems,
        totalCount,
        subtotal,
        addToCart,
        updateQuantity,
        removeFromCart,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart(): CartContextType {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
}