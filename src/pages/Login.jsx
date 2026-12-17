import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth';
import { getDbSnapshot } from '../authDb';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const signupUsername = location.state?.username;
  const [f, setF] = useState({ username: signupUsername || 'admin', password: signupUsername ? '' : 'admin123' });
  const [err, setErr] = useState('');
  const submit = async (e) => {
    e.preventDefault();
    if (!(await login(f.username, f.password))) {
      setErr('Invalid username or password');
      return;
    }
    const user = getDbSnapshot().users.find((item) => item.username === f.username);
    navigate(user?.role === 'admin' ? '/profile' : '/', { replace: true });
  };
  return (
    <form className="card login" onSubmit={submit}>
      <h2 className="login-brand"><img src="/fintrack-logo.png" alt="VJKD Expense Tracker" /></h2>
      <input placeholder="Username" value={f.username} onChange={(e) => setF({ ...f, username: e.target.value })} />
      <input placeholder="Password" type="password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />
      {err && <p className="err">{err}</p>}
      <button className="primary">Login</button>
      <small>Demo: admin / admin123</small>
      <p className="signup-footer">New to FinTrack? <Link to="/signup">Create an account</Link></p>
    </form>
  );
}
