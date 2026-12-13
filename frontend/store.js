import { hashPassword } from "./utils.js";
export const state = {
  me: 0,
  users: [],
  prods: [],
  orders: [],
  revs: [],
  cart: {},
  lr: "member",
  rr: "member",
};

export const apiRequest = async (url, options = {}) => {
  const response = await fetch(url, {
    headers: { "Content-Type": "application/json" },
    credentials: "same-origin",
    ...options,
    body: options.body ? JSON.stringify(options.body) : undefined,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || "Request failed.");
  }
  return data;
};

export const syncState = async () => {
  const serverData = await apiRequest("/api/state");
  Object.assign(state, serverData);
};

export const initStore = async () => {
  await syncState();
};

export const getUser = (id) => state.users.find((user) => user.id == id);

export const getProduct = (id) =>
  state.prods.find((prod) => prod.id == id) || {
    n: "Removed product",
    p: 0,
    e: "❔",
  };

export const orderTotal = (order) =>
  order.items.reduce((sum, item) => sum + item.p * item.q, 0) + order.fee;

export const cartCount = () =>
  Object.values(state.cart).reduce((sum, qty) => sum + qty, 0);

export const activeProducers = () =>
  state.users.filter((user) => user.role == "producer" && !user.blocked);

export const isFavorite = (producer) =>
  (getUser(state.me)?.fav || []).includes(producer.id);

export const averageRating = (producerId) => {
  const reviews = state.revs.filter((rev) => rev.pid == producerId);
  if (!reviews.length) return "–";
  const avg = reviews.reduce((sum, rev) => sum + rev.r, 0) / reviews.length;
  return avg.toFixed(1);
};

export const isMember = () => getUser(state.me)?.role == "member";