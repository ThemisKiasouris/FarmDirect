export const $ = (selector) => document.querySelector(selector);

export const escapeHtml = (str) =>
  String(str ?? "").replace(/[&<>"]/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
  }[char]));

export const formatCurrency = (amount) => "€" + amount.toFixed(2);

export const hashPassword = async (password) => {
  try {
    const encoded = new TextEncoder().encode(password);
    const buffer = await crypto.subtle.digest("SHA-256", encoded);
    return [...new Uint8Array(buffer)]
      .map((byte) => byte.toString(16).padStart(2, "0"))
      .join("");
  } catch {
    return "x" + btoa(password);
  }
};

export const showToast = (message) => {
  const toastEl = $("#t");
  toastEl.textContent = message;
  toastEl.className = "show";
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => {
    toastEl.className = "";
  }, 2600);
};

export const showError = (message) => {
  const errEl = $("#err");
  if (errEl) {
    errEl.textContent = message;
  } else {
    showToast(message);
  }
};