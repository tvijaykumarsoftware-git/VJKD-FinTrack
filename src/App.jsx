import { NavLink, Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './auth';
import { CATEGORIES, exportJson, importJson } from './store';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Profile from './pages/Profile';
import Expenses from './pages/Expenses';

function Layout({ children }) {
  const { logout } = useAuth();
  const onImport = async (e) => {
    const f = e.target.files[0]; if (!f) return;
    try { importJson(await f.text()); alert('Imported'); } catch (err) { alert(err.message); }
  };
  return (
    <div className="shell">
      <aside>
        <h2>FinTrack</h2>
        <NavLink to="/">Dashboard</NavLink>
        <NavLink to="/profile">User management</NavLink>
        {Object.entries(CATEGORIES).map(([k, c]) => <NavLink key={k} to={`/expenses/${k}`}>{c.label}</NavLink>)}
        <div className="spacer" />
        <button onClick={exportJson}>Export JSON</button>
        <label className="btn">Import JSON<input type="file" accept="application/json" hidden onChange={onImport} /></label>
        <button onClick={logout}>Logout</button>
      </aside>
      <main>{children}</main>
    </div>
  );
}

export default function App() {
  const { userId } = useAuth();
  if (!userId) return <Routes><Route path="*" element={<Login />} /></Routes>;
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/expenses/:cat" element={<Expenses />} />
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </Layout>
  );
}
