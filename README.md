# FinTrack (React SPA, JSON document store)

Modules: login/logout, dashboard, user management (personal, bank details, identity proof),
expenses for Personal, Travel, House, Bank (Loan / Credit Card), Property/Land, Other.

## Run
    npm install
    npm run dev        # http://localhost:5173
    npm run build      # static output in dist/

Demo login: `admin` / `admin123`

## Data
The entire app state is one JSON document (`users[]`, `expenses[]`) kept in `localStorage`
under key `fintrack_db`. Use **Export JSON / Import JSON** in the sidebar to back up or move data.
Passwords are SHA-256 hashed client-side: fine for a demo, not real security. Use a backend for production.
