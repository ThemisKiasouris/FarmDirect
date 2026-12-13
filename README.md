# FarmDirect

FarmDirect is a local marketplace that connects customers with nearby farm producers and transporters. It includes role-based dashboards for members, producers, transporters, and administrators.

The application uses a Flask API and a SQLite database for the backend, with a vanilla HTML, CSS, and JavaScript frontend served by Flask.

## Features

- Member registration and login
- Producer accounts and product management
- Shopping cart and favorites
- Checkout and order tracking
- Producer pickup status updates
- Transporter pickup and delivery workflows
- Producer reviews
- Administrator account blocking
- Seeded demo data for local development

## User Roles

| Role | Main capabilities |
| --- | --- |
| Member | Browse products, manage favorites, place orders, and write reviews |
| Producer | Create and update products and mark orders ready for pickup |
| Transporter | Pick up ready orders and mark them delivered |
| Admin | View users and block or unblock accounts |

## Demo Accounts

The database is seeded with demo accounts when it is first initialized. All seeded accounts use the password `demo`.

| Role | Email |
| --- | --- |
| Member | `maria@demo.gr` |
| Producer | `farm@demo.gr` |
| Transporter | `nikos@demo.gr` |
| Admin | `admin@demo.gr` |

Additional demo accounts are available in `backend/db.py`.

## Project Structure

```text
FarmDirect/
|-- backend/
|   |-- app.py          # Flask application and API routes
|   |-- db.py           # SQLite setup and demo seed data
|   |-- farmdirect.db   # SQLite database
|   `-- requirements.txt # python dependencies (Flask, Werkzeug)
|-- frontend/
|   |-- index.html
|   |-- main.js
|   |-- views.js
|   |-- handlers.js
|   |-- store.js
|   |-- components.js
|   |-- config.js
|   |-- utils.js
|   `-- styles.css
`-- Readme
```

## Requirements

- Python 3.10 or newer
- Flask 3.0 or newer
- A modern browser

## Getting Started

### 1. Navigate to the project directory

```text
cd FarmDirect
```

### 2. Install Backend Dependencies

```text
cd backend
pip install -r requirements.txt
```

### 4. Start the application

```text
python app.py
```

The server runs at:

```text
http://127.0.0.1:3000
```

Open that address in a browser. The first run creates the SQLite database and seeds it with demo records.


## API Overview

The frontend communicates with the following Flask endpoints:

| Endpoint | Purpose |
| --- | --- |
| `GET /api/state` | Load users, products, orders, and reviews |
| `POST /api/login` | Authenticate a user |
| `POST /api/register` | Create a member, producer, or transporter account |
| `POST /api/logout` | End the current session |
| `POST /api/favorites/{producer_id}` | Add or remove a favorite |
| `POST /api/orders` | Place an order |
| `POST /api/reviews` | Add a producer review |
| `POST /api/products` | Create a product |
| `PUT /api/products/{product_id}` | Update a product |
| `DELETE /api/products/{product_id}` | Delete a product |
| `PATCH /api/orders/{order_id}/status` | Advance an order status |
| `PATCH /api/users/{user_id}/block` | Block or unblock a user |

## Database Reset

To return to the original demo data, stop the server and delete:

```text
backend/farmdirect.db
```

Then run `python backend/app.py` again. Restarting the application recreates and seeds the database.

## Development Notes

- The backend serves the frontend static files, so no separate frontend server is required.
- Static and API routes run on the same origin at port `3000`.
- Passwords are generated with Werkzeug password hashing.
- Session authentication is enforced by server-side role decorators.
- Flask debug mode is enabled only when running `app.py` directly.