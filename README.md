# Pharmacy Management System

Customers use this web app to find and order medicines from pharmacies. Retailers use it to manage their stock, handle orders and answer complaints. It is built with JavaScript, React, HTML and plain CSS, with Node.js, Express, Mongoose and MongoDB on the backend. The frontend does not use Bootstrap or an external icon package.

Everyone starts at the same Register/Login page and picks a role. Each role then gets its own pages:

| Customer | Retailer |
|---|---|
| Register / Login | Register / Login |
| Search medicine | Add, edit and delete medicines |
| Order medicine (cart + checkout) | See orders and update their status |
| Send complaints | Handle expired and expiring medicines |
| See answers to complaints | Answer complaints |

## Folder structure

```
final project/
├── backend/                 → Node.js + Express REST API
│   ├── connection.js        → MongoDB connection using Mongoose
│   ├── models/              → Mongoose schemas (User, Medicine, Order, Complaint)
│   ├── middleware/          → JWT auth + role check
│   ├── .env                 → Settings (port, database URL, JWT secret)
│   └── index.js             → Express API routes and server startup
│
└── frontend/                → React (Vite) app
    └── src/
        ├── api.js           → Axios setup (adds the login token to each request)
        ├── context/         → AuthContext (login state), CartContext (cart)
        ├── components/      → Navbar, ProtectedRoute
        ├── pages/           → Login, Register
        │   ├── customer/    → SearchMedicine, Cart, MyOrders, Complaints
        │   └── retailer/    → Dashboard, Medicines, Orders, Expiry, Complaints
        └── index.css        → Styles
```

## Requirements

- Node.js 18 or newer
- MongoDB running locally on `mongodb://127.0.0.1:27017`

## How to run

Open a terminal in the main `final project` folder. On a fresh checkout, run `npm run setup` once to install the root, backend and frontend dependencies.

Before starting the backend, copy `backend/.env.example` to `backend/.env` if that file does not already exist. Set `MONGO_URI` to your MongoDB connection string and replace the example `JWT_SECRET` with a long random secret. Keep `.env` private. Start MongoDB before running the API.

Start both servers with one command:
```bash
npm start
```
The app opens automatically at http://localhost:5173 in Google Chrome (Chrome must be installed). The API runs on http://localhost:5000. Keep this terminal open; press Ctrl+C to stop both servers. MongoDB must be running. Stop any previous copies of the app before starting again.

For separate terminals, run `npm start` inside `backend` and `frontend` respectively.

## First use

The database starts empty, so there are no default logins. Click **Register** and create:

1. A **Retailer** account, then add a few medicines.
2. A **Customer** account, then search, order and send a complaint.

Log back in as the retailer to see the order, change its status and answer the complaint. The email does not need to be real, and the password must be at least 6 characters.

## API endpoints

| Method | Endpoint | Who | Description |
|---|---|---|---|
| POST | /api/auth/register | Anyone | Create account |
| POST | /api/auth/login | Anyone | Login, returns JWT token |
| GET | /api/auth/me | Logged in | Current user |
| GET | /api/medicines/search?q= | Customer | Search in-stock, non-expired medicines |
| GET | /api/medicines | Retailer | My medicines |
| POST | /api/medicines | Retailer | Add medicine |
| PUT | /api/medicines/:id | Retailer | Update medicine |
| DELETE | /api/medicines/:id | Retailer | Delete medicine |
| GET | /api/medicines/expiry?days=30 | Retailer | Expired + expiring soon |
| DELETE | /api/medicines/expired/remove | Retailer | Remove all expired |
| POST | /api/orders | Customer | Place order |
| GET | /api/orders/my | Customer | My orders |
| PUT | /api/orders/:id/cancel | Customer | Cancel a pending order |
| GET | /api/orders/retailer | Retailer | Orders received |
| PUT | /api/orders/:id/status | Retailer | Change order status |
| POST | /api/complaints | Customer | Send complaint |
| GET | /api/complaints/my | Customer | My complaints + answers |
| GET | /api/complaints | Retailer | Complaints to answer |
| PUT | /api/complaints/:id/answer | Retailer | Answer a complaint |

## How it works

- **Login:** passwords are hashed with bcrypt before they are saved. Logging in returns a JWT token, kept only in memory for the current page session and sent with API requests. Opening or refreshing the app requires signing in again.
- **Access control:** each API route checks the token and the user's role, so a customer cannot reach retailer routes and the reverse.
- **Stock:** placing an order reduces stock, and cancelling an order puts it back.
- **Orders from several pharmacies:** if the cart holds medicines from different pharmacies, the backend creates one order per pharmacy.
- **Expiry:** customers never see expired medicines in search results. Retailers can remove them one at a time or all at once from the Expiry page.
- **Complaints:** a complaint about an order goes to that order's retailer. A general complaint is visible to all retailers.

## Validation and checks

Medicine stock must be a nonnegative whole number. Checkout requires positive whole-number quantities and combines repeated medicine entries before checking availability. The backend checks prices and stock against the database, rather than trusting the cart. Carts are stored separately for each account in the browser and cleared on logout.

Run the backend regression tests:

```bash
cd backend
npm test
```

Check that the frontend builds:

```bash
cd frontend
npm run build
```

The automated tests cover cart input validation, medicine stock validation and API error responses. They do not replace testing the complete workflow with MongoDB running: register both roles, add stock, place an order, cancel a pending order and answer a complaint.

## Current limitations

Stock changes and order creation are separate database writes. Concurrent checkouts or a database failure can leave stock and orders inconsistent. Cancellation also restores stock separately from saving the order status. These operations need database transactions before the app can reliably handle concurrent orders; MongoDB transactions require a replica set or sharded deployment.

The checkout displays cash on delivery. The project does not integrate an online payment service.
