================================================================================
                         NINGU STORE - VASTRALOKA
================================================================================

Complete full-stack project folder ready for cloud hosting (Render + Vercel).

FOLDER STRUCTURE:
-----------------
ningu_store/
├── backend/                      👉 FastAPI Backend + SQLite Database (Deploy on Render)
│   ├── main.py                   👉 Backend API server & endpoints
│   ├── database.py               👉 Database config (supports SQLite, Render Disk & Postgres)
│   ├── models.py                 👉 SQLAlchemy database tables
│   ├── schemas.py                👉 Request/Response validation schemas
│   ├── seed_data.py              👉 Initial seed data
│   ├── requirements.txt          👉 Python dependencies
│   ├── vasthralok.db             👉 Your live SQLite database (products, orders, admin, settings)
│   └── uploads/                  👉 Uploaded cloth photos & PhonePe QR scanner image
│
├── store_page/                   👉 Customer Store Frontend (Deploy on Vercel - Root: store_page)
│   ├── package.json              👉 Vite + React dependencies
│   ├── vite.config.js
│   ├── vercel.json               👉 Vercel routing & proxy rules
│   ├── index.html
│   └── src/                      👉 App.jsx, api.js, and store UI components
│
├── admin_page/                   👉 Owner Admin Frontend (Deploy on Vercel - Root: admin_page)
│   ├── package.json              👉 Vite + React dependencies
│   ├── vite.config.js
│   ├── vercel.json               👉 Vercel routing & proxy rules
│   ├── index.html
│   ├── admin.html
│   └── src/                      👉 admin.jsx, api.js, AdminDashboard.jsx
│
└── render.yaml                   👉 Render blueprint/config pointing to backend/

HOSTING ON RENDER + VERCEL AS ONE UNIT:
---------------------------------------
1. Deploy `backend/` to Render (Root Directory: `backend`) -> Copy your Render URL.
2. On Vercel Store (`store_page`) & Vercel Admin (`admin_page`):
   Set Environment Variable: `VITE_API_BASE_URL` = your Render URL.
3. Redeploy both Vercel sites. Both sites will now share the same 24/7 Render backend & database!
================================================================================
