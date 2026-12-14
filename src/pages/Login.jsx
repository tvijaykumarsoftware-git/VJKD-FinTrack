import { useState } from 'react';
import { useAuth } from '../auth';

export default function Login() {
  const { login } = useAuth();
  const [f, setF] = useState({ username: '', password: '' });
  const [err, setErr] = useState('');
  const submit = async (e) => {
    e.preventDefault();
    if (!(await login(f.username, f.password))) setErr('Invalid username or password');
  };
  return (
    <form className="card login" onSubmit={submit}>
      <h2>FinTrack Login</h2>
      <input placeholder="Username" value={f.username} onChange={(e) => setF({ ...f, username: e.target.value })} />
      <input placeholder="Password" type="password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />
      {err && <p className="err">{err}</p>}
      <button className="primary">Login</button>
      <small>Demo: admin / admin123</small>
    </form>
  );
}
