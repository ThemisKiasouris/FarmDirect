export const CATEGORIES = ["All", "Vegetables", "Eggs", "Honey", "Dairy"];

export const STATUS_LABELS = {
  pending: "Pending",
  ready: "Ready for pickup",
  picked: "Picked up",
  delivered: "Delivered",
};

export const ROLE_HOMES = {
  member: "browse",
  producer: "pending",
  transporter: "deliveries",
  admin: "users",
};

export const ROLE_ICONS = {
  member: "🛒",
  producer: "🚜",
  transporter: "🚚",
  admin: "🛡️",
};

export const ROLE_NAV = {
  member: [
    ["browse", "🏠", "Browse"],
    ["map", "📍", "Map"],
    ["favorites", "❤️", "Favorites"],
    ["orders", "📦", "Orders"],
    ["cart", "🛒", "Cart"],
  ],
  producer: [
    ["pending", "📥", "Pending"],
    ["products", "🥕", "Products"],
    ["history", "🕘", "History"],
  ],
  transporter: [["deliveries", "🚚", "Deliveries"]],
  admin: [["users", "👥", "Users"]],
};