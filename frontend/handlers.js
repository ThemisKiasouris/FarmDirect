import { ROLE_HOMES } from "./config.js";
import { $, showToast, showError } from "./utils.js";
import { state, apiRequest, syncState } from "./store.js";

export const createActions = (render) => {
  const Actions = {
    go: (view) => {
      if (location.hash == "#" + view) {
        render();
      } else {
        location.hash = view;
      }
      scrollTo(0, 0);
    },

    prof: (producerId) => {
      state.pid = +producerId;
      Actions.go("profile");
    },

    sel: (producerId) => {
      state.sel = +producerId;
      render();
    },

    cat: (category) => {
      state.cat = category;
      render();
    },

    of: (orderFilter) => {
      state.of = orderFilter;
      render();
    },

    uf: (userFilter) => {
      state.uf = userFilter;
      render();
    },

    lr: (loginRole) => {
      state.lr = loginRole;
      render();
    },

    rr: (registerRole) => {
      state.rr = registerRole;
      render();
    },

    add: (prodId) => {
      state.cart[prodId] = (state.cart[prodId] || 0) + 1;
      showToast("Added to cart.");
      render();
    },

    q: (payload) => {
      const [prodId, delta] = payload.split(",");
      state.cart[prodId] = (state.cart[prodId] || 0) + +delta;
      if (state.cart[prodId] <= 0) {
        delete state.cart[prodId];
      }
      render();
    },

    re: (orderId) => {
      const pastOrder = state.orders.find((o) => o.id == orderId);
      pastOrder.items.forEach((item) => {
        if (state.prods.some((p) => p.id == item.id)) {
          state.cart[item.id] = (state.cart[item.id] || 0) + item.q;
        }
      });
      Actions.go("cart");
    },

    fav: async (producerId) => {
      try {
        await apiRequest(`/api/favorites/${producerId}`, { method: "POST" });
        await syncState();
        render();
      } catch (err) {
        showToast(err.message);
      }
    },

    order: async () => {
      const addr = $("#ad").value.trim();
      if (!addr) {
        return showToast("Please enter a delivery address.");
      }

      try {
        await apiRequest("/api/orders", {
          method: "POST",
          body: { addr, cart: state.cart },
        });
        state.cart = {};
        await syncState();
        showToast("Order placed. Pay on delivery.");
        Actions.go("orders");
      } catch (err) {
        showToast(err.message);
      }
    },

    rev: async () => {
      const text = $("#rv").value.trim();
      if (!text) {
        return showToast("Please write a short review.");
      }

      try {
        await apiRequest("/api/reviews", {
          method: "POST",
          body: { pid: state.pid, r: +$("#rt").value, t: text },
        });
        await syncState();
        showToast("Thank you for your review.");
        render();
      } catch (err) {
        showToast(err.message);
      }
    },

    st: async (payload) => {
      const [orderId, newStatus] = payload.split(",");
      try {
        await apiRequest(`/api/orders/${orderId}/status`, {
          method: "PATCH",
          body: { st: newStatus },
        });
        await syncState();
        showToast("Order #" + orderId + " updated.");
        render();
      } catch (err) {
        showToast(err.message);
      }
    },

    edit: (prodId) => {
      state.edit = +prodId;
      render();
      scrollTo(0, 0);
    },

    cancel: () => {
      state.edit = 0;
      render();
    },

    del: async (prodId) => {
      try {
        await apiRequest(`/api/products/${prodId}`, { method: "DELETE" });
        await syncState();
        render();
      } catch (err) {
        showToast(err.message);
      }
    },

    save: async () => {
      const val = (id) => $("#" + id).value.trim();
      const name = val("pn");
      const price = parseFloat(val("pp"));

      if (!name || isNaN(price) || price < 0) {
        return showToast("Name and a valid price are required.");
      }

      const payload = {
        n: name,
        cat: val("pc"),
        p: price,
        u: val("pu") || "kg",
        s: +val("ps") || 0,
      };

      try {
        if (state.edit) {
          await apiRequest(`/api/products/${state.edit}`, {
            method: "PUT",
            body: payload,
          });
        } else {
          await apiRequest("/api/products", {
            method: "POST",
            body: payload,
          });
        }
        state.edit = 0;
        await syncState();
        showToast("Product saved.");
        render();
      } catch (err) {
        showToast(err.message);
      }
    },

    blk: async (userId) => {
      try {
        await apiRequest(`/api/users/${userId}/block`, { method: "PATCH" });
        await syncState();
        render();
      } catch (err) {
        showToast(err.message);
      }
    },

    out: async () => {
      await apiRequest("/api/logout", { method: "POST" });
      state.me = 0;
      state.cart = {};
      Actions.go("login");
    },

    login: async () => {
      const email = $("#em").value.trim().toLowerCase();
      const password = $("#pw").value;

      if (!email || !password) {
        return showError("Please enter your email and password.");
      }

      try {
        const res = await apiRequest("/api/login", {
          method: "POST",
          body: { email, password },
        });
        await syncState();
        Actions.go(ROLE_HOMES[res.role]);
      } catch (err) {
        showError(err.message);
      }
    },

    reg: async () => {
      const val = (id) => ($("#" + id)?.value || "").trim();
      const role = state.rr || "member";
      const name = val("nm");
      const email = val("em").toLowerCase();
      const password = val("pw");

      if (!name || !email) {
        return showError("Please enter your name and email.");
      }
      if (password.length < 8) {
        return showError("The password needs at least 8 characters.");
      }
      if (password != val("pc")) {
        return showError("The passwords do not match.");
      }

      try {
        await apiRequest("/api/register", {
          method: "POST",
          body: {
            role,
            name,
            email,
            password,
            addr: val("ad"),
            farm_name: val("fn"),
            loc: val("lo"),
            vehicle: val("vh"),
            plate: val("pl"),
          },
        });
        await syncState();
        state.lr = role;
        showToast("Account created. Please log in.");
        Actions.go("login");
      } catch (err) {
        showError(err.message);
      }
    },
  };

  return Actions;
};