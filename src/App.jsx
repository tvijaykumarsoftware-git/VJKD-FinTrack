import { NavLink, Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './auth';
import { CATEGORIES, exportJson, importJson } from './store';
import Login from './pages/Login';
import Signup from './pages/Signup';
import Dashboard from './pages/Dashboard';
import Profile from './pages/Profile';
import Expenses from './pages/Expenses';
import VJKDTube from './pages/VJKDTube';

const menuIcons = {
  dashboard: <><rect x="3" y="3" width="8" height="8" rx="1" /><rect x="13" y="3" width="8" height="5" rx="1" /><rect x="13" y="10" width="8" height="11" rx="1" /><rect x="3" y="13" width="8" height="8" rx="1" /></>,
  users: <><path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="10" cy="7" r="4" /><path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" /></>,
  personal: <><circle cx="12" cy="8" r="4" /><path d="M5 21v-2a7 7 0 0 1 14 0v2" /></>,
  travel: <path d="m2 12 20-8-6 17-4-7-7-2 17-8" />,
  house: <><path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-6v-7h-4v7H4a1 1 0 0 1-1-1z" /><path d="M2 10 12 2l10 8" /></>,
  bank: <><path d="m3 9 9-6 9 6" /><path d="M4 10h16M5 10v9m4-9v9m6-9v9m4-9v9M3 21h18" /></>,
  property: <><path d="M3 21h18M5 21V7l7-4 7 4v14" /><path d="M9 10h1m4 0h1m-6 4h1m4 0h1m-4 7v-4h2v4" /></>,
  other: <><circle cx="5" cy="12" r="1" /><circle cx="12" cy="12" r="1" /><circle cx="19" cy="12" r="1" /></>,
  tube: <><rect x="3" y="5" width="18" height="14" rx="3" /><path d="m10 9 5 3-5 3z" /></>,
  export: <><path d="M12 3v12m-5-5 5 5 5-5" /><path d="M5 17v4h14v-4" /></>,
  import: <><path d="M12 15V3m-5 5 5-5 5 5" /><path d="M5 17v4h14v-4" /></>,
  logout: <><path d="M10 17l5-5-5-5m5 5H3" /><path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6" /></>,
};

function MenuIcon({ name }) {
  return <svg className="menu-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{menuIcons[name] || menuIcons.other}</svg>;
}

function Layout({ children }) {
  const { logout, userId } = useAuth();
  const onImport = async (e) => {
    const f = e.target.files[0]; if (!f) return;
    try { importJson(await f.text()); alert('Imported'); } catch (err) { alert(err.message); }
  };
  return (
    <div className="shell">
      <aside>
        <h2 className="brand"><img src="/fintrack-logo.png" alt="VJKD Expense Tracker" /></h2>
        <NavLink to="/"><MenuIcon name="dashboard" /><span>Dashboard</span></NavLink>
        <NavLink to="/profile"><MenuIcon name="users" /><span>User management</span></NavLink>
        <NavLink to="/tube"><MenuIcon name="tube" /><span>VJKDTube</span></NavLink>
        {Object.entries(CATEGORIES).map(([k, c]) => <NavLink key={k} to={`/expenses/${k}`}><MenuIcon name={k} /><span>{c.label}</span></NavLink>)}
        <div className="spacer" />
        <button className="menu-action" onClick={() => exportJson(userId)}><MenuIcon name="export" /><span>Export JSON</span></button>
        <label className="btn menu-action"><MenuIcon name="import" /><span>Import JSON</span><input type="file" accept="application/json" hidden onChange={onImport} /></label>
        <button className="menu-action" onClick={logout}><MenuIcon name="logout" /><span>Logout</span></button>
      </aside>
      <main>{children}</main>
    </div>
  );
}

export default function App() {
  const { userId } = useAuth();
  if (!userId) return <Routes><Route path="/signup" element={<Signup />} /><Route path="*" element={<Login />} /></Routes>;
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/tube" element={<VJKDTube />} />
        <Route path="/expenses/:cat" element={<Expenses />} />
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </Layout>
  );
}
