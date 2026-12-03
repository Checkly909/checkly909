"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { CheckCircle2, AlertCircle, X } from "lucide-react";
import { roundUsd } from "@/lib/currency/converter";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import type { CartItem, UserProfile } from "@/types/checkly";

const STORAGE_KEY = "checkly_cart_v1";

interface ToastMessage {
  id: string;
  type: "success" | "error" | "info";
  text: string;
}

interface CartContextValue {
  items: CartItem[];
  hydrated: boolean;
  itemCount: number;
  subtotalUsd: number;
  user: UserProfile | null;
  supabaseConfigured: boolean;
  addItem: (item: Omit<CartItem, "id" | "created_at">) => CartItem;
  updateItem: (
    id: string,
    updates: Partial<Pick<CartItem, "quantity" | "form_data">>
  ) => void;
  updateQuantity: (id: string, quantity: number) => void;
  removeItem: (id: string) => void;
  clearCart: () => void;
  notify: (type: ToastMessage["type"], text: string) => void;
}

const CartContext = createContext<CartContextValue | null>(null);

function readLocalCart(): CartItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as CartItem[]) : [];
  } catch {
    return [];
  }
}

function writeLocalCart(items: CartItem[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignore quota errors
  }
}

export function CartProvider({
  children,
  initialUser,
  supabaseConfigured,
}: {
  children: React.ReactNode;
  initialUser: UserProfile | null;
  supabaseConfigured: boolean;
}) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [signedOut, setSignedOut] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const syncedUserRef = useRef<string | null>(null);
  const user = signedOut ? null : initialUser;

  const notify = useCallback((type: ToastMessage["type"], text: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-2), { id, type, text }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  // Hydrate anonymous cart from localStorage asynchronously to avoid SSR hydration mismatch
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setItems(readLocalCart());
      setHydrated(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  // Persist local cart changes and sync to server when authenticated
  const persistCart = useCallback(
    (nextItems: CartItem[]) => {
      writeLocalCart(nextItems);
      if (user && supabaseConfigured) {
        fetch("/api/cart", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            mode: "replace",
            items: nextItems.map((i) => ({
              product_id: i.product_id,
              quantity: i.quantity,
              form_data: i.form_data,
              preview_config: { layout: i.preview_layout },
            })),
          }),
        }).catch(() => {
          // Local storage remains fallback if offline
        });
      }
    },
    [user, supabaseConfigured]
  );

  // Merge anonymous cart into Supabase cart upon sign-in
  useEffect(() => {
    if (!hydrated || !supabaseConfigured || !user) return;
    if (syncedUserRef.current === user.id) return;
    syncedUserRef.current = user.id;

    const localItems = readLocalCart();

    const syncOnAuth = async () => {
      try {
        if (localItems.length > 0) {
          await fetch("/api/cart", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              mode: "merge",
              items: localItems.map((i) => ({
                product_id: i.product_id,
                quantity: i.quantity,
                form_data: i.form_data,
                preview_config: { layout: i.preview_layout },
              })),
            }),
          });
        }

        const res = await fetch("/api/cart");
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data.items) && data.items.length > 0) {
            setItems(data.items);
            writeLocalCart(data.items);
          }
        }
      } catch {
        // Keep local cart intact on transient network failure
      }
    };

    syncOnAuth();
  }, [hydrated, supabaseConfigured, user]);

  // Listen for browser Supabase auth changes
  useEffect(() => {
    if (!supabaseConfigured) return;
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") {
        setSignedOut(true);
        syncedUserRef.current = null;
      } else if (event === "SIGNED_IN") {
        setSignedOut(false);
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [supabaseConfigured]);

  const addItem = useCallback(
    (item: Omit<CartItem, "id" | "created_at">): CartItem => {
      const created: CartItem = {
        ...item,
        id:
          typeof crypto !== "undefined" && crypto.randomUUID
            ? crypto.randomUUID()
            : `cart-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        created_at: new Date().toISOString(),
      };
      setItems((prev) => {
        const next = [...prev, created];
        persistCart(next);
        return next;
      });
      notify("success", `${item.product_name} added to your cart.`);
      return created;
    },
    [persistCart, notify]
  );

  const updateItem = useCallback(
    (
      id: string,
      updates: Partial<Pick<CartItem, "quantity" | "form_data">>
    ) => {
      setItems((prev) => {
        const next = prev.map((item) =>
          item.id === id ? { ...item, ...updates } : item
        );
        persistCart(next);
        return next;
      });
      notify("success", "Cart item updated.");
    },
    [persistCart, notify]
  );

  const updateQuantity = useCallback(
    (id: string, quantity: number) => {
      setItems((prev) => {
        const next = prev.map((item) => {
          if (item.id !== id) return item;
          if (!item.quantity_options.includes(quantity)) return item;
          return { ...item, quantity };
        });
        persistCart(next);
        return next;
      });
    },
    [persistCart]
  );

  const removeItem = useCallback(
    (id: string) => {
      setItems((prev) => {
        const next = prev.filter((item) => item.id !== id);
        persistCart(next);
        return next;
      });
      notify("info", "Item removed from cart.");
    },
    [persistCart, notify]
  );

  const clearCart = useCallback(() => {
    setItems([]);
    writeLocalCart([]);
    if (user && supabaseConfigured) {
      fetch("/api/cart", { method: "DELETE" }).catch(() => {});
    }
  }, [user, supabaseConfigured]);

  const subtotalUsd = useMemo(
    () =>
      roundUsd(
        items.reduce((sum, i) => sum + i.unit_price_usd * i.quantity, 0)
      ),
    [items]
  );

  const itemCount = useMemo(() => items.length, [items]);

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      hydrated,
      itemCount,
      subtotalUsd,
      user,
      supabaseConfigured,
      addItem,
      updateItem,
      updateQuantity,
      removeItem,
      clearCart,
      notify,
    }),
    [
      items,
      hydrated,
      itemCount,
      subtotalUsd,
      user,
      supabaseConfigured,
      addItem,
      updateItem,
      updateQuantity,
      removeItem,
      clearCart,
      notify,
    ]
  );

  return (
    <CartContext.Provider value={value}>
      {children}
      {/* Clean floating feedback toasts */}
      {toasts.length > 0 && (
        <div
          aria-live="polite"
          className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)]"
        >
          {toasts.map((t) => (
            <div
              key={t.id}
              className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm shadow-sm bg-white ${
                t.type === "success"
                  ? "border-[#DCEFE8] text-[#171717]"
                  : t.type === "error"
                  ? "border-red-200 text-red-900"
                  : "border-[#EEEEEE] text-[#171717]"
              }`}
            >
              {t.type === "error" ? (
                <AlertCircle className="h-4 w-4 mt-0.5 shrink-0 text-red-600" />
              ) : (
                <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0 text-emerald-700" />
              )}
              <span className="flex-1 leading-snug">{t.text}</span>
              <button
                type="button"
                aria-label="Dismiss message"
                onClick={() =>
                  setToasts((prev) => prev.filter((item) => item.id !== t.id))
                }
                className="text-[#737373] hover:text-[#171717]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart must be used within CartProvider");
  }
  return ctx;
}
