import os
import random
from datetime import datetime
from functools import wraps
from flask import Flask, jsonify, request, session, send_from_directory
from werkzeug.security import generate_password_hash, check_password_hash
from db import get_db, init_db

FRONTEND_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "frontend"))

app = Flask(__name__, static_folder=FRONTEND_DIR, static_url_path="")
app.secret_key = os.environ.get("SECRET_KEY", "farmdirect-dev-secret-key-2026")
app.config.update(
    SESSION_COOKIE_HTTPONLY=True,
    SESSION_COOKIE_SAMESITE="Lax",
    SEND_FILE_MAX_AGE_DEFAULT=0,
)


# Role-Based Access Control (RBAC) Decorator
def require_role(*allowed_roles):
    def decorator(fn):
        @wraps(fn)
        def wrapper(*args, **kwargs):
            user_id = session.get("user_id")
            if not user_id:
                return jsonify({"error": "Authentication required."}), 401

            conn = get_db()
            user = conn.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
            conn.close()

            if not user or user["blocked"]:
                session.clear()
                return jsonify({"error": "Account unavailable or blocked."}), 403

            if allowed_roles and user["role"] not in allowed_roles:
                return jsonify({"error": "Insufficient permissions for this action."}), 403

            return fn(user, *args, **kwargs)

        return wrapper

    return decorator


# Serve Frontend Static Assets
@app.route("/")
def serve_index():
    return send_from_directory(FRONTEND_DIR, "index.html")


@app.route("/<path:filename>")
def serve_static(filename):
    return send_from_directory(FRONTEND_DIR, filename)


# Bootstrap Full Application State
@app.route("/api/state", methods=["GET"])
def api_state():
    conn = get_db()
    me_id = session.get("user_id", 0)

    if me_id:
        active = conn.execute("SELECT blocked FROM users WHERE id = ?", (me_id,)).fetchone()
        if not active or active["blocked"]:
            session.clear()
            me_id = 0

    user_rows = conn.execute(
        """
        SELECT
            id, role, name, email, blocked,
            address AS addr,
            icon AS e,
            location AS loc,
            distance_km AS d,
            map_x AS x,
            map_y AS y,
            tag
        FROM users
        """
    ).fetchall()

    users = []
    for u in user_rows:
        user_dict = dict(u)
        favs = conn.execute(
            "SELECT producer_id FROM favorites WHERE member_id = ?", (u["id"],)
        ).fetchall()
        user_dict["fav"] = [f["producer_id"] for f in favs]
        users.append(user_dict)

    prods = [
        dict(p)
        for p in conn.execute(
            """
            SELECT
                id,
                producer_id AS pid,
                name AS n,
                icon AS e,
                price AS p,
                unit AS u,
                category AS cat,
                stock AS s,
                bg_color AS bg
            FROM products
            """
        ).fetchall()
    ]

    order_rows = conn.execute(
        """
        SELECT
            id,
            member_id AS mid,
            producer_id AS pid,
            transporter_id AS tid,
            status AS st,
            order_date AS d,
            delivery_address AS addr,
            delivery_fee AS fee
        FROM orders
        ORDER BY id DESC
        """
    ).fetchall()

    orders = []
    for o in order_rows:
        order_dict = dict(o)
        items = conn.execute(
            """
            SELECT
                product_id AS id,
                quantity AS q,
                unit_price AS p
            FROM order_items
            WHERE order_id = ?
            """,
            (o["id"],),
        ).fetchall()
        order_dict["items"] = [dict(i) for i in items]
        orders.append(order_dict)

    revs = [
        dict(r)
        for r in conn.execute(
            """
            SELECT
                producer_id AS pid,
                member_id AS mid,
                rating AS r,
                comment AS t
            FROM reviews
            """
        ).fetchall()
    ]
    conn.close()

    return jsonify(
        {
            "me": me_id,
            "users": users,
            "prods": prods,
            "orders": orders,
            "revs": revs,
        }
    )


# Authentication Endpoints
@app.route("/api/login", methods=["POST"])
def api_login():
    data = request.get_json(silent=True) or {}
    email = str(data.get("email", "")).strip().lower()
    password = str(data.get("password", ""))

    conn = get_db()
    user = conn.execute("SELECT * FROM users WHERE email = ?", (email,)).fetchone()
    conn.close()

    if not user or not check_password_hash(user["password_hash"], password):
        return jsonify({"error": "Wrong email or password."}), 401

    if user["blocked"]:
        return jsonify({"error": "This account is blocked. Please contact the administrator."}), 403

    session["user_id"] = user["id"]
    return jsonify({"id": user["id"], "role": user["role"]})


@app.route("/api/register", methods=["POST"])
def api_register():
    data = request.get_json(silent=True) or {}
    role = str(data.get("role", "member"))
    if role not in ("member", "producer", "transporter"):
        return jsonify({"error": "Invalid account role."}), 400

    name = str(data.get("name", "")).strip()
    email = str(data.get("email", "")).strip().lower()
    password = str(data.get("password", ""))

    if not name or not email:
        return jsonify({"error": "Please enter your name and email."}), 400
    if len(password) < 8:
        return jsonify({"error": "The password needs at least 8 characters."}), 400

    conn = get_db()
    if conn.execute("SELECT id FROM users WHERE email = ?", (email,)).fetchone():
        conn.close()
        return jsonify({"error": "This email is already registered."}), 409

    pw_hash = generate_password_hash(password)
    display_name = str(data.get("farm_name", "")).strip() or name if role == "producer" else name
    address = str(data.get("addr", "")).strip() if role == "member" else ""
    location = (str(data.get("loc", "")).strip() or "Attica") if role == "producer" else ""
    tag = "New producer" if role == "producer" else ""
    map_x = round(0.15 + random.random() * 0.7, 2) if role == "producer" else 0.5
    map_y = round(0.20 + random.random() * 0.55, 2) if role == "producer" else 0.5
    vehicle = str(data.get("vehicle", "")).strip() if role == "transporter" else ""
    plate = str(data.get("plate", "")).strip() if role == "transporter" else ""

    conn.execute(
        """
        INSERT INTO users (
            role, name, email, password_hash, address, location,
            map_x, map_y, tag, vehicle, plate
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (role, display_name, email, pw_hash, address, location, map_x, map_y, tag, vehicle, plate),
    )
    conn.commit()
    conn.close()

    return jsonify({"ok": True}), 201


@app.route("/api/logout", methods=["POST"])
def api_logout():
    session.clear()
    return jsonify({"ok": True})


# Member Endpoints: Favorites, Checkout, Reviews
@app.route("/api/favorites/<int:producer_id>", methods=["POST"])
@require_role("member")
def api_toggle_favorite(user, producer_id):
    conn = get_db()
    exists = conn.execute(
        "SELECT 1 FROM favorites WHERE member_id = ? AND producer_id = ?",
        (user["id"], producer_id),
    ).fetchone()

    if exists:
        conn.execute(
            "DELETE FROM favorites WHERE member_id = ? AND producer_id = ?",
            (user["id"], producer_id),
        )
    else:
        conn.execute(
            "INSERT INTO favorites (member_id, producer_id) VALUES (?, ?)",
            (user["id"], producer_id),
        )

    conn.commit()
    conn.close()
    return jsonify({"ok": True})


@app.route("/api/orders", methods=["POST"])
@require_role("member")
def api_place_order(user):
    data = request.get_json(silent=True) or {}
    delivery_address = str(data.get("addr", "")).strip()
    cart = data.get("cart", {})

    if not delivery_address:
        return jsonify({"error": "Please enter a delivery address."}), 400
    if not cart:
        return jsonify({"error": "Your cart is empty."}), 400

    conn = get_db()
    by_producer = {}

    for prod_id_str, qty in cart.items():
        qty = int(qty)
        if qty <= 0:
            continue
        prod = conn.execute("SELECT * FROM products WHERE id = ?", (int(prod_id_str),)).fetchone()
        if not prod:
            continue
        if prod["stock"] < qty:
            conn.close()
            return jsonify({"error": f"Insufficient stock for {prod['name']}."}), 400

        conn.execute("UPDATE products SET stock = stock - ? WHERE id = ?", (qty, prod["id"]))
        by_producer.setdefault(prod["producer_id"], []).append((prod["id"], qty, prod["price"]))

    today = datetime.now().strftime("%d %b %Y").lstrip("0")

    for producer_id, items in by_producer.items():
        cur = conn.execute(
            """
            INSERT INTO orders (
                member_id, producer_id, status, order_date, delivery_address, delivery_fee
            )
            VALUES (?, ?, 'pending', ?, ?, 3.5)
            """,
            (user["id"], producer_id, today, delivery_address),
        )
        order_id = cur.lastrowid
        conn.executemany(
            "INSERT INTO order_items (order_id, product_id, quantity, unit_price) VALUES (?, ?, ?, ?)",
            [(order_id, item_id, q, price) for item_id, q, price in items],
        )

    conn.execute("UPDATE users SET address = ? WHERE id = ?", (delivery_address, user["id"]))
    conn.commit()
    conn.close()
    return jsonify({"ok": True}), 201


@app.route("/api/reviews", methods=["POST"])
@require_role("member")
def api_add_review(user):
    data = request.get_json(silent=True) or {}
    producer_id = int(data.get("pid", 0))
    rating = int(data.get("r", 5))
    comment = str(data.get("t", "")).strip()

    if not comment:
        return jsonify({"error": "Please write a short review."}), 400
    if not (1 <= rating <= 5):
        return jsonify({"error": "Rating must be between 1 and 5."}), 400

    conn = get_db()
    has_ordered = conn.execute(
        "SELECT 1 FROM orders WHERE member_id = ? AND producer_id = ?",
        (user["id"], producer_id),
    ).fetchone()
    if not has_ordered:
        conn.close()
        return jsonify({"error": "You can only review producers you have ordered from."}), 403

    conn.execute(
        "INSERT INTO reviews (producer_id, member_id, rating, comment) VALUES (?, ?, ?, ?)",
        (producer_id, user["id"], rating, comment),
    )
    conn.commit()
    conn.close()
    return jsonify({"ok": True}), 201


# Producer Endpoints: Product CRUD
@app.route("/api/products", methods=["POST"])
@require_role("producer")
def api_create_product(user):
    data = request.get_json(silent=True) or {}
    name = str(data.get("n", "")).strip()
    category = str(data.get("cat", "Vegetables")).strip()
    unit = str(data.get("u", "kg")).strip() or "kg"

    try:
        price = float(data.get("p", -1))
        stock = int(data.get("s", 0))
    except (ValueError, TypeError):
        return jsonify({"error": "Invalid price or stock value."}), 400

    if not name or price < 0 or stock < 0:
        return jsonify({"error": "Name and a valid price are required."}), 400

    conn = get_db()
    conn.execute(
        """
        INSERT INTO products (producer_id, name, icon, price, unit, category, stock, bg_color)
        VALUES (?, ?, '🥬', ?, ?, ?, ?, '#e5edcb')
        """,
        (user["id"], name, price, unit, category, stock),
    )
    conn.commit()
    conn.close()
    return jsonify({"ok": True}), 201


@app.route("/api/products/<int:prod_id>", methods=["PUT"])
@require_role("producer")
def api_update_product(user, prod_id):
    data = request.get_json(silent=True) or {}
    name = str(data.get("n", "")).strip()
    category = str(data.get("cat", "Vegetables")).strip()
    unit = str(data.get("u", "kg")).strip() or "kg"

    try:
        price = float(data.get("p", -1))
        stock = int(data.get("s", 0))
    except (ValueError, TypeError):
        return jsonify({"error": "Invalid price or stock value."}), 400

    if not name or price < 0 or stock < 0:
        return jsonify({"error": "Name and a valid price are required."}), 400

    conn = get_db()
    prod = conn.execute("SELECT producer_id FROM products WHERE id = ?", (prod_id,)).fetchone()
    if not prod or prod["producer_id"] != user["id"]:
        conn.close()
        return jsonify({"error": "Product not found or unauthorized."}), 403

    conn.execute(
        "UPDATE products SET name = ?, category = ?, price = ?, unit = ?, stock = ? WHERE id = ?",
        (name, category, price, unit, stock, prod_id),
    )
    conn.commit()
    conn.close()
    return jsonify({"ok": True})


@app.route("/api/products/<int:prod_id>", methods=["DELETE"])
@require_role("producer")
def api_delete_product(user, prod_id):
    conn = get_db()
    prod = conn.execute("SELECT producer_id FROM products WHERE id = ?", (prod_id,)).fetchone()
    if not prod or prod["producer_id"] != user["id"]:
        conn.close()
        return jsonify({"error": "Product not found or unauthorized."}), 403

    conn.execute("DELETE FROM products WHERE id = ?", (prod_id,))
    conn.commit()
    conn.close()
    return jsonify({"ok": True})


# Order Lifecycle Endpoint: Producer & Transporter Transitions
@app.route("/api/orders/<int:order_id>/status", methods=["PATCH"])
@require_role("producer", "transporter")
def api_update_order_status(user, order_id):
    data = request.get_json(silent=True) or {}
    next_status = str(data.get("st", ""))

    conn = get_db()
    order = conn.execute("SELECT * FROM orders WHERE id = ?", (order_id,)).fetchone()
    if not order:
        conn.close()
        return jsonify({"error": "Order not found."}), 404

    if user["role"] == "producer":
        if order["producer_id"] != user["id"] or order["status"] != "pending" or next_status != "ready":
            conn.close()
            return jsonify({"error": "Invalid status transition."}), 403
        conn.execute("UPDATE orders SET status = 'ready' WHERE id = ?", (order_id,))

    elif user["role"] == "transporter":
        if next_status == "picked" and order["status"] == "ready":
            conn.execute(
                "UPDATE orders SET status = 'picked', transporter_id = ? WHERE id = ?",
                (user["id"], order_id),
            )
        elif next_status == "delivered" and order["status"] == "picked" and order["transporter_id"] == user["id"]:
            conn.execute("UPDATE orders SET status = 'delivered' WHERE id = ?", (order_id,))
        else:
            conn.close()
            return jsonify({"error": "Invalid delivery transition."}), 403

    conn.commit()
    conn.close()
    return jsonify({"ok": True})


# Administrator Endpoint: Block / Unblock Users
@app.route("/api/users/<int:target_id>/block", methods=["PATCH"])
@require_role("admin")
def api_toggle_block(user, target_id):
    conn = get_db()
    target = conn.execute("SELECT id, role, blocked FROM users WHERE id = ?", (target_id,)).fetchone()
    if not target or target["role"] == "admin":
        conn.close()
        return jsonify({"error": "Cannot modify this account."}), 400

    new_blocked = 0 if target["blocked"] else 1
    conn.execute("UPDATE users SET blocked = ? WHERE id = ?", (new_blocked, target_id))
    conn.commit()
    conn.close()
    return jsonify({"ok": True})


if __name__ == "__main__":
    init_db()
    app.run(host="127.0.0.1", port=3000, debug=True)