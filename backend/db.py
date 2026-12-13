import os
import sqlite3
from werkzeug.security import generate_password_hash

DB_PATH = os.path.join(os.path.dirname(__file__), "farmdirect.db")


def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    return conn


def init_db():
    conn = get_db()
    cur = conn.cursor()

    cur.executescript(
        """
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            role TEXT NOT NULL CHECK(role IN ('member', 'producer', 'transporter', 'admin')),
            name TEXT NOT NULL,
            email TEXT NOT NULL UNIQUE,
            password_hash TEXT NOT NULL,
            blocked INTEGER NOT NULL DEFAULT 0,
            address TEXT DEFAULT '',
            icon TEXT DEFAULT '🚜',
            location TEXT DEFAULT '',
            distance_km REAL DEFAULT 20,
            map_x REAL DEFAULT 0.5,
            map_y REAL DEFAULT 0.5,
            tag TEXT DEFAULT '',
            vehicle TEXT DEFAULT '',
            plate TEXT DEFAULT ''
        );

        CREATE TABLE IF NOT EXISTS favorites (
            member_id INTEGER NOT NULL,
            producer_id INTEGER NOT NULL,
            PRIMARY KEY (member_id, producer_id),
            FOREIGN KEY (member_id) REFERENCES users(id) ON DELETE CASCADE,
            FOREIGN KEY (producer_id) REFERENCES users(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS products (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            producer_id INTEGER NOT NULL,
            name TEXT NOT NULL,
            icon TEXT NOT NULL DEFAULT '🥬',
            price REAL NOT NULL CHECK(price >= 0),
            unit TEXT NOT NULL DEFAULT 'kg',
            category TEXT NOT NULL,
            stock INTEGER NOT NULL DEFAULT 0 CHECK(stock >= 0),
            bg_color TEXT NOT NULL DEFAULT '#e5edcb',
            FOREIGN KEY (producer_id) REFERENCES users(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS orders (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            member_id INTEGER NOT NULL,
            producer_id INTEGER NOT NULL,
            transporter_id INTEGER,
            status TEXT NOT NULL CHECK(status IN ('pending', 'ready', 'picked', 'delivered')),
            order_date TEXT NOT NULL,
            delivery_address TEXT NOT NULL,
            delivery_fee REAL NOT NULL DEFAULT 3.5,
            FOREIGN KEY (member_id) REFERENCES users(id),
            FOREIGN KEY (producer_id) REFERENCES users(id),
            FOREIGN KEY (transporter_id) REFERENCES users(id)
        );

        CREATE TABLE IF NOT EXISTS order_items (
            order_id INTEGER NOT NULL,
            product_id INTEGER NOT NULL,
            quantity INTEGER NOT NULL CHECK(quantity > 0),
            unit_price REAL NOT NULL CHECK(unit_price >= 0),
            PRIMARY KEY (order_id, product_id),
            FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS reviews (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            producer_id INTEGER NOT NULL,
            member_id INTEGER NOT NULL,
            rating INTEGER NOT NULL CHECK(rating BETWEEN 1 AND 5),
            comment TEXT NOT NULL,
            FOREIGN KEY (producer_id) REFERENCES users(id) ON DELETE CASCADE,
            FOREIGN KEY (member_id) REFERENCES users(id) ON DELETE CASCADE
        );
        """
    )

    # Seed initial demo records if database is empty
    existing = cur.execute("SELECT COUNT(*) FROM users").fetchone()[0]
    if existing == 0:
        demo_pw = generate_password_hash("demo")

        users = [
            (1, "member", "Maria K.", "maria@demo.gr", demo_pw, 0, "Ermou 25, Athens", "", "", 0, 0, 0, ""),
            (2, "producer", "Green Valley Farm", "farm@demo.gr", demo_pw, 0, "", "🚜", "Marathon", 18, 0.20, 0.25, "Vegetables · Eggs"),
            (3, "producer", "Hymettus Bees", "bees@demo.gr", demo_pw, 0, "", "🐝", "Athens", 9, 0.55, 0.72, "Honey"),
            (4, "producer", "Olympus Dairy", "dairy@demo.gr", demo_pw, 0, "", "🧀", "Pieria", 34, 0.80, 0.30, "Cheese · Yogurt"),
            (5, "transporter", "Nikos P.", "nikos@demo.gr", demo_pw, 0, "", "", "", 0, 0, 0, ""),
            (6, "admin", "Admin", "admin@demo.gr", demo_pw, 0, "", "", "", 0, 0, 0, ""),
            (7, "member", "Dimitra L.", "dimitra@demo.gr", demo_pw, 1, "", "", "", 0, 0, 0, ""),
            (8, "member", "Spyros A.", "spyros@demo.gr", demo_pw, 0, "Syntagma 4, Athens", "", "", 0, 0, 0, ""),
        ]
        cur.executemany(
            """
            INSERT INTO users (
                id, role, name, email, password_hash, blocked,
                address, icon, location, distance_km, map_x, map_y, tag
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            users,
        )

        cur.execute(
            "INSERT INTO favorites (member_id, producer_id) VALUES (?, ?)",
            (1, 3),
        )

        products = [
            (1, 2, "Heirloom tomatoes", "🍅", 4.2, "kg", "Vegetables", 25, "#fbe3dc"),
            (2, 2, "Free-range eggs", "🥚", 3.4, "dozen", "Eggs", 6, "#f6ebd9"),
            (3, 2, "Organic carrots", "🥕", 2.1, "kg", "Vegetables", 40, "#fce8cf"),
            (4, 3, "Thyme honey", "🍯", 12.0, "jar", "Honey", 18, "#fcefd0"),
            (5, 4, "Feta cheese (PDO)", "🧀", 9.8, "500 g", "Dairy", 12, "#fbf1cf"),
            (6, 4, "Greek yogurt", "🥛", 3.2, "500 g", "Dairy", 0, "#e8f0f8"),
        ]
        cur.executemany(
            """
            INSERT INTO products (
                id, producer_id, name, icon, price, unit, category, stock, bg_color
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            products,
        )

        orders = [
            (1042, 1, 2, None, "pending", "12 Nov 2026", "Ermou 25, Athens", 3.5),
            (1041, 8, 3, None, "ready", "12 Nov 2026", "Ermou 25, Athens", 3.5),
            (1035, 8, 2, 5, "picked", "11 Nov 2026", "Ermou 25, Athens", 3.5),
            (1038, 1, 3, 5, "delivered", "5 Nov 2026", "Ermou 25, Athens", 3.5),
            (1031, 1, 4, 5, "delivered", "29 Oct 2026", "Ermou 25, Athens", 3.5),
        ]
        cur.executemany(
            """
            INSERT INTO orders (
                id, member_id, producer_id, transporter_id,
                status, order_date, delivery_address, delivery_fee
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """,
            orders,
        )

        order_items = [
            (1042, 1, 2, 4.2),
            (1042, 2, 1, 3.4),
            (1041, 4, 2, 12.0),
            (1035, 3, 3, 2.1),
            (1038, 4, 1, 12.0),
            (1031, 5, 1, 9.8),
        ]
        cur.executemany(
            """
            INSERT INTO order_items (order_id, product_id, quantity, unit_price)
            VALUES (?, ?, ?, ?)
            """,
            order_items,
        )

        reviews = [
            (2, 8, 5, "Tomatoes were incredibly fresh."),
            (2, 7, 4, "Great quality and fair prices."),
            (3, 8, 5, "Best honey I have had."),
        ]
        cur.executemany(
            """
            INSERT INTO reviews (producer_id, member_id, rating, comment)
            VALUES (?, ?, ?, ?)
            """,
            reviews,
        )

    conn.commit()
    conn.close()