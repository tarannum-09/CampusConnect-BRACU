// This file keeps the Khabar Dabar cart and order IDs on the student's browser.
import { useEffect, useState } from "react";

// Cart lives in localStorage so a refresh doesn't empty it.
const KEY = "kd-cart";
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } };

export function useCart() {
  const [lines, setLines] = useState(load);
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(lines)); } catch { /* storage unavailable */ } }, [lines]);

  const change = (id, delta) =>
    setLines((ls) => ls.map((l) => (l.id === id ? { ...l, qty: l.qty + delta } : l)).filter((l) => l.qty > 0));

  return {
    lines,
    count: lines.reduce((n, l) => n + l.qty, 0),
    total: lines.reduce((t, l) => t + l.price * l.qty, 0),
    qtyOf: (id) => lines.find((l) => l.id === id)?.qty ?? 0,
    add: (f) => setLines((ls) => ls.some((l) => l.id === f.id) ? ls.map((l) => (l.id === f.id ? { ...l, qty: l.qty + 1 } : l))
      : [...ls, { id: f.id, name: f.name, price: f.price, image: f.image, category: f.category, qty: 1 }]),
    addMany: (foods) => setLines((ls) => foods.reduce((current, food) => {
      const line = {
        id: food.id,
        name: food.name,
        price: food.price,
        image: food.image,
        category: food.category,
        qty: food.qty ?? 1,
      };
      return current.some((item) => item.id === line.id)
        ? current.map((item) => item.id === line.id ? { ...item, ...line, qty: item.qty + line.qty } : item)
        : [...current, line];
    }, ls)),
    inc: (id) => change(id, 1),
    dec: (id) => change(id, -1),
    remove: (id) => setLines((ls) => ls.filter((l) => l.id !== id)),
    clear: () => setLines([]),
  };
}

// Orders this device has placed (so students can see their status again).
const OKEY = "kd-orders";
export const myOrderIds = () => {
  try {
    const ids = JSON.parse(localStorage.getItem(OKEY) || "[]");
    return Array.isArray(ids) ? ids : [];
  } catch { return []; }
};
export const rememberOrder = (id) => {
  try {
    const previousIds = myOrderIds();
    localStorage.setItem(OKEY, JSON.stringify([id, ...previousIds.filter((savedId) => savedId !== id)]));
  } catch { /* ignore */ }
};
