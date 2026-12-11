import { create } from 'zustand';
import type { Product } from '../types';
import { cartApi, type ServerCart } from '../api/cart';

export interface CartLine {
  product: Product;
  quantity: number;
}

interface CartState {
  items: CartLine[];
  error: string | null;
  addItem: (product: Product, quantity?: number) => Promise<void>;
  removeItem: (productId: string) => Promise<void>;
  updateQuantity: (productId: string, quantity: number) => Promise<void>;
  /** Replace the local cart with the server's (signed-in users). */
  load: () => Promise<void>;
  /** After sign-in: push what was added as a guest, then load. */
  mergeIntoServer: () => Promise<void>;
  reset: () => void;
  totalItems: () => number;
  subtotal: () => number;
}

const KEY = 'cart_items';

const readStored = (): CartLine[] => {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '[]');
  } catch {
    return [];
  }
};

const isSignedIn = () => !!localStorage.getItem('access_token');

const fromServer = (cart: ServerCart): CartLine[] =>
  cart.items.flatMap((i) => (i.product ? [{ product: i.product, quantity: i.quantity }] : []));

export const stockOf = (product: Product) => product.inventory?.available_quantity ?? 0;

export const useCartStore = create<CartState>((set, get) => {
  const save = (items: CartLine[]) => {
    localStorage.setItem(KEY, JSON.stringify(items));
    set({ items });
  };

  // Server writes run one after another so a slow response cannot undo a newer one
  let queue: Promise<unknown> = Promise.resolve();
  const sync = (request: () => Promise<ServerCart>) => {
    const next = queue.then(async () => {
      try {
        save(fromServer(await request()));
        set({ error: null });
      } catch (err) {
        set({ error: (err as Error).message });
        await get().load();
        throw err;
      }
    });
    queue = next.catch(() => undefined);
    return next;
  };

  return {
    items: readStored(),
    error: null,

    addItem: async (product, quantity = 1) => {
      if (isSignedIn()) return sync(() => cartApi.addItem(product.id, quantity));
      const items = get().items;
      const current = items.find((i) => i.product.id === product.id)?.quantity ?? 0;
      if (current + quantity > stockOf(product)) {
        const message = `Only ${stockOf(product)} of ${product.name} available`;
        set({ error: message });
        throw new Error(message);
      }
      set({ error: null });
      save(
        current
          ? items.map((i) => (i.product.id === product.id ? { ...i, quantity: current + quantity } : i))
          : [...items, { product, quantity }]
      );
    },

    removeItem: async (productId) => {
      if (isSignedIn()) return sync(() => cartApi.removeItem(productId));
      save(get().items.filter((i) => i.product.id !== productId));
    },

    updateQuantity: async (productId, quantity) => {
      if (quantity <= 0) return get().removeItem(productId);
      if (isSignedIn()) return sync(() => cartApi.updateItem(productId, quantity));
      save(
        get().items.map((i) =>
          i.product.id === productId ? { ...i, quantity: Math.min(quantity, stockOf(i.product)) } : i
        )
      );
    },

    load: async () => {
      if (!isSignedIn()) return;
      try {
        save(fromServer(await cartApi.get()));
      } catch {
        // Keep what is on screen; the next action reports the problem
      }
    },

    mergeIntoServer: async () => {
      const failures: string[] = [];
      for (const line of get().items) {
        try {
          await cartApi.addItem(line.product.id, line.quantity);
        } catch (err) {
          failures.push((err as Error).message);
        }
      }
      await get().load();
      set({ error: failures.length ? failures.join('. ') : null });
    },

    reset: () => {
      localStorage.removeItem(KEY);
      set({ items: [], error: null });
    },

    totalItems: () => get().items.reduce((sum, i) => sum + i.quantity, 0),
    subtotal: () => get().items.reduce((sum, i) => sum + i.product.price * i.quantity, 0),
  };
});
