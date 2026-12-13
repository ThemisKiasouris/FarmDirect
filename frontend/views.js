import { CATEGORIES, ROLE_ICONS } from "./config.js";
import { escapeHtml, formatCurrency } from "./utils.js";
import {
  state,
  getUser,
  getProduct,
  orderTotal,
  activeProducers,
  isFavorite,
  averageRating,
} from "./store.js";
import {
  emptyMessage,
  statCard,
  filterChips,
  productCard,
  producerCard,
  orderCard,
  authBrandPanel,
} from "./components.js";

export const Views = {};

Views.login = () => {
  const role = state.lr || "member";
  const roles = {
    member: ["Member", "Find fresh local produce"],
    producer: ["Producer", "Sell your products directly"],
    transporter: ["Transporter", "Deliver ready orders"],
    admin: ["Administrator", "Manage users"],
  };
  const [title, subtitle, demoEmail] = roles[role];

return `
    <div class="auth">
      ${authBrandPanel()}
      <div class="fm">
        <h1>Sign in</h1>
        <p class="mu">Enter your credentials to access your FarmDirect account.</p>
        <label for="em">Email</label>
        <input id="em" class="in" type="email" placeholder="you@example.com">
        <label for="pw">Password</label>
        <input id="pw" class="in" type="password" placeholder="Enter your password">
        <p id="err" class="er"></p>
        <button class="btn full" data-a="login">Log in</button>
        <p><button class="btn out full" data-a="go" data-v="register">Create an account</button></p>
        <p class="mu">🔒 Passwords are stored hashed, never in plain text.</p>
      </div>
    </div>
  `;
};

Views.register = () => {
  const role = state.rr || "member";
  const extraFields = {
    member: `
      <label for="ad">Delivery address</label>
      <input id="ad" class="in">
    `,
    producer: `
      <label for="fn">Farm name</label>
      <input id="fn" class="in">
      <label for="lo">Location</label>
      <input id="lo" class="in" placeholder="e.g. Marathon">
    `,
    transporter: `
      <label for="vh">Vehicle</label>
      <select id="vh" class="in">
        <option>Van</option>
        <option>Car</option>
        <option>Motorbike</option>
      </select>
      <label for="pl">Licence plate</label>
      <input id="pl" class="in">
    `,
  }[role];

  const roleTiles = [
    ["member", "🛒", "Member"],
    ["producer", "🚜", "Producer"],
    ["transporter", "🚚", "Transporter"],
  ];

  return `
    <div class="auth">
      ${authBrandPanel()}
      <div class="fm">
        <h1>Create your account</h1>
        <p class="mu">Choose how you will use FarmDirect.</p>
        <div class="tiles">
          ${roleTiles
            .map(
              ([key, icon, label]) =>
                `<button class="tile ${key == role ? "on" : ""}" data-a="rr" data-v="${key}"><span>${icon}</span>${label}</button>`
            )
            .join("")}
        </div>
        <label for="nm">Full name</label>
        <input id="nm" class="in">
        <label for="em">Email</label>
        <input id="em" class="in" type="email">
        <label for="pw">Password (min. 8 characters)</label>
        <input id="pw" class="in" type="password">
        <label for="pc">Confirm password</label>
        <input id="pc" class="in" type="password">
        ${extraFields}
        <p id="err" class="er"></p>
        <button class="btn full" data-a="reg">Create account</button>
        <p class="mu">Already registered? <button class="lnk" data-a="go" data-v="login">Log in</button></p>
      </div>
    </div>
  `;
};

Views.browse = () => {
  const query = (state.q || "").toLowerCase();
  const category = state.cat || "All";

  const filteredProducts = state.prods.filter(
    (prod) =>
      (category == "All" || prod.cat == category) &&
      (prod.n + getUser(prod.pid).name).toLowerCase().includes(query) &&
      !getUser(prod.pid).blocked
  );

  const filteredProducers = activeProducers().filter((producer) =>
    (producer.name + producer.tag).toLowerCase().includes(query)
  );

  return `
    <h1>Fresh from local producers</h1>
    <p class="mu">Search farmers and products near you.</p>
    <input id="q" class="in" data-i="q" placeholder="Search products or farmers…" aria-label="Search" value="${escapeHtml(state.q || "")}">
    ${filterChips(CATEGORIES, category, "cat")}
    <h2>Fresh products</h2>
    <div class="g">${filteredProducts.map(productCard).join("") || emptyMessage("No products found.")}</div>
    <h2>Producers near you</h2>
    <div class="g2">${filteredProducers.map(producerCard).join("") || emptyMessage("No producers found.")}</div>
  `;
};

Views.map = () => {
  const producers = activeProducers();
  const selected = getUser(state.sel) || producers[0];
  state.sel = selected.id;

  return `
    <h1>Producers near you</h1>
    <p class="mu">Select a pin to see the producer.</p>
    <div class="mapw">
      <div class="map" role="group" aria-label="Map of producers">
        ${producers
          .map(
            (u) =>
              `<button class="pin ${u.id == selected.id ? "on" : ""}" style="left:${u.x * 100}%;top:${u.y * 100}%" data-a="sel" data-v="${u.id}">${u.e} ${escapeHtml(u.name)}</button>`
          )
          .join("")}
        <i class="me2"></i>
      </div>
      ${producerCard(selected)}
    </div>
    <h2>All producers</h2>
    <div class="g2">${producers.map(producerCard).join("")}</div>
  `;
};

Views.profile = () => {
  const producer = getUser(state.pid);
  if (!producer) return Views.browse();

  const products = state.prods.filter((p) => p.pid == producer.id);
  const reviews = state.revs.filter((r) => r.pid == producer.id);
  const currentUser = getUser(state.me);
  const canReview = state.orders.some(
    (o) => o.mid == currentUser.id && o.pid == producer.id
  );

  const reviewForm = canReview
    ? `
      <div class="card" style="margin-top:14px">
        <b>Write a review</b>
        <p class="mu">You ordered from this producer, so you can leave a review.</p>
        <label for="rt">Rating</label>
        <select id="rt" class="in">
          ${[5, 4, 3, 2, 1].map((n) => `<option value="${n}">${"⭐".repeat(n)}</option>`).join("")}
        </select>
        <label for="rv">Your review</label>
        <textarea id="rv" class="in" rows="3"></textarea>
        <p><button class="btn" data-a="rev">Submit review</button></p>
      </div>
    `
    : emptyMessage("Order from this producer to leave a review.");

  return `
    <h1>${producer.e} ${escapeHtml(producer.name)}</h1>
    <p class="mu">📍 ${escapeHtml(producer.loc)} · ${producer.d} km · ⭐ ${averageRating(producer.id)} (${reviews.length} reviews)</p>
    <p>
      <button class="btn ${isFavorite(producer) ? "soft" : "out"} sm" data-a="fav" data-v="${producer.id}">
        ${isFavorite(producer) ? "❤️ In favorites" : "🤍 Add to favorites"}
      </button>
      <button class="btn out sm" data-a="go" data-v="map">📍 Show on map</button>
    </p>
    <h2>Products</h2>
    <div class="g">${products.map(productCard).join("")}</div>
    <h2>Reviews (${reviews.length})</h2>
    <div class="g2">
      ${reviews
        .map(
          (r) =>
            `<div class="card"><b>${escapeHtml(getUser(r.mid)?.name)}</b> ${"⭐".repeat(r.r)}<p>${escapeHtml(r.t)}</p></div>`
        )
        .join("")}
    </div>
    ${reviewForm}
  `;
};

Views.cart = () => {
  const itemIds = Object.keys(state.cart);
  if (!itemIds.length) {
    return `
      <h1>Your cart</h1>
      ${emptyMessage("Your cart is empty.")}
      <button class="btn" data-a="go" data-v="browse">Browse products</button>
    `;
  }

  const byProducer = {};
  itemIds.forEach((id) => {
    const prod = getProduct(id);
    (byProducer[prod.pid] = byProducer[prod.pid] || []).push(prod);
  });

  const subtotal = itemIds.reduce(
    (sum, id) => sum + getProduct(id).p * state.cart[id],
    0
  );
  const deliveryFee = 3.5 * Object.keys(byProducer).length;

  return `
    <h1>Your cart</h1>
    <p class="mu">Payment is made in cash on delivery.</p>
    <div class="cl">
      <div>
        ${Object.entries(byProducer)
          .map(
            ([pid, prods]) => `
              <div class="card" style="margin-bottom:12px">
                <b>🌱 ${escapeHtml(getUser(pid).name)}</b>
                ${prods
                  .map(
                    (p) => `
                      <div class="ln">
                        <span class="av">${p.e}</span>
                        <div class="gr">
                          <b>${escapeHtml(p.n)}</b><br>
                          <small>${formatCurrency(p.p)} / ${escapeHtml(p.u)}</small>
                        </div>
                        <span class="qt">
                          <button data-a="q" data-v="${p.id},-1" aria-label="Less">−</button>
                          ${state.cart[p.id]}
                          <button data-a="q" data-v="${p.id},1" aria-label="More">+</button>
                        </span>
                        <b>${formatCurrency(p.p * state.cart[p.id])}</b>
                      </div>
                    `
                  )
                  .join("")}
              </div>
            `
          )
          .join("")}
      </div>
      <div class="card">
        <h2 style="margin:0 0 8px">Order summary</h2>
        <div class="row0"><span>Subtotal</span>${formatCurrency(subtotal)}</div>
        <div class="row0"><span>Delivery</span>${formatCurrency(deliveryFee)}</div>
        <div class="row0"><b>Total</b><b class="pr">${formatCurrency(subtotal + deliveryFee)}</b></div>
        <p class="chip pending" style="display:block;border-radius:10px">💶 Cash on delivery: pay the transporter on arrival.</p>
        <label for="ad">Delivery address</label>
        <input id="ad" class="in" value="${escapeHtml(getUser(state.me).addr || "Ermou 25, Athens")}">
        <button class="btn full" style="margin-top:12px" data-a="order">Place order · ${formatCurrency(subtotal + deliveryFee)}</button>
      </div>
    </div>
  `;
};

Views.orders = () => {
  const filter = state.of || "All";
  const myOrders = state.orders.filter(
    (o) =>
      o.mid == state.me &&
      (filter == "All" || (filter == "Delivered") == (o.st == "delivered"))
  );

  return `
    <h1>My orders</h1>
    ${filterChips(["All", "Active", "Delivered"], filter, "of")}
    <div class="g2">
      ${myOrders
        .map((o) => {
          let actions = "";
          if (o.st == "delivered") {
            const alreadyReviewed = state.revs.some(
              (r) => r.pid == o.pid && r.mid == state.me
            );
            const reviewBtn = alreadyReviewed
              ? ""
              : `<button class="btn soft sm" data-a="prof" data-v="${o.pid}">Leave a review</button> `;
            actions = `${reviewBtn}<button class="btn out sm" data-a="re" data-v="${o.id}">Reorder</button>`;
          }
          return orderCard(o, "Producer: " + escapeHtml(getUser(o.pid).name), actions);
        })
        .join("") || emptyMessage("No orders yet.")}
    </div>
  `;
};

Views.favorites = () => `
  <h1>Favorite producers</h1>
  <div class="g2">
    ${activeProducers().filter(isFavorite).map(producerCard).join("") ||
      emptyMessage("No favorites yet. Tap the heart on a producer.")}
  </div>
`;

Views.pending = () => {
  const myOrders = state.orders.filter((o) => o.pid == state.me);
  const pendingOrders = myOrders.filter((o) => o.st == "pending");
  const countByStatus = (st) => myOrders.filter((o) => o.st == st).length;
  const deliveredRevenue = myOrders
    .filter((o) => o.st == "delivered")
    .reduce((sum, o) => sum + orderTotal(o), 0);

  return `
    <h1>Pending orders</h1>
    <p class="mu">Mark an order as ready once it is packed for the transporter.</p>
    <div class="stats">
      ${statCard("📥", "Pending", countByStatus("pending"))}
      ${statCard("✅", "Ready for pickup", countByStatus("ready"))}
      ${statCard("🚚", "In transit", countByStatus("picked"))}
      ${statCard("💶", "Delivered revenue", formatCurrency(deliveredRevenue))}
    </div>
    <h2>Pending orders (${pendingOrders.length})</h2>
    <div class="g2">
      ${pendingOrders
        .map((o) =>
          orderCard(
            o,
            `Customer: ${escapeHtml(getUser(o.mid).name)}<br>Deliver to: ${escapeHtml(o.addr)}`,
            `<button class="btn amb sm" data-a="st" data-v="${o.id},ready">Mark as ready</button>`
          )
        )
        .join("") || emptyMessage("No pending orders.")}
    </div>
  `;
};

Views.products = () => {
  const myProducts = state.prods.filter((p) => p.pid == state.me);
  const editing = state.prods.find((p) => p.id == state.edit) || {};
  const categoryOptions = CATEGORIES.slice(1).concat("Other");

  return `
    <h1>My products</h1>
    <p class="mu">Add, edit and remove the products members can order.</p>
    <div class="pl">
      <div class="card" style="padding:0;overflow:hidden">
        <table>
          <thead>
            <tr>
              <th>Product</th>
              <th>Category</th>
              <th>Price</th>
              <th>Stock</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            ${myProducts
              .map((p) => {
                const stockClass = p.s == 0 ? "blocked" : p.s < 10 ? "pending" : "";
                const stockLabel =
                  p.s == 0 ? "Out of stock" : p.s < 10 ? "Low stock" : "In stock";
                return `
                  <tr>
                    <td data-l="Product">${p.e} ${escapeHtml(p.n)}</td>
                    <td data-l="Category">${escapeHtml(p.cat)}</td>
                    <td data-l="Price">${formatCurrency(p.p)} / ${escapeHtml(p.u)}</td>
                    <td data-l="Stock"><span class="chip ${stockClass}">${stockLabel} (${p.s})</span></td>
                    <td>
                      <button class="btn soft sm" data-a="edit" data-v="${p.id}">Edit</button>
                      <button class="btn rs sm" data-a="del" data-v="${p.id}">Delete</button>
                    </td>
                  </tr>
                `;
              })
              .join("")}
          </tbody>
        </table>
      </div>
      <div class="card">
        <b>${editing.id ? "Edit" : "Add"} product</b>
        <label for="pn">Name</label>
        <input id="pn" class="in" value="${escapeHtml(editing.n || "")}">
        <label for="pc">Category</label>
        <select id="pc" class="in">
          ${categoryOptions
            .map((cat) => `<option ${cat == editing.cat ? "selected" : ""}>${cat}</option>`)
            .join("")}
        </select>
        <label for="pp">Price (€)</label>
        <input id="pp" class="in" type="number" step=".1" min="0" value="${editing.p ?? ""}">
        <label for="pu">Unit</label>
        <input id="pu" class="in" value="${escapeHtml(editing.u || "kg")}">
        <label for="ps">Stock</label>
        <input id="ps" class="in" type="number" min="0" value="${editing.s ?? ""}">
        <p>
          <button class="btn" data-a="save">Save product</button>
          ${editing.id ? `<button class="btn out" data-a="cancel">Cancel</button>` : ""}
        </p>
      </div>
    </div>
  `;
};

Views.history = () => `
  <h1>Order history</h1>
  <p class="mu">Orders you have already prepared.</p>
  <div class="g2">
    ${state.orders
      .filter((o) => o.pid == state.me && o.st != "pending")
      .map((o) => orderCard(o, "Customer: " + escapeHtml(getUser(o.mid).name), ""))
      .join("") || emptyMessage("No history yet.")}
  </div>
`;

Views.deliveries = () => {
  const readyOrders = state.orders.filter((o) => o.st == "ready");
  const myTransit = state.orders.filter(
    (o) => o.st == "picked" && o.tid == state.me
  );
  const deliveredCount = state.orders.filter(
    (o) => o.st == "delivered" && o.tid == state.me
  ).length;

  const routeMeta = (o) =>
    `📍 Pickup: ${escapeHtml(getUser(o.pid).name)}, ${escapeHtml(getUser(o.pid).loc)}<br>` +
    `🏠 Drop-off: ${escapeHtml(o.addr)} · ${escapeHtml(getUser(o.mid).name)}`;

  const statusButton = (o, nextStatus, label, btnClass) =>
    `<button class="btn ${btnClass} sm" data-a="st" data-v="${o.id},${nextStatus}">${label}</button>`;

  return `
    <h1>Deliveries</h1>
    <p class="mu">Orders ready for pickup and your active deliveries.</p>
    <div class="stats">
      ${statCard("📦", "Ready for pickup", readyOrders.length)}
      ${statCard("🚚", "In transit", myTransit.length)}
      ${statCard("✅", "Delivered", deliveredCount)}
    </div>
    <h2>Ready for pickup (${readyOrders.length})</h2>
    <div class="g2">
      ${readyOrders
        .map((o) => orderCard(o, routeMeta(o), statusButton(o, "picked", "Mark as picked up", "")))
        .join("") || emptyMessage("Nothing to collect.")}
    </div>
    <h2>In transit (${myTransit.length})</h2>
    <div class="g2">
      ${myTransit
        .map((o) => orderCard(o, routeMeta(o), statusButton(o, "delivered", "Mark as delivered", "amb")))
        .join("") || emptyMessage("No active deliveries.")}
    </div>
  `;
};

Views.users = () => {
  const query = (state.uq || "").toLowerCase();
  const filter = state.uf || "All";
  const countByRole = (role) => state.users.filter((u) => u.role == role).length;

  const filteredUsers = state.users.filter((u) => {
    const matchesFilter =
      filter == "All" ||
      (filter == "Blocked"
        ? u.blocked
        : u.role == filter.toLowerCase().slice(0, -1));
    const matchesQuery = (u.name + u.email).toLowerCase().includes(query);
    return matchesFilter && matchesQuery;
  });

  return `
    <h1>User management</h1>
    <p class="mu">View every account and block or unblock users when necessary.</p>
    <div class="stats">
      ${statCard("👥", "Total users", state.users.length)}
      ${statCard("🛒", "Members", countByRole("member"))}
      ${statCard("🚜", "Producers", countByRole("producer"))}
      ${statCard("🚫", "Blocked", state.users.filter((u) => u.blocked).length)}
    </div>
    <input id="uq" class="in" data-i="uq" placeholder="Search by name or email…" aria-label="Search users" value="${escapeHtml(state.uq || "")}">
    ${filterChips(["All", "Members", "Producers", "Transporters", "Blocked"], filter, "uf")}
    <div class="card" style="padding:0;overflow:hidden">
      <table>
        <thead>
          <tr>
            <th>User</th>
            <th>Role</th>
            <th>Orders</th>
            <th>Status</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          ${filteredUsers
            .map((u) => {
              const userOrderCount = state.orders.filter(
                (o) => o.mid == u.id || o.pid == u.id || o.tid == u.id
              ).length;
              const blockBtn =
                u.role == "admin"
                  ? ""
                  : `<button class="btn ${u.blocked ? "soft" : "rs"} sm" data-a="blk" data-v="${u.id}">${u.blocked ? "Unblock" : "Block"}</button>`;

              return `
                <tr>
                  <td data-l="User">${ROLE_ICONS[u.role]} ${escapeHtml(u.name)}<br><small>${escapeHtml(u.email)}</small></td>
                  <td data-l="Role"><span class="chip">${u.role}</span></td>
                  <td data-l="Orders">${userOrderCount}</td>
                  <td data-l="Status"><span class="chip ${u.blocked ? "blocked" : ""}">${u.blocked ? "Blocked" : "Active"}</span></td>
                  <td>${blockBtn}</td>
                </tr>
              `;
            })
            .join("")}
        </tbody>
      </table>
    </div>
  `;
};