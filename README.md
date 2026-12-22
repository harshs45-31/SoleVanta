# SOLEVANTA – Step into your style.

Premium footwear e-commerce web application built with the **MERN stack** (MongoDB Atlas, Express, React + Vite, Node.js).
Academic project: MCA Semester 1 – Full Stack Web Development.

Two panels: **Customer Panel** and **Admin Panel**. All data (users, products, carts, orders, categories) lives in MongoDB.

---------------------------------------------------------------------

## 1. Architecture (simple explanation)

```
 Browser (React, port 5173)  --Axios-->  Express API (Node, port 5000)  --Mongoose-->  MongoDB Atlas
        pages + state                   routes -> middleware -> controllers              5 collections
```

* **React** shows pages and keeps login/cart state (Context API). It never calculates prices for orders.
* **Express** exposes REST APIs. `auth` middleware reads the JWT token; `adminOnly` middleware blocks customers from admin APIs.
* **MongoDB** stores everything: `users`, `products`, `categories`, `carts`, `orders`.
* **During development** Vite forwards `/api` and `/uploads` to the backend, so you do not face CORS problems.

### Folder structure
```
SOLEVANTA/
├── backend/
│   ├── config/db.js              MongoDB connection
│   ├── controllers/              auth, product, cart, order, user, category, admin logic
│   ├── middleware/               auth.js (JWT + role), upload.js (multer), error.js
│   ├── models/                   User, Product, Cart, Order, Category (Mongoose)
│   ├── routes/                   URL -> controller mapping
│   ├── uploads/                  product images uploaded by admin
│   ├── utils/                    generateToken.js, seed.js
│   ├── server.js                 app entry (helmet, cors, rate limit, routes)
│   └── .env                      secrets (fill this!)
├── frontend/src/
│   ├── components/               Navbar, Footer, ProductCard, Modal, ProtectedRoute ...
│   ├── pages/                    Home, Products, ProductDetails, Login, Register
│   ├── customer/                 Cart, Checkout, OrderSuccess, MyOrders
│   ├── admin/                    AdminLogin, AdminLayout, Dashboard, Manage* pages
│   ├── context/                  AuthContext, CartContext, ToastContext
│   ├── services/api.js           Axios instance + helpers
│   ├── App.jsx                   all routes
│   └── main.jsx
├── postman/Solevanta.postman_collection.json
└── README.md
```

---------------------------------------------------------------------

## 2. Requirements
* Node.js 18 or newer (check: `node -v`)
* A free MongoDB Atlas account
* VS Code (recommended) and Postman

---------------------------------------------------------------------

## 3. PHASE 1 – MongoDB Atlas setup (do this first)

1. Go to https://www.mongodb.com/cloud/atlas and sign up / log in.
2. **Create a free cluster** (M0 Free tier). Any region (Mumbai is fine).
3. **Database Access** (left menu) → *Add New Database User* → username + password (choose *Password* auth) → role *Read and write to any database*. **Save the password; avoid special characters like @ : / in it.**
4. **Network Access** → *Add IP Address* → *Allow access from anywhere* (`0.0.0.0/0`) → Confirm. (Fine for a college project.)
5. **Database → Connect → Drivers** → copy the connection string. It looks like:
   `mongodb+srv://myuser:<password>@cluster0.abcde.mongodb.net/?retryWrites=true&w=majority`
6. Put the database name `solevanta` before the `?` and replace `<password>`:
   `mongodb+srv://myuser:MyPass123@cluster0.abcde.mongodb.net/solevanta?retryWrites=true&w=majority`
7. Open `backend/.env` and paste it as `MONGO_URI=`. Also change `JWT_SECRET` to any long random text.

> Atlas creates the `solevanta` database and its collections automatically the first time data is saved.

---------------------------------------------------------------------

## 4. Run the project

### Backend (Terminal 1)
```bash
cd SOLEVANTA/backend
npm install
npm run seed      # creates admin user, 6 categories, 13 sample products
npm run dev       # starts API on http://localhost:5000
```
Expected output: `MongoDB connected: ...` and `SOLEVANTA API running on http://localhost:5000`.
Open http://localhost:5000 → you should see `{"message":"SOLEVANTA API is running"}`.

### Frontend (Terminal 2)
```bash
cd SOLEVANTA/frontend
npm install
npm run dev       # http://localhost:5173
```

### Login details
| Role | URL | Email | Password |
|------|-----|-------|----------|
| Admin | http://localhost:5173/admin/login | admin@solevanta.com | Admin@12345 |
| Customer | http://localhost:5173/register | register your own account | – |

(Admin email/password come from `ADMIN_EMAIL` / `ADMIN_PASSWORD` in `backend/.env` when you run the seed.)

Reset sample data any time: `npm run seed -- --fresh` (deletes products, categories, carts and orders; keeps users).

---------------------------------------------------------------------

## 5. Features checklist (what is implemented)

**Customer:** register (validation, duplicate email blocked, bcrypt hash) · login/logout with JWT · protected routes · home page (hero, categories, featured, latest) · product list with search, category filter, price sort · product details with size selection · **MongoDB cart** per user (add, +, −, remove, totals, survives logout/login) · checkout with address validation · COD order placement · My Orders with live status · cancel pending orders.

**Admin:** separate admin login · dashboard (customers, products, orders, revenue, pending, delivered – all from MongoDB) · product CRUD with image upload, price, stock, sizes · category CRUD (delete blocked if in use) · order management (view all details, confirm / ship / deliver / cancel; customer sees the new status) · customer management (search by name/email, order history).

**Security:** passwords hashed (bcryptjs) · JWT auth · role-based middleware · Helmet · CORS · rate limiting on login/register · prices and totals are always read from MongoDB on the server · stock checked and reduced safely when ordering · cancelled orders return stock.

---------------------------------------------------------------------

## 6. API list

| Method | URL | Access |
|--------|-----|--------|
| POST | /api/auth/register | public |
| POST | /api/auth/login | customer |
| POST | /api/auth/admin-login | admin |
| GET | /api/auth/me | logged in |
| GET | /api/products (`?search=&category=&sort=price_asc|price_desc&featured=true&limit=`) | public |
| GET | /api/products/:id | public |
| POST / PUT / DELETE | /api/products, /api/products/:id | admin (multipart for image) |
| GET / POST | /api/cart | customer |
| PUT / DELETE | /api/cart/:itemId | customer |
| POST | /api/orders | customer |
| GET | /api/orders/my-orders | customer |
| PUT | /api/orders/:id/cancel | customer (own pending order) |
| GET | /api/orders | admin |
| PUT | /api/orders/:id/status | admin |
| GET | /api/users (`?search=`), /api/users/:id | admin |
| GET | /api/categories | public |
| POST / PUT / DELETE | /api/categories, /api/categories/:id | admin |
| GET | /api/admin/dashboard | admin |

---------------------------------------------------------------------

## 7. Testing

### Postman (backend)
1. Start the backend and run `npm run seed`.
2. Postman → *Import* → `postman/Solevanta.postman_collection.json`.
3. Right-click the collection → *Run collection* → Run. Requests run in order and share tokens/IDs automatically. Each request has a pass/fail test (duplicate email → 400, wrong password → 401, customer on admin route → 403, etc.).

### Manual test checklist (frontend)
- [ ] Register → success; register same email again → error shown
- [ ] Wrong password → error; correct login → navbar shows your name
- [ ] Shop → search, filter, sort work
- [ ] Open a product → choose a size → Add to cart (cart badge increases)
- [ ] Cart → +, −, remove update totals; logout, login again → cart still there
- [ ] Checkout with empty fields → validation errors; with valid data → success page
- [ ] Cart is empty after order; product stock reduced (check admin → Manage Products)
- [ ] My Orders shows the order as *Pending*
- [ ] Admin login → dashboard numbers match your data
- [ ] Admin: add / edit / delete product (with image), add category, try deleting a used category (blocked)
- [ ] Admin → Manage Orders → Confirm → customer's My Orders shows *Confirmed*
- [ ] Admin → Manage Customers → search → View history
- [ ] Customer visiting `/admin` is redirected (protected route)

---------------------------------------------------------------------

## 8. Common errors and fixes

| Problem | Cause / fix |
|---------|-------------|
| `MongoDB connection failed: bad auth` | Wrong DB username/password in `MONGO_URI`. |
| `connection timed out` / `ECONNREFUSED` | Atlas *Network Access* does not allow your IP. Add `0.0.0.0/0`. |
| `Missing MONGO_URI or JWT_SECRET` | `backend/.env` not filled. |
| Frontend shows "Cannot reach the server" | Backend not running on port 5000. |
| `EADDRINUSE :5000` | Another app uses the port. Change `PORT` in `.env` **and** the proxy target in `frontend/vite.config.js`. |
| Admin login says "not an admin account" | Run `npm run seed`. |
| Images do not show | Run `npm run seed` (creates sample images) or upload from admin. |
| Password has `@` and Atlas rejects | URL-encode it (`@` → `%40`) or choose a simpler password. |

---------------------------------------------------------------------

## 9. Deploying (optional)
Backend → Render/Railway (set the same env vars, `CLIENT_URL` = your frontend URL). Frontend → Netlify/Vercel with `VITE_API_URL` = backend URL. Note: free hosts erase the `uploads/` folder on redeploy; for production use Cloudinary.

---------------------------------------------------------------------

## 10. Viva – quick answers

* **Why JWT?** The server stays stateless; the token proves who the user is on every request.
* **Why hash passwords?** If the database leaks, real passwords are not exposed. bcrypt adds salt and is slow to brute-force.
* **Why not trust prices from the frontend?** Users can edit browser data. The server reads the price from MongoDB when the order is placed.
* **How is the cart per user?** The `carts` collection has one document per `userId`, so it is loaded after login on any device.
* **How is overselling prevented?** `findOneAndUpdate({_id, stock: {$gte: qty}}, {$inc: {stock: -qty}})` only succeeds if enough stock remains; earlier reductions are rolled back on failure.
* **What is role-based authorization?** `protect` verifies the token; `adminOnly` checks `role === 'admin'` before admin routes run.
* **References between collections?** `carts.userId`, `orders.userId` → users; `carts.items.productId`, `orders.items.productId` → products. Orders also store a copy of the name, image and price at purchase time, so history never changes when a product is edited.
"# SoleVanta" 
