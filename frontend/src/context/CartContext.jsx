import { createContext, useContext, useEffect, useState } from "react";
import { useAuth } from "./AuthContext";

const CartContext = createContext(null);

const loadCart = (storageKey) => {
  try {
    const items = JSON.parse(localStorage.getItem(storageKey));
    if (!Array.isArray(items)) return [];
    return items.filter((item) =>
      item &&
      typeof item._id === "string" &&
      Number.isFinite(item.price) &&
      item.price >= 0 &&
      Number.isSafeInteger(item.stock) &&
      item.stock > 0 &&
      Number.isSafeInteger(item.quantity) &&
      item.quantity > 0 &&
      item.quantity <= item.stock
    );
  } catch {
    return [];
  }
};

export function CartProvider({ children }) {
  const { user } = useAuth();
  const storageKey = `cart:${user?._id || "guest"}`;
  return (
    <UserCartProvider key={storageKey} storageKey={storageKey}>
      {children}
    </UserCartProvider>
  );
}

function UserCartProvider({ children, storageKey }) {
  const [cart, setCart] = useState(() => loadCart(storageKey));

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(cart));
    } catch {
      // The cart still works when browser storage is unavailable or full.
    }
  }, [cart, storageKey]);

  // Keep the requested quantity within the stock returned by the search API.
  const addToCart = (medicine, quantity = 1) => {
    if (
      !Number.isSafeInteger(quantity) || quantity < 1 ||
      !Number.isSafeInteger(medicine.quantity) || medicine.quantity < 1
    ) return;
    setCart((previousCart) => {
      const existing = previousCart.find((item) => item._id === medicine._id);
      if (existing) {
        const updatedQuantity = Math.min(
          existing.quantity + quantity,
          medicine.quantity
        );
        return previousCart.map((item) =>
          item._id === medicine._id
            ? {
                ...item,
                price: medicine.price,
                stock: medicine.quantity,
                quantity: updatedQuantity,
              }
            : item
        );
      }
      return [
        ...previousCart,
        {
          _id: medicine._id,
          name: medicine.name,
          price: medicine.price,
          stock: medicine.quantity,
          pharmacy: medicine.retailer?.pharmacyName || "",
          quantity: Math.min(quantity, medicine.quantity),
        },
      ];
    });
  };

  const updateQuantity = (id, quantity) => {
    if (!Number.isSafeInteger(quantity)) return;
    setCart((previousCart) =>
      previousCart.map((item) =>
        item._id === id
          ? { ...item, quantity: Math.max(1, Math.min(quantity, item.stock)) }
          : item
      )
    );
  };

  const removeFromCart = (id) =>
    setCart((previousCart) => previousCart.filter((item) => item._id !== id));
  const clearCart = () => setCart([]);

  const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        cart,
        addToCart,
        updateQuantity,
        removeFromCart,
        clearCart,
        total,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export const useCart = () => useContext(CartContext);
