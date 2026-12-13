import { ROLE_HOMES, ROLE_NAV } from "./config.js";
import { $, escapeHtml } from "./utils.js";
import { state, initStore, getUser, cartCount } from "./store.js";
import { Views } from "./views.js";
import { createActions } from "./handlers.js";

function render() {
  let route = location.hash.slice(1);
  const currentUser = getUser(state.me);
  const focusedId = document.activeElement?.id;

  if (!currentUser || currentUser.blocked) {
    state.me = 0;
    route = route == "register" ? route : "login";
    $("#app").innerHTML = Views[route]();
  } else {
    const allowedRoutes = ROLE_NAV[currentUser.role].map((item) => item[0]);
    const isAllowed =
      allowedRoutes.includes(route) ||
      (route == "profile" && currentUser.role == "member");

    if (!isAllowed) {
      route = ROLE_HOMES[currentUser.role];
    }

    const isStaff = currentUser.role != "member";
    const navButtons = ROLE_NAV[currentUser.role]
      .map(([key, icon, label]) => {
        const isActive =
          route == key || (route == "profile" && key == "browse");
        const badge =
          key == "cart" && cartCount() ? ` (${cartCount()})` : "";
        return `<button class="${isActive ? "on" : ""}" data-a="go" data-v="${key}"><span>${icon}</span>${label}${badge}</button>`;
      })
      .join("");

    $("#app").innerHTML = `
      <div id="shell" class="mem">
        <header>
          <span class="logo">🌾 FarmDirect</span>
          <button class="btn out sm hl" data-a="out">Log out</button>
        </header>
        <nav aria-label="Main">
          ${navButtons}
          <button class="me" data-a="out">👤 ${escapeHtml(currentUser.name)} · Log out</button>
        </nav>
        <main>${Views[route]()}</main>
      </div>
    `;
  }

  // Restore focus and cursor position on live search inputs
  const activeEl = focusedId && $("#" + focusedId);
  if (activeEl && activeEl.dataset.i) {
    activeEl.focus();
    activeEl.setSelectionRange(1000, 1000);
  }
}

const Actions = createActions(render);

document.addEventListener("click", (event) => {
  const trigger = event.target.closest("[data-a]");
  if (trigger && Actions[trigger.dataset.a]) {
    Actions[trigger.dataset.a](trigger.dataset.v);
  }
});

document.addEventListener("input", (event) => {
  const inputKey = event.target.dataset.i;
  if (inputKey) {
    state[inputKey] = event.target.value;
    render();
  }
});

window.addEventListener("hashchange", render);

(async () => {
  await initStore();
  render();
})();