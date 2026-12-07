"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { t, type messages } from "@/lib/i18n";
import type { Lang } from "@/lib/menu";
import { findExtra, findItem, type Localized, type MenuItem } from "@/lib/menu";
import { sumBase, toBase } from "@/lib/money";

const LangContext = createContext<Lang>("ru");

export function useLang(): Lang {
  return useContext(LangContext);
}

export function useT() {
  const lang = useContext(LangContext);
  return useCallback(
    (key: keyof (typeof messages)["ru"] | string, params?: Record<string, string | number>) =>
      t(lang, key, params),
    [lang],
  );
}

export interface CartLine {
  key: string;
  itemId: string;
  qty: number;
  extras: string[];
}

export interface DetailedLine extends CartLine {
  item: MenuItem;
  unitPrice: string;
  lineTotal: string;
  extrasDetailed: { id: string; name: Localized; price: string }[];
}

interface CartValue {
  lines: CartLine[];
  detailed: DetailedLine[];
  count: number;
  subtotal: string;
  hydrated: boolean;
  open: boolean;
  add: (itemId: string, extras?: string[], qty?: number) => void;
  setQty: (key: string, qty: number) => void;
  remove: (key: string) => void;
  clear: () => void;
  openCart: () => void;
  closeCart: () => void;
}

const CartContext = createContext<CartValue | null>(null);
const STORAGE_KEY = "foodcourty.cart.v1";

function lineKey(itemId: string, extras: string[]): string {
  return `${itemId}:${[...extras].sort().join(",")}`;
}

export function Providers({
  lang,
  children,
}: {
  lang: Lang;
  children: ReactNode;
}) {
  return (
    <LangContext.Provider value={lang}>
      <CartProvider>{children}</CartProvider>
    </LangContext.Provider>
  );
}

function CartProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as CartLine[];
        if (Array.isArray(parsed)) {
          setLines(
            parsed.filter(
              (line) =>
                line &&
                typeof line.itemId === "string" &&
                typeof line.qty === "number" &&
                Array.isArray(line.extras),
            ),
          );
        }
      }
    } catch {
      // Ignore broken local storage.
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
  }, [lines, hydrated]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  const add = useCallback(
    (itemId: string, extras: string[] = [], qty = 1) => {
      const key = lineKey(itemId, extras);
      setLines((current) => {
        const existing = current.find((line) => line.key === key);
        if (existing) {
          return current.map((line) =>
            line.key === key
              ? { ...line, qty: Math.min(20, line.qty + qty) }
              : line,
          );
        }
        return [...current, { key, itemId, qty, extras: [...extras].sort() }];
      });
    },
    [],
  );

  const setQty = useCallback((key: string, qty: number) => {
    setLines((current) =>
      qty <= 0
        ? current.filter((line) => line.key !== key)
        : current.map((line) =>
            line.key === key ? { ...line, qty: Math.min(20, qty) } : line,
          ),
    );
  }, []);

  const remove = useCallback((key: string) => {
    setLines((current) => current.filter((line) => line.key !== key));
  }, []);

  const clear = useCallback(() => setLines([]), []);

  const detailed = useMemo<DetailedLine[]>(() => {
    return lines.flatMap((line) => {
      const item = findItem(line.itemId);
      if (!item) return [];
      const extrasDetailed = line.extras.flatMap((id) => {
        const extra = findExtra(item, id);
        return extra
          ? [{ id: extra.id, name: extra.name, price: toBase(extra.price) }]
          : [];
      });
      const unitPrice = sumBase([
        toBase(item.price),
        ...extrasDetailed.map((extra) => extra.price),
      ]);
      return [
        {
          ...line,
          item,
          unitPrice,
          lineTotal: (BigInt(unitPrice) * BigInt(line.qty)).toString(),
          extrasDetailed,
        },
      ];
    });
  }, [lines]);

  const subtotal = useMemo(
    () => sumBase(detailed.map((line) => line.lineTotal)),
    [detailed],
  );

  const value = useMemo<CartValue>(
    () => ({
      lines,
      detailed,
      count: lines.reduce((total, line) => total + line.qty, 0),
      subtotal,
      hydrated,
      open,
      add,
      setQty,
      remove,
      clear,
      openCart: () => setOpen(true),
      closeCart: () => setOpen(false),
    }),
    [lines, detailed, subtotal, hydrated, open, add, setQty, remove, clear],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartValue {
  const value = useContext(CartContext);
  if (!value) throw new Error("useCart must be used inside Providers");
  return value;
}
