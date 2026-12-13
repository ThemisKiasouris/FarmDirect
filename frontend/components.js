import { STATUS_LABELS } from "./config.js";
import { escapeHtml, formatCurrency } from "./utils.js";
import {
  state,
  getUser,
  getProduct,
  orderTotal,
  isFavorite,
  averageRating,
  isMember,
} from "./store.js";

export const statusChip = (status) =>
  `<span class="chip ${status}">${STATUS_LABELS[status]}</span>`;

export const emptyMessage = (text) => `<p class="mu">${text}</p>`;

export const statCard = (icon, label, value) => `
  <div class="card">
    <span class="av">${icon}</span>
    <div>
      <b class="big">${value}</b><br>
      <small>${label}</small>
    </div>
  </div>
`;

export const filterChips = (options, current, actionKey) => `
  <div class="chips">
    ${options
      .map(
        (opt) =>
          `<button class="chip ${opt == current ? "on" : ""}" data-a="${actionKey}" data-v="${opt}">${opt}</button>`
      )
      .join("")}
  </div>
`;

export const productCard = (prod) => {
  const producer = getUser(prod.pid);
  const actionButton = isMember()
    ? prod.s
      ? `<button class="btn soft sm" data-a="add" data-v="${prod.id}">Add</button>`
      : "<small>Sold out</small>"
    : "";

  return `
    <div class="card pc">
      <button class="th" style="background:${prod.bg}" data-a="prof" data-v="${prod.pid}" aria-label="Open ${escapeHtml(producer.name)}">
        ${prod.e}
      </button>
      <b>${escapeHtml(prod.n)}</b>
      <small>${escapeHtml(producer.name)}</small>
      <div class="row">
        <b class="pr">${formatCurrency(prod.p)} / ${escapeHtml(prod.u)}</b>
        ${actionButton}
      </div>
    </div>
  `;
};

export const producerCard = (producer) => {
  const reviewCount = state.revs.filter((r) => r.pid == producer.id).length;
  const favButton = isMember()
    ? `<button class="hb" data-a="fav" data-v="${producer.id}" aria-label="Toggle favorite">${
        isFavorite(producer) ? "❤️" : "🤍"
      }</button>`
    : "";

  return `
    <div class="card">
      <div class="row0">
        <span class="av">${producer.e}</span>
        <div class="gr">
          <b>${escapeHtml(producer.name)}</b><br>
          <small>
            📍 ${escapeHtml(producer.loc)} · ${producer.d} km<br>
            ⭐ ${averageRating(producer.id)} (${reviewCount} reviews)
          </small>
        </div>
        ${favButton}
      </div>
      <p><span class="chip">${escapeHtml(producer.tag)}</span></p>
      <button class="btn soft sm full" data-a="prof" data-v="${producer.id}">View profile</button>
    </div>
  `;
};

export const orderCard = (order, metaHtml, actionsHtml) => `
  <div class="card">
    <div class="row0">
      <div>
        <b>Order #${order.id}</b><br>
        <small>${order.d}</small>
      </div>
      ${statusChip(order.st)}
    </div>
    <p>${order.items.map((item) => `${item.q} × ${escapeHtml(getProduct(item.id).n)}`).join("<br>")}</p>
    <small>${metaHtml}</small>
    <div class="row0">
      <div>
        <small>Total · pay on delivery</small><br>
        <b class="pr">${formatCurrency(orderTotal(order))}</b>
      </div>
      <div>${actionsHtml}</div>
    </div>
  </div>
`;

export const authBrandPanel = () => `
  <div class="brand">
    <div class="logo">🌾 FarmDirect</div>
    <h1>Fresh from the farm to your door.</h1>
    <p>Buy directly from local producers. Pay on delivery.</p>
  </div>
`;