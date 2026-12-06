'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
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

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem('voltedge_cart');
      if (saved) setItems(JSON.parse(saved));
    } catch (err) {
      console.error('Failed to read cart from localStorage:', err);
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (hydrated) {
      localStorage.setItem('voltedge_cart', JSON.stringify(items));
    }
  }, [items, hydrated]);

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

  const totalCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  return (
    <CartContext.Provider
      value={{
        items,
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

function ChatOrCartCheck<T>(ctx: React.Context<T | undefined>) {
  return ctx;
}